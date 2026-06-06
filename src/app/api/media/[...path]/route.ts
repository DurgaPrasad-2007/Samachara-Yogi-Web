/**
 * Media Route - Redirects to Cloudflare R2 public URLs
 * Simple, fast, zero Supabase dependency.
 */

import { NextRequest, NextResponse } from 'next/server'
import { rateLimit, getClientIdentifier } from '@/lib/rate-limit'
import { verifyMediaToken } from '@/lib/media-token'
import { logger } from '@/lib/logger'

const R2_PUBLIC_URL = process.env.NEXT_PUBLIC_R2_URL || ''

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(`media:${clientId}`, {
      maxRequests: 300,
      windowMs: 15 * 60 * 1000,
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': rateLimitResult.retryAfter?.toString() || '900' } }
      )
    }

    const { path } = await params
    let filePath = path.join('/')

    if (!filePath || filePath.includes('..') || filePath.startsWith('/')) {
      return NextResponse.json({ error: 'Invalid path' }, { status: 400 })
    }

    // Failsafe: if path starts with 'api/media/', strip it to prevent 404 on R2 redirect
    if (filePath.startsWith('api/media/')) {
      filePath = filePath.replace('api/media/', '')
    }

    // Optional signed URL check (app-level, not Supabase)
    const searchParams = request.nextUrl.searchParams
    const token = searchParams.get('token')
    const expiresParam = searchParams.get('expires')
    const requireSigned = process.env.MEDIA_REQUIRE_SIGNED === 'true'

    if (requireSigned || token) {
      if (!token || !expiresParam) {
        return NextResponse.json({ error: 'Missing signature parameters' }, { status: 401 })
      }
      const expiresAt = parseInt(expiresParam, 10)
      if (Date.now() > expiresAt * 1000) {
        return NextResponse.json({ error: 'URL has expired' }, { status: 410 })
      }
      if (!verifyMediaToken(filePath, token, expiresAt)) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 403 })
      }
    }

    if (!R2_PUBLIC_URL) {
      return NextResponse.json({ error: 'Storage not configured' }, { status: 500 })
    }

    // Direct redirect to R2 public URL — no Supabase involved at all
    // Do not cache the redirect response itself in the browser to prevent domain configuration changes or stale redirect targets from being stuck in browser cache.
    const r2Url = `${R2_PUBLIC_URL}/${filePath}`
    return NextResponse.redirect(r2Url, {
      status: 302,
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate' },
    })
  } catch (error: any) {
    logger.error('Media redirect error', { statusCode: 500 })
    return NextResponse.json({ error: 'Failed to fetch media' }, { status: 500 })
  }
}
