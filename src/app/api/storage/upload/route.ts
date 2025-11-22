import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'
import { sanitizeFilename } from '@/lib/validation'

/**
 * Upload file to cloud storage bucket
 * This route handles the actual upload to S3/R2/etc.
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
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Authorization - Admin only
    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const folder = (formData.get('folder') as string) || 'pages'

    if (!file) {
      return NextResponse.json(
        { error: 'Missing file' },
        { status: 400 }
      )
    }

    // Validate file size (50MB max)
    const maxSize = 50 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 50MB' },
        { status: 400 }
      )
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
    const buffer = Buffer.from(bytes)

    // Sanitize filename
    const sanitizedFileName = sanitizeFilename(file.name)

    // Upload to Supabase Storage
    const bucketName = process.env.BUCKET_NAME || 'samachara-files'
    const uploadResult = await uploadToSupabaseStorage(
      buffer,
      sanitizedFileName,
      folder as 'pages' | 'thumbnails' | 'featured',
      bucketName
    )

    return NextResponse.json({
      success: true,
      url: uploadResult.url,
      key: uploadResult.key,
      size: uploadResult.size,
      mimeType: uploadResult.mimeType,
    }, {
      headers: {
        'X-RateLimit-Limit': '10',
        'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
        'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
      },
    })
  } catch (error: any) {
    // Upload error
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}

async function uploadToR2(
  buffer: Buffer,
  key: string,
  mimeType: string,
  bucketUrl: string,
  bucketName: string,
  accessKeyId?: string,
  secretAccessKey?: string
): Promise<string> {
  // Use @aws-sdk/client-s3 for R2 (S3-compatible)
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3')
  
  const endpoint = bucketUrl.includes('r2.dev') 
    ? `https://${bucketName}.r2.cloudflarestorage.com`
    : bucketUrl

  const s3Client = new S3Client({
    region: 'auto',
    endpoint,
    credentials: accessKeyId && secretAccessKey ? {
      accessKeyId,
      secretAccessKey,
    } : undefined,
  })

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  // Return public URL
  return getBucketUrl(key)
}

async function uploadToS3(
  buffer: Buffer,
  key: string,
  mimeType: string,
  bucketUrl: string,
  bucketName: string,
  accessKeyId?: string,
  secretAccessKey?: string
): Promise<string> {
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3')
  
  const s3Client = new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: accessKeyId && secretAccessKey ? {
      accessKeyId,
      secretAccessKey,
    } : undefined,
  })

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  return getBucketUrl(key)
}

async function uploadToS3Compatible(
  buffer: Buffer,
  key: string,
  mimeType: string,
  bucketUrl: string,
  bucketName: string,
  accessKeyId?: string,
  secretAccessKey?: string
): Promise<string> {
  // Generic S3-compatible upload
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3')
  
  const s3Client = new S3Client({
    region: 'auto',
    endpoint: bucketUrl,
    forcePathStyle: true,
    credentials: accessKeyId && secretAccessKey ? {
      accessKeyId,
      secretAccessKey,
    } : undefined,
  })

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  return getBucketUrl(key)
}

function getBucketUrl(key: string): string {
  const bucketUrl = process.env.BUCKET_URL
  const bucketName = process.env.BUCKET_NAME
  
  if (bucketUrl?.includes('r2.dev')) {
    return `https://${bucketName}.r2.dev/${key}`
  } else if (bucketUrl?.includes('cloudflare')) {
    return `${bucketUrl}/${key}`
  } else if (bucketUrl?.includes('s3.') || bucketUrl?.includes('amazonaws.com')) {
    const region = process.env.AWS_REGION || 'us-east-1'
    return `https://${bucketName}.s3.${region}.amazonaws.com/${key}`
  } else {
    return `${bucketUrl}/${key}`
  }
}
