/**
 * Generate S3 signed upload URLs for Cloudflare R2
 * This bypasses Vercel 4.5MB limit and uploads directly to R2 from the browser
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import { checkStorageLimit } from '@/lib/storage-limit'

// Re-use the R2 client logic
let s3Client: S3Client | null = null
function getS3Client(): S3Client {
  if (s3Client) return s3Client
  s3Client = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  })
  return s3Client
}

export async function POST(request: NextRequest) {
  try {
    // Authentication & Authorization (Admin only)
    const user = await getCurrentUser()
    const hasAdminRole = user?.roles?.includes('SUPER_ADMIN') || user?.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, { ...RateLimitPresets.upload, identifier: 'signed-upload' })
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Too many upload requests.' }, { status: 429 })
    }

    const body = await request.json()
    const { files } = body

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json({ error: 'Missing files array' }, { status: 400 })
    }

    const client = getS3Client()
    const bucketName = 'samachara-yogi-media' // Hardcode to our R2 bucket
    const signed: Array<{ path: string; signedUrl: string; token: string; bucket: string }> = []

    for (const file of files) {
      const { name, type, size, path } = file

      // Check the 9.5GB limit before generating URL
      const isUnderLimit = await checkStorageLimit(size)
      if (!isUnderLimit) {
        return NextResponse.json({ error: 'STORAGE_LIMIT_REACHED' }, { status: 403 })
      }

      if (size > 50 * 1024 * 1024) {
        return NextResponse.json({ error: `File ${name} is too large. Max 50MB` }, { status: 400 })
      }

      const sanitizedFileName = name.replace(/\.\./g, '').replace(/[\/\\]/g, '_').replace(/[^a-zA-Z0-9.-]/g, '_').slice(0, 255)
      const filePath = path || sanitizedFileName

      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: filePath,
        ContentType: type,
        CacheControl: 'public, max-age=31536000, immutable',
      })

      // Generate a signed URL valid for 15 minutes
      const signedUrl = await getSignedUrl(
        client as unknown as Parameters<typeof getSignedUrl>[0],
        command as unknown as Parameters<typeof getSignedUrl>[1],
        { expiresIn: 900 }
      )

      signed.push({
        path: filePath,
        signedUrl,
        token: 'r2-bypasses-token', // Dummy token for client compatibility
        bucket: bucketName,
      })
    }

    return NextResponse.json({ success: true, signed })
  } catch (error: any) {
    console.error('Error generating presigned URLs:', error)
    return NextResponse.json({ error: 'Failed to generate upload paths', details: error.message }, { status: 500 })
  }
}
