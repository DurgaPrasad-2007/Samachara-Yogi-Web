import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'
import { sanitizeFilename } from '@/lib/validation'
import { checkStorageLimit } from '@/lib/storage-limit'
import { optimizeImage, generateThumbnail } from '@/lib/image-optimizer'
import { logger } from '@/lib/logger'

const MAX_SIZE = 50 * 1024 * 1024
const FOLDERS = ['pages', 'thumbnails', 'featured'] as const

/** Detect real type from magic bytes; null if not an allowed type. */
function sniffMime(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'image/png'
  if (b.subarray(0, 4).toString('latin1') === 'GIF8') return 'image/gif'
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp'
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf'
  return null
}

/**
 * Upload file to Cloudflare R2 with optimization pipeline.
 * Admin-only. Runs image through WebP conversion and resizing before upload.
 */
export async function POST(request: NextRequest) {
  try {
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

    // Rate limit per user (generous: ~200 files per issue, several issues/hour)
    const rateLimitResult = rateLimit(user.userId, { maxRequests: 1500, windowMs: 60 * 60 * 1000, identifier: 'upload' })
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many upload requests. Please try again later.', retryAfter: rateLimitResult.retryAfter },
        { status: 429, headers: { 'Retry-After': rateLimitResult.retryAfter?.toString() || '3600' } }
      )
    }

    // Reject non-multipart / oversized bodies before buffering
    if (!request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data')) {
      return NextResponse.json({ error: 'Content-Type must be multipart/form-data' }, { status: 415 })
    }
    const contentLength = Number(request.headers.get('content-length'))
    if (!Number.isFinite(contentLength) || contentLength <= 0 || contentLength > MAX_SIZE + 1024 * 1024) {
      return NextResponse.json({ error: 'File too large. Maximum size is 50MB' }, { status: 413 })
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const folderRaw = formData.get('folder') ?? 'pages'
    const folder = FOLDERS.find((f) => f === folderRaw)

    if (!folder) {
      return NextResponse.json({ error: 'Invalid folder' }, { status: 400 })
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Missing file' }, { status: 400 })
    }

    // Validate file size (50MB max — before optimization)
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File too large. Maximum size is 50MB' }, { status: 400 })
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const rawBuffer = Buffer.from(bytes)

    // Validate real file type from magic bytes (client file.type is untrusted)
    const sniffed = sniffMime(rawBuffer)
    if (!sniffed || (file.type && file.type !== sniffed)) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed types: JPEG, PNG, WebP, GIF, PDF' },
        { status: 400 }
      )
    }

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
          'X-RateLimit-Limit': '1500',
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
        },
      }
    )
  } catch (error: any) {
    logger.error('Upload error', { message: error.message, stack: error.stack })
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}
