/**
 * Media Proxy API - Masks Supabase URLs behind your own domain
 * 
 * Features:
 * - URL masking: /api/media/pages/image.jpg instead of supabase.co/...
 * - Signed URLs with expiration (default 1 hour)
 * - On-demand URL generation
 * - Caching headers for performance
 * - Rate limiting to prevent abuse
 * 
 * Usage:
 * - Direct access: /api/media/pages/12345-image.jpg
 * - Signed access: /api/media/pages/12345-image.jpg?token=xxx&expires=xxx
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase-storage'
import { rateLimit, getClientIdentifier } from '@/lib/rate-limit'
import crypto from 'crypto'

// Signed URL secret - should be set in environment
const getSigningSecret = () => {
  const secret = process.env.MEDIA_URL_SECRET || process.env.JWT_SECRET
  if (!secret) {
    throw new Error('MEDIA_URL_SECRET or JWT_SECRET must be set')
  }
  return secret
}

// Default expiration: 1 hour (in seconds)
const DEFAULT_EXPIRY_SECONDS = 3600
// Maximum expiration: 24 hours
const MAX_EXPIRY_SECONDS = 86400

/**
 * Generate a signed token for a media path
 */
export function generateMediaToken(path: string, expiresAt: number): string {
  const secret = getSigningSecret()
  const data = `${path}:${expiresAt}`
  return crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('hex')
    .slice(0, 32) // Shorter token for URL friendliness
}

/**
 * Verify a signed token
 */
function verifyMediaToken(path: string, token: string, expiresAt: number): boolean {
  const expectedToken = generateMediaToken(path, expiresAt)
  return crypto.timingSafeEqual(
    Buffer.from(token),
    Buffer.from(expectedToken)
  )
}

/**
 * GET /api/media/[...path]
 * 
 * Proxies media files from Supabase Storage through your domain
 * Supports both public and signed URL access
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(`media:${clientId}`, {
      maxRequests: 500, // 500 requests per 15 minutes per IP
      windowMs: 15 * 60 * 1000,
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { 
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfter?.toString() || '900',
          },
        }
      )
    }

    const { path } = await params
    const filePath = path.join('/')

    // Security: Validate path
    if (!filePath || filePath.includes('..') || filePath.startsWith('/')) {
      return NextResponse.json(
        { error: 'Invalid path' },
        { status: 400 }
      )
    }

    // Check for signed URL parameters
    const searchParams = request.nextUrl.searchParams
    const token = searchParams.get('token')
    const expiresParam = searchParams.get('expires')
    const requireSigned = process.env.MEDIA_REQUIRE_SIGNED === 'true'

    // If signed URLs are required, verify the token
    if (requireSigned || token) {
      if (!token || !expiresParam) {
        return NextResponse.json(
          { error: 'Missing signature parameters' },
          { status: 401 }
        )
      }

      const expiresAt = parseInt(expiresParam, 10)
      
      // Check expiration
      if (Date.now() > expiresAt * 1000) {
        return NextResponse.json(
          { error: 'URL has expired' },
          { status: 410 } // Gone
        )
      }

      // Verify signature
      if (!verifyMediaToken(filePath, token, expiresAt)) {
        return NextResponse.json(
          { error: 'Invalid signature' },
          { status: 403 }
        )
      }
    }

    // Get signed download URL from Supabase (server-side)
    const adminClient = getSupabaseAdminClient()
    const bucketName = process.env.SUPABASE_BUCKET_NAME || 'samachara-files'

    // Create a signed URL for Supabase (60 seconds is enough for proxy)
    const { data: signedUrlData, error: signedError } = await adminClient.storage
      .from(bucketName)
      .createSignedUrl(filePath, 60) // 60 second expiry for internal fetch

    if (signedError || !signedUrlData?.signedUrl) {
      // Try public URL as fallback
      const { data: publicData } = adminClient.storage
        .from(bucketName)
        .getPublicUrl(filePath)

      if (!publicData?.publicUrl) {
        return NextResponse.json(
          { error: 'File not found' },
          { status: 404 }
        )
      }

      // Fetch from public URL
      const response = await fetch(publicData.publicUrl)
      if (!response.ok) {
        return NextResponse.json(
          { error: 'File not found' },
          { status: 404 }
        )
      }

      const contentType = response.headers.get('content-type') || 'application/octet-stream'
      const buffer = await response.arrayBuffer()

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }

    // Fetch the file from Supabase using signed URL
    const response = await fetch(signedUrlData.signedUrl)
    
    if (!response.ok) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      )
    }

    // Get content type and stream the response
    const contentType = response.headers.get('content-type') || 'application/octet-stream'
    const contentLength = response.headers.get('content-length')
    const buffer = await response.arrayBuffer()

    // Determine cache duration based on whether it's a signed request
    const cacheControl = token 
      ? 'private, max-age=3600' // 1 hour for signed URLs
      : 'public, max-age=31536000, immutable' // 1 year for public

    const headers: HeadersInit = {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    }

    if (contentLength) {
      headers['Content-Length'] = contentLength
    }

    return new NextResponse(buffer, {
      status: 200,
      headers,
    })

  } catch (error: any) {
    console.error('Media proxy error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch media' },
      { status: 500 }
    )
  }
}
