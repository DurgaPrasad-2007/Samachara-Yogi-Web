/**
 * POST /api/admin/generate-thumbnails
 *
 * Finds all Page records that have a PDF url (pdfUrl or imageUrl ending in .pdf)
 * but no thumbnailUrl, then converts PDF page 1 → JPEG and saves the thumbnail.
 *
 * Query params:
 *   ?issueId=xxx   — limit to pages belonging to a specific newspaper issue
 *   ?type=newspaper|magazine — default: newspaper
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generatePdfThumbnail } from '@/lib/pdf-thumbnail'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'

export const runtime = 'nodejs'
export const maxDuration = 120   // allow up to 2 minutes for batch jobs

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }
        const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
        if (!hasAdminRole) {
            return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const issueId = searchParams.get('issueId')
        const type = searchParams.get('type') || 'newspaper'

        // Build the where clause — both newspaper and magazine pages live in the Page model
        const where: any = {
            thumbnailUrl: null,
            OR: [
                { pdfUrl: { not: null } },
                { imageUrl: { endsWith: '.pdf' } },
            ],
        }

        if (type === 'newspaper') {
            if (issueId) {
                where.issueId = issueId
            } else {
                where.issueId = { not: null }
            }
        } else {
            if (issueId) {
                where.magazineIssueId = issueId
            } else {
                where.magazineIssueId = { not: null }
            }
        }

        const pages = await prisma.page.findMany({
            where,
            select: {
                id: true,
                pageNumber: true,
                pdfUrl: true,
                imageUrl: true,
                issue: { select: { id: true, title: true } },
                magazineIssue: { select: { id: true, title: true } },
            },
            take: 50,  // cap per request to avoid timeouts
        })

        const results = {
            total: pages.length,
            succeeded: 0,
            failed: 0,
            errors: [] as string[],
        }

        for (const page of pages) {
            const pdfUrl = page.pdfUrl || page.imageUrl
            if (!pdfUrl) {
                results.failed++
                results.errors.push(`Page ${page.id}: no PDF URL found`)
                continue
            }

            try {
                // 1. Download the PDF from Supabase storage
                const response = await fetch(pdfUrl)
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status} downloading PDF from ${pdfUrl}`)
                }
                const arrayBuffer = await response.arrayBuffer()
                const pdfBuffer = Buffer.from(arrayBuffer)

                // 2. Render page 1 to a HIGH-QUALITY JPEG thumbnail
                // 1800px width ensures crisp rendering for newspaper/magazine first pages
                const thumbnail = await generatePdfThumbnail(pdfBuffer, 1800)

                // 3. Upload the JPEG to Supabase storage
                const uploadResult = await uploadToSupabaseStorage(
                    thumbnail.buffer,
                    `thumb-page${page.pageNumber}.jpg`,
                    'thumbnails',
                    'samachara-yogi-media'
                )

                // 4. Persist the thumbnail URL in the database
                await prisma.page.update({
                    where: { id: page.id },
                    data: {
                        thumbnailUrl: uploadResult.url,
                        thumbnailKey: uploadResult.key,
                    },
                })

                results.succeeded++
                const issueTitle = page.issue?.title || page.magazineIssue?.title || '?'
                console.log(`[generate-thumbnails] ✓ Page ${page.id} (${issueTitle}) pg${page.pageNumber}`)
            } catch (err: any) {
                results.failed++
                const msg = `Page ${page.id}: ${err?.message || 'unknown error'}`
                results.errors.push(msg)
                console.error('[generate-thumbnails] ✗', msg)
            }
        }

        return NextResponse.json({ success: true, ...results })
    } catch (error: any) {
        console.error('[generate-thumbnails] fatal:', error)
        return NextResponse.json(
            { error: 'Failed to generate thumbnails', details: error?.message },
            { status: 500 }
        )
    }
}
