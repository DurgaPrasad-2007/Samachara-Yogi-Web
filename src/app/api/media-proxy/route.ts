import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const CDN_URL = process.env.NEXT_PUBLIC_R2_URL || 'https://media.samacharayogi.in'
const ALLOWED_HOSTS = new Set(
  [CDN_URL, 'https://media.samacharayogi.in'].map((u) => {
    try { return new URL(u).hostname } catch { return '' }
  })
)
const MAX_BYTES = 50 * 1024 * 1024

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const imageUrl = searchParams.get('url')

    if (!imageUrl) {
      return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 })
    }

    // Handle relative or already proxied urls
    let targetUrl: string
    if (imageUrl.startsWith('/') && !imageUrl.startsWith('//')) {
      targetUrl = `${request.nextUrl.origin}${imageUrl}`
    } else {
      targetUrl = imageUrl
      if (imageUrl.includes('.r2.dev/')) {
        const filePath = imageUrl.split('.r2.dev/')[1]
        targetUrl = `${CDN_URL.replace(/\/$/, '')}/${filePath}`
      }
      // SSRF guard: only our own CDN host
      let host: string
      try {
        const u = new URL(targetUrl)
        if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('bad protocol')
        host = u.hostname
      } catch {
        return NextResponse.json({ error: 'Invalid url' }, { status: 400 })
      }
      if (!ALLOWED_HOSTS.has(host)) {
        return NextResponse.json({ error: 'Host not allowed' }, { status: 403 })
      }
    }

    const response = await fetch(targetUrl, { signal: AbortSignal.timeout(15_000), redirect: imageUrl.startsWith('/') ? 'follow' : 'error' })
    if (!response.ok || !response.body) {
      return NextResponse.json({ error: 'Failed to fetch image' }, { status: response.ok ? 502 : response.status })
    }
    const len = Number(response.headers.get('content-length') || 0)
    if (len > MAX_BYTES) {
      response.body.cancel()
      return NextResponse.json({ error: 'Image too large' }, { status: 413 })
    }

    // Stream through without buffering
    return new Response(response.body, {
      headers: {
        'Content-Type': response.headers.get('content-type') || 'image/jpeg',
        ...(len ? { 'Content-Length': String(len) } : {}),
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch (error) {
    console.error('Media proxy error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
