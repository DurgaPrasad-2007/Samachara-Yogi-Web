/**
 * API endpoint to generate signed media URLs on-demand
 * 
 * POST /api/media/sign
 * Body: { path: string, expiresIn?: number }
 * Returns: { url: string, expiresAt: number }
 */

import { NextRequest, NextResponse } from 'next/server'
import { generateSignedMediaUrl } from '@/lib/media-url'
import { rateLimit, getClientIdentifier } from '@/lib/rate-limit'

// Maximum expiration time: 24 hours
const MAX_EXPIRES_IN = 86400
// Default expiration: 1 hour
const DEFAULT_EXPIRES_IN = 3600

export async function POST(request: NextRequest) {
  try {
    // Rate limiting - stricter for URL signing
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(`media-sign:${clientId}`, {
      maxRequests: 100, // 100 signed URL requests per 15 minutes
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

    const body = await request.json()
    const { path, expiresIn = DEFAULT_EXPIRES_IN } = body

    // Validate path
    if (!path || typeof path !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid path' },
        { status: 400 }
      )
    }

    // Security: Prevent path traversal
    if (path.includes('..') || path.includes('\\')) {
      return NextResponse.json(
        { error: 'Invalid path' },
        { status: 400 }
      )
    }

    // Validate expiration time
    const validExpiresIn = Math.min(
      Math.max(60, Number(expiresIn) || DEFAULT_EXPIRES_IN), // Minimum 60 seconds
      MAX_EXPIRES_IN // Maximum 24 hours
    )

    // Generate signed URL
    const url = generateSignedMediaUrl(path, { expiresIn: validExpiresIn })
    const expiresAt = Math.floor(Date.now() / 1000) + validExpiresIn

    return NextResponse.json({
      url,
      expiresAt,
      expiresIn: validExpiresIn,
    })

  } catch (error: any) {
    console.error('Error signing media URL:', error)
    return NextResponse.json(
      { error: 'Failed to generate signed URL' },
      { status: 500 }
    )
  }
}
