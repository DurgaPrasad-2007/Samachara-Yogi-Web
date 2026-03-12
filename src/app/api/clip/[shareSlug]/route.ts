import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/clip/[shareSlug]
 * Get a public clip by share slug
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shareSlug: string }> }
) {
  try {
    const { shareSlug } = await params

    const section = await prisma.croppedSection.findUnique({
      where: { shareSlug },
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
        page: {
          select: {
            id: true,
            pageNumber: true,
            imageUrl: true,
            pdfUrl: true,
            issue: {
              select: {
                id: true,
                title: true,
                date: true,
              },
            },
          },
        },
      },
    })

    if (!section) {
      return NextResponse.json({ error: 'Clip not found' }, { status: 404 })
    }

    return NextResponse.json(section)
  } catch (error) {
    console.error('[GET /api/clip/[shareSlug]]', error)
    return NextResponse.json({ error: 'Failed to fetch clip' }, { status: 500 })
  }
}
