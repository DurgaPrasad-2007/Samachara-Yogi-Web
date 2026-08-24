import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

/**
 * GET /api/clips-by-page?pageId=xxx
 * Retrieves all clips made on a specific page
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const pageId = searchParams.get('pageId')

    if (!pageId) {
      return NextResponse.json({ error: 'Missing pageId parameter' }, { status: 400 })
    }

    const clips = await prisma.croppedSection.findMany({
      where: { pageId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        x: true,
        y: true,
        width: true,
        height: true,
        label: true,
        shareSlug: true,
        imageUrl: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ success: true, clips }, {
      headers: {
        'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=59',
      }
    })
  } catch (error) {
    console.error('[GET /api/clips-by-page] Error:', error)
    return NextResponse.json({ error: 'Failed to fetch clips for page' }, { status: 500 })
  }
}
