import { NextRequest, NextResponse } from 'next/server'

/**
 * IndexNow API endpoint
 * Notifies search engines about URL changes for faster indexing
 * Supports Bing, Yandex, and other IndexNow-compatible search engines
 * 
 * Usage: POST /api/indexnow
 * Body: { url: "https://example.com/page", key: "your-indexnow-key" }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url, key } = body

    if (!url || !key) {
      return NextResponse.json(
        { error: 'Missing url or key parameter' },
        { status: 400 }
      )
    }

    // Validate URL
    try {
      new URL(url)
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      )
    }

    // IndexNow API endpoints
    const indexNowEndpoints = [
      'https://api.indexnow.org/indexnow',
      'https://www.bing.com/indexnow',
      'https://yandex.com/indexnow',
    ]

    // Send notifications to all IndexNow-compatible search engines
    const results = await Promise.allSettled(
      indexNowEndpoints.map(endpoint =>
        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            host: new URL(url).hostname,
            key,
            keyLocation: `${new URL(url).origin}/api/indexnow/key.txt`,
            urlList: [url],
          }),
        })
      )
    )

    const successCount = results.filter(r => r.status === 'fulfilled').length

    return NextResponse.json({
      success: true,
      message: `Notified ${successCount} search engines`,
      url,
    })
  } catch (error: any) {
    console.error('IndexNow error:', error)
    return NextResponse.json(
      { error: 'Failed to notify search engines' },
      { status: 500 }
    )
  }
}

/**
 * GET endpoint to serve IndexNow key file
 * Place your IndexNow key in .env as INDEXNOW_KEY
 */
export async function GET() {
  const key = process.env.INDEXNOW_KEY || 'generate-a-random-key-here'
  
  return new NextResponse(key, {
    headers: {
      'Content-Type': 'text/plain',
    },
  })
}

