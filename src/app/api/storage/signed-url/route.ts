/**
 * Generate signed upload URLs for Supabase Storage
 * This bypasses RLS by using service role key on server
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase-storage'
import { getSupabaseCroppedBucket, getSupabasePagesBucket } from '@/lib/supabase-buckets'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'

export async function POST(request: NextRequest) {
  try {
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

    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.upload,
      identifier: 'signed-upload',
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many upload requests. Please try again later.' },
        {
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfter?.toString() || '3600',
          },
        }
      )
    }

    const body = await request.json()
    const { files } = body

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json(
        { error: 'Missing files array' },
        { status: 400 }
      )
    }

    const adminClient = getSupabaseAdminClient()
    const defaultBucket = getSupabasePagesBucket()
    const allowedBuckets = new Set([defaultBucket, getSupabaseCroppedBucket()])
    const signed: Array<{ path: string; signedUrl: string; token: string; bucket: string }> = []

    // Generate file paths for each file
    for (const file of files) {
      const { name, type, size, path, upsert, bucket } = file

      // Validate file size (50MB max)
      const maxSize = 50 * 1024 * 1024
      if (size > maxSize) {
        return NextResponse.json(
          { error: `File ${name} is too large. Maximum size is 50MB` },
          { status: 400 }
        )
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
      if (!allowedTypes.includes(type)) {
        return NextResponse.json(
          { error: `Invalid file type for ${name}: ${type}` },
          { status: 400 }
        )
      }

      // Sanitize filename
      const sanitizedFileName = name
        .replace(/\.\./g, '')
        .replace(/[\/\\]/g, '_')
        .replace(/[^a-zA-Z0-9.-]/g, '_')
        .slice(0, 255)

      const filePath = path || sanitizedFileName
      if (
        typeof filePath !== 'string' ||
        filePath.includes('..') ||
        filePath.startsWith('/') ||
        filePath.includes('\\')
      ) {
        return NextResponse.json(
          { error: `Invalid path for ${name}` },
          { status: 400 }
        )
      }

      let bucketName: string
      try {
        bucketName = resolveBucketName(bucket, defaultBucket, allowedBuckets, name)
      } catch (bucketError: any) {
        return NextResponse.json(
          { error: bucketError.message || `Invalid bucket for ${name}` },
          { status: 400 }
        )
      }

      const { data, error } = await adminClient.storage
        .from(bucketName)
        .createSignedUploadUrl(filePath, { upsert: Boolean(upsert) })

      if (error || !data?.signedUrl || !data?.token) {
        return NextResponse.json(
          { error: `Failed to create signed URL for ${name}` },
          { status: 500 }
        )
      }

      signed.push({
        path: filePath,
        signedUrl: data.signedUrl,
        token: data.token,
        bucket: bucketName,
      })
    }

    return NextResponse.json({
      success: true,
      signed,
    })
  } catch (error: any) {
    console.error('Error generating upload paths:', error)
    return NextResponse.json(
      { error: 'Failed to generate upload paths', details: error.message },
      { status: 500 }
    )
  }
}

function resolveBucketName(
  bucket: string | undefined,
  defaultBucket: string,
  allowedBuckets: Set<string>,
  fileName: string
): string {
  const resolved = bucket || defaultBucket
  if (!allowedBuckets.has(resolved)) {
    throw new Error(`Invalid bucket for ${fileName}`)
  }
  return resolved
}

