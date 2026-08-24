import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const imageUrl = searchParams.get('url')

    if (!imageUrl) {
      return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 })
    }

    // Handle relative or already proxied urls
    if (imageUrl.startsWith('/')) {
      const origin = request.nextUrl.origin
      const fullUrl = `${origin}${imageUrl}`
      const response = await fetch(fullUrl)
      if (!response.ok) {
        return NextResponse.json({ error: 'Failed to fetch local image' }, { status: response.status })
      }
      const contentType = response.headers.get('content-type') || 'image/jpeg'
      const blob = await response.blob()
      return new NextResponse(blob, {
        headers: {
          'Content-Type': contentType,
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=86400',
        },
      })
    }

    let targetUrl = imageUrl
    if (imageUrl.includes('.r2.dev/')) {
      const parts = imageUrl.split('.r2.dev/')
      const filePath = parts[1]
      const cdnUrl = process.env.NEXT_PUBLIC_R2_URL || 'https://media.samacharayogi.in'
      const cleanCdnUrl = cdnUrl.endsWith('/') ? cdnUrl.slice(0, -1) : cdnUrl
      targetUrl = `${cleanCdnUrl}/${filePath}`
    }

    const response = await fetch(targetUrl)
    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch remote image' }, { status: response.status })
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg'
    const blob = await response.blob()

    return new NextResponse(blob, {
      headers: {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch (error) {
    console.error('Media proxy error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
