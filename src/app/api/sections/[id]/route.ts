import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const section = await prisma.croppedSection.findUnique({
      where: { id },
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
            issue: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
    })

    if (!section) {
      return NextResponse.json({ error: 'Section not found' }, { status: 404 })
    }

    return NextResponse.json(section)
  } catch (error) {
    console.error('[GET /api/sections/[id]]', error)
    return NextResponse.json({ error: 'Failed to fetch section' }, { status: 500 })
  }
}

/**
 * PATCH /api/sections/[id]
 * Update a cropped section
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { label, imageUrl } = body

    const section = await prisma.croppedSection.update({
      where: { id },
      data: {
        ...(label !== undefined && { label }),
        ...(imageUrl !== undefined && { imageUrl }),
      },
    })

    return NextResponse.json(section)
  } catch (error) {
    console.error('[PATCH /api/sections/[id]]', error)
    return NextResponse.json({ error: 'Failed to update section' }, { status: 500 })
  }
}

/**
 * DELETE /api/sections/[id]
 * Delete a cropped section
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const section = await prisma.croppedSection.delete({
      where: { id },
    })

    return NextResponse.json(section)
  } catch (error) {
    console.error('[DELETE /api/sections/[id]]', error)
    return NextResponse.json({ error: 'Failed to delete section' }, { status: 500 })
  }
}
