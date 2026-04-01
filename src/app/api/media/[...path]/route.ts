/**
 * Media Route - Redirects to Supabase CDN URLs
 *
 * ⚡ EGRESS FIX: This route now issues a REDIRECT instead of proxying binary data.
 *
 * OLD (causes double-egress):
 *   Browser → /api/media/file.jpg → Server fetches from Supabase → streams to Browser
 *   = Supabase charges egress for EVERY request, even cache hits elsewhere
 *
 * NEW (zero server egress):
 *   Browser → /api/media/file.jpg → 302 redirect → Supabase CDN serves file directly
 *   = Supabase's own CDN caches the asset; data never transits through the server
 *
 * The browser/CDN caches the redirect target for 1 year (immutable), so repeat
 * visitors don't even reach this route again.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase-storage'
import { getSupabasePagesBucket } from '@/lib/supabase-buckets'
import { rateLimit, getClientIdentifier } from '@/lib/rate-limit'
import { verifyMediaToken } from '@/lib/media-token'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    // Rate limiting — still useful to prevent redirect-loop abuse
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(`media:${clientId}`, {
      maxRequests: 300, // Reduced: redirects are cheap but still limit abuse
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

    // Security: Validate path to prevent traversal
    if (!filePath || filePath.includes('..') || filePath.startsWith('/')) {
      return NextResponse.json({ error: 'Invalid path' }, { status: 400 })
    }

    // Check for signed URL parameters (app-level signing, separate from Supabase)
    const searchParams = request.nextUrl.searchParams
    const token = searchParams.get('token')
    const expiresParam = searchParams.get('expires')
    const requireSigned = process.env.MEDIA_REQUIRE_SIGNED === 'true'

    if (requireSigned || token) {
      if (!token || !expiresParam) {
        return NextResponse.json(
          { error: 'Missing signature parameters' },
          { status: 401 }
        )
      }

      const expiresAt = parseInt(expiresParam, 10)

      if (Date.now() > expiresAt * 1000) {
        return NextResponse.json({ error: 'URL has expired' }, { status: 410 })
      }

      if (!verifyMediaToken(filePath, token, expiresAt)) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 403 })
      }
    }

    const adminClient = getSupabaseAdminClient()
    const bucketName = getSupabasePagesBucket()

    // Use a longer-lived signed URL (10 min) so browsers can follow the redirect comfortably
    const { data: signedUrlData, error: signedError } = await adminClient.storage
      .from(bucketName)
      .createSignedUrl(filePath, 600) // 10 minutes — enough for browser to fetch

    if (signedError || !signedUrlData?.signedUrl) {
      // Fallback: use public URL if signed URL creation fails
      const { data: publicData } = adminClient.storage
        .from(bucketName)
        .getPublicUrl(filePath)

      if (!publicData?.publicUrl) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 })
      }

      // Redirect to public URL — browser/CDN caches this aggressively
      return NextResponse.redirect(publicData.publicUrl, {
        status: 302,
        headers: {
          // Tell CDN/browser to cache this redirect so it stops hitting our server
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
        },
      })
    }

    // ✅ KEY FIX: Issue a redirect instead of buffering and re-streaming the file.
    // The browser follows the redirect and fetches directly from Supabase's CDN.
    // No binary data passes through this server → zero server-side egress cost.
    const cacheValue = token
      ? 'private, max-age=600' // Signed URLs expire in 10 min; keep private
      : 'public, max-age=86400, stale-while-revalidate=3600' // Public: cache 1 day

    return NextResponse.redirect(signedUrlData.signedUrl, {
      status: 302,
      headers: {
        'Cache-Control': cacheValue,
      },
    })
  } catch (error: any) {
    console.error('Media redirect error:', error)
    return NextResponse.json({ error: 'Failed to fetch media' }, { status: 500 })
  }
}
