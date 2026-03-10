/**
 * GET /api/media/thumbnail?id=<issueId>&type=newspaper|magazine
 *
 * Returns the first-page thumbnail for a newspaper or magazine issue.
 * If no thumbnail exists but a PDF is available, generates one on-the-fly,
 * persists it to storage + database, then redirects to it.
 *
 * Detection strategy:
 *  1. thumbnailUrl exists → redirect to it immediately
 *  2. fileMimeType is application/pdf → generate thumbnail from pdfUrl or imageUrl
 *  3. imageUrl exists and is not a PDF → redirect to imageUrl directly
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  const type = searchParams.get('type') || 'newspaper'

  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  }

  const whereClause = type === 'magazine'
    ? { magazineIssueId: id }
    : { issueId: id }

  try {
    // 1. Get the first page — we need ALL fields to decide what to do
    const page = await withPrismaRetry(() =>
      prisma.page.findFirst({
        where: whereClause,
        orderBy: { pageNumber: 'asc' },
        select: {
          id: true,
          pageNumber: true,
          imageUrl: true,
          pdfUrl: true,
          thumbnailUrl: true,
          fileMimeType: true,
        },
      })
    )

    if (!page) {
      console.warn(`[thumbnail API] No pages found for ${type} ${id}`)
      return NextResponse.redirect(new URL('/placeholder-image.png', request.url), { status: 307 })
    }

    // 2. Thumbnail already exists — fastest path, just redirect
    if (page.thumbnailUrl) {
      return NextResponse.redirect(page.thumbnailUrl, { status: 307 })
    }

    // 3. Determine the source URL for thumbnail generation
    const isPdf = page.fileMimeType === 'application/pdf'
      || (page.pdfUrl != null)
      || page.imageUrl.toLowerCase().includes('.pdf')

    if (!isPdf) {
      // It's a regular image — redirect directly to imageUrl
      return NextResponse.redirect(page.imageUrl, { status: 307 })
    }

    // 4. It's a PDF — generate a high-quality thumbnail on-demand
    const pdfSource = page.pdfUrl || page.imageUrl
    console.log(`[thumbnail API] Generating on-demand thumbnail for ${type} ${id} from: ${pdfSource}`)

    const pdfResponse = await fetch(pdfSource)
    if (!pdfResponse.ok) {
      console.error(`[thumbnail API] Failed to download PDF: HTTP ${pdfResponse.status} from ${pdfSource}`)
      return NextResponse.json(
        { error: `Failed to download PDF: HTTP ${pdfResponse.status}` },
        { status: 502 }
      )
    }

    const pdfBuffer = Buffer.from(await pdfResponse.arrayBuffer())

    // Generate high-quality JPEG thumbnail (1800px)
    const { generatePdfThumbnail } = await import('@/lib/pdf-thumbnail')
    const thumbnail = await generatePdfThumbnail(pdfBuffer, 1800)

    // 5. Upload the generated thumbnail to Supabase storage
    const { uploadToSupabaseStorage } = await import('@/lib/supabase-storage')
    const uploadResult = await uploadToSupabaseStorage(
      thumbnail.buffer,
      `thumb-p${page.pageNumber}-${id.slice(-8)}.jpg`,
      'thumbnails',
      'samachara-files'
    )

    // 6. Persist to database so future requests skip generation
    await prisma.page.update({
      where: { id: page.id },
      data: {
        thumbnailUrl: uploadResult.url,
        thumbnailKey: uploadResult.key,
      },
    })

    console.log(`[thumbnail API] Saved thumbnail for ${type} ${id} → ${uploadResult.url}`)

    return NextResponse.redirect(uploadResult.url, { status: 307 })
  } catch (error: any) {
    console.error('[thumbnail API] error:', error?.message)
    return NextResponse.json(
      { error: 'Thumbnail lookup failed', details: error?.message },
      { status: 500 }
    )
  }
}
