import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateSlug } from '@/lib/generate-slug'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'

/**
 * POST /api/clip
 * Create a new user-cropped section (public access)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pageId, x, y, width, height, label, imageBase64, shareSlug: clientSlug } = body

    if (!pageId || x === undefined || y === undefined || !width || !height) {
      return NextResponse.json({ error: 'Missing required crop fields' }, { status: 400 })
    }

    // Generate or use client-provided unique shareSlug
    const shareSlug = clientSlug || generateSlug()
    let imageUrl: string | null = null

    // If base64 cropped image is provided, upload it directly to R2 bucket
    if (imageBase64 && imageBase64.startsWith('data:image/')) {
      try {
        const mimeType = imageBase64.match(/data:([^;]+);/)?.[1] || 'image/jpeg'
        const extension = mimeType.split('/')[1] || 'jpg'
        
        // Decode base64 to buffer
        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "")
        const buffer = Buffer.from(base64Data, 'base64')
        
        // Upload to Cloudflare R2 via our storage utility
        const uploadResult = await uploadToSupabaseStorage(
          buffer,
          `clip-${shareSlug}.${extension}`,
          'pages', // Save to pages folder in R2
          'samachara-yogi-media', // Target bucket
          undefined,
          { contentType: mimeType }
        )
        
        // Construct the direct CDN/R2 URL so it inherits Cloudflare caching and does not hit local server
        const cdnBaseUrl = process.env.NEXT_PUBLIC_R2_URL || 'https://media.samacharayogi.in'
        const cleanCdnBaseUrl = cdnBaseUrl.endsWith('/') ? cdnBaseUrl.slice(0, -1) : cdnBaseUrl
        imageUrl = `${cleanCdnBaseUrl}/${uploadResult.key}`
      } catch (uploadError) {
        console.error('[POST /api/clip] Failed to upload crop to R2:', uploadError)
        // Non-fatal: if R2 fails, we still create the DB record (falls back to client-side crop)
      }
    }

    // Create the CroppedSection record
    const section = await prisma.croppedSection.create({
      data: {
        pageId,
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(width),
        height: Math.round(height),
        label: label || 'Article Snippet',
        shareSlug,
        imageUrl,
      },
    })

    return NextResponse.json({
      success: true,
      shareSlug: section.shareSlug,
      id: section.id,
      imageUrl: section.imageUrl,
    }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/clip] Error creating clip:', error)
    return NextResponse.json({ error: 'Failed to create article clip' }, { status: 500 })
  }
}
