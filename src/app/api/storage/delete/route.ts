import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

/**
 * Delete file from cloud storage bucket
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user has admin role
    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const { key } = await request.json()

    if (!key) {
      return NextResponse.json(
        { error: 'Missing key' },
        { status: 400 }
      )
    }

    const bucketProvider = process.env.STORAGE_PROVIDER || 'r2'
    const bucketUrl = process.env.BUCKET_URL
    const bucketName = process.env.BUCKET_NAME
    const accessKeyId = process.env.BUCKET_ACCESS_KEY_ID
    const secretAccessKey = process.env.BUCKET_SECRET_ACCESS_KEY

    if (!bucketUrl || !bucketName) {
      return NextResponse.json(
        { error: 'Bucket not configured' },
        { status: 500 }
      )
    }

    const { S3Client, DeleteObjectCommand } = await import('@aws-sdk/client-s3')
    
    const endpoint = bucketProvider === 'r2' || bucketProvider === 'cloudflare'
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
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
    )

    return NextResponse.json({
      success: true,
      message: 'File deleted successfully',
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    )
  }
}

