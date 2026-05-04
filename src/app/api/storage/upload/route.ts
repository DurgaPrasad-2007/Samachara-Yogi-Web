import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'
import { sanitizeFilename } from '@/lib/validation'
import { checkStorageLimit } from '@/lib/storage-limit'
import { optimizeImage, generateThumbnail } from '@/lib/image-optimizer'
import { logger } from '@/lib/logger'

/**
 * Upload file to Cloudflare R2 with optimization pipeline.
 * Admin-only. Runs image through WebP conversion and resizing before upload.
 */
export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.upload,
      identifier: 'upload',
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        {
          error: 'Too many upload requests. Please try again later.',
          retryAfter: rateLimitResult.retryAfter,
        },
        {
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfter?.toString() || '3600',
            'X-RateLimit-Limit': '10',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
          },
        }
      )
    }

    // Authentication
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Authorization - Admin only
    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const folder = ((formData.get('folder') as string) || 'pages') as 'pages' | 'thumbnails' | 'featured'

    if (!file) {
      return NextResponse.json({ error: 'Missing file' }, { status: 400 })
    }

    // Validate file size (50MB max — before optimization)
    const maxSize = 50 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File too large. Maximum size is 50MB' }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed types: JPEG, PNG, WebP, GIF, PDF' },
        { status: 400 }
      )
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const rawBuffer = Buffer.from(bytes)

    // Check storage limit against the RAW size (pessimistic — we'll store less)
    const isUnderLimit = await checkStorageLimit(rawBuffer.length)
    if (!isUnderLimit) {
      return NextResponse.json(
        { error: 'STORAGE_LIMIT_REACHED', message: 'Storage limit reached. Please contact the administrator.' },
        { status: 403 }
      )
    }

    // Sanitize filename
    const sanitizedFileName = sanitizeFilename(file.name)

    // ── Optimization Pipeline ────────────────────────────────────────────────
    const optimized = await optimizeImage(rawBuffer, sanitizedFileName, { variant: folder === 'thumbnails' ? 'thumbnail' : folder === 'featured' ? 'featured' : 'page' })
    const finalFileName = sanitizedFileName.replace(/\.(jpe?g|png|gif|webp)$/i, `.${optimized.extension}`)

    // Upload optimized file to R2
    const uploadResult = await uploadToSupabaseStorage(
      optimized.buffer,
      finalFileName,
      folder,
      'samachara-yogi-media',
      undefined,
      { contentType: optimized.mimeType }
    )

    // Auto-generate & upload thumbnail for page images
    let thumbnailUrl: string | undefined
    if (folder === 'pages' && optimized.extension !== 'pdf') {
      try {
        const thumbBuffer = await generateThumbnail(rawBuffer, sanitizedFileName)
        if (thumbBuffer) {
          const thumbName = finalFileName.replace(/(\.\w+)$/, '_thumb.webp')
          const thumbResult = await uploadToSupabaseStorage(
            thumbBuffer,
            thumbName,
            'thumbnails',
            'samachara-yogi-media',
            undefined,
            { contentType: 'image/webp' }
          )
          thumbnailUrl = thumbResult.url
        }
      } catch {
        // Thumbnail failure is non-fatal
      }
    }

    return NextResponse.json(
      {
        success: true,
        url: uploadResult.url,
        key: uploadResult.key,
        size: optimized.optimizedSize,
        originalSize: optimized.originalSize,
        savings: `${optimized.savingsPercent}%`,
        mimeType: optimized.mimeType,
        width: optimized.width,
        height: optimized.height,
        thumbnailUrl,
      },
      {
        headers: {
          'X-RateLimit-Limit': '10',
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
        },
      }
    )
  } catch (error: any) {
    logger.error('Upload error', { message: error.message, stack: error.stack })
    return NextResponse.json(
      { error: 'Failed to upload file', details: process.env.NODE_ENV === 'development' ? error.message : undefined },
      { status: 500 }
    )
  }
}
