import { NextRequest, NextResponse } from 'next/server'

/**
 * Cron job endpoint for automatic cleanup
 * Call this endpoint periodically (e.g., daily via Vercel Cron or similar)
 * 
 * To set up with Vercel Cron:
 * Add to vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/cleanup",
 *     "schedule": "0 2 * * *"
 *   }]
 * }
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret for security
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Call the cleanup endpoint
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
    const cleanupResponse = await fetch(`${baseUrl}/api/admin/cleanup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Use a system token or skip auth for cron
        'Authorization': `Bearer ${process.env.CRON_SECRET || 'system'}`,
      },
    })

    if (!cleanupResponse.ok) {
      throw new Error('Cleanup failed')
    }

    const result = await cleanupResponse.json()

    return NextResponse.json({
      success: true,
      message: 'Cleanup completed',
      result,
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Cleanup job failed' },
      { status: 500 }
    )
  }
}

