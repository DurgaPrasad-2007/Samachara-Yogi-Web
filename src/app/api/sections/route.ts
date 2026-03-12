import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateSlug } from '@/lib/generate-slug'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/sections
 * Get all cropped sections for a page
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const pageId = searchParams.get('pageId')

    if (!pageId) {
      return NextResponse.json({ error: 'Missing pageId parameter' }, { status: 400 })
    }

    const sections = await prisma.croppedSection.findMany({
      where: { pageId },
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
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json(sections)
  } catch (error) {
    console.error('[GET /api/sections]', error)
    return NextResponse.json({ error: 'Failed to fetch sections' }, { status: 500 })
  }
}

/**
 * POST /api/sections
 * Create new cropped sections
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    // Check if user is authenticated and is admin
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { pageId, sections } = body

    if (!pageId || !sections || !Array.isArray(sections)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    // Create all sections
    const createdSections = await Promise.all(
      sections.map((section: any) =>
        prisma.croppedSection.create({
          data: {
            pageId,
            x: section.x,
            y: section.y,
            width: section.width,
            height: section.height,
            label: section.label,
            shareSlug: generateSlug(),
          },
        })
      )
    )

    return NextResponse.json(createdSections, { status: 201 })
  } catch (error) {
    console.error('[POST /api/sections]', error)
    return NextResponse.json({ error: 'Failed to create sections' }, { status: 500 })
  }
}

/**
 * DELETE /api/sections
 * Delete multiple sections
 */
export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { ids } = body

    if (!ids || !Array.isArray(ids)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    const result = await prisma.croppedSection.deleteMany({
      where: { id: { in: ids } },
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('[DELETE /api/sections]', error)
    return NextResponse.json({ error: 'Failed to delete sections' }, { status: 500 })
  }
}
