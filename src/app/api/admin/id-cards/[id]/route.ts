import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'

// GET /api/admin/id-cards/[id] - Get single ID card
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const card = await withPrismaRetry(() =>
            prisma.idCard.findUnique({
                where: { id },
            })
        )

        if (!card) {
            return NextResponse.json({ error: 'ID card not found' }, { status: 404 })
        }

        return NextResponse.json({ card })
    } catch (error) {
        console.error('Failed to fetch ID card:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// PUT /api/admin/id-cards/[id] - Update ID card status
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { status } = body

        if (!status || !['ACTIVE', 'REVOKED', 'EXPIRED'].includes(status)) {
            return NextResponse.json({ error: 'Invalid status. Must be ACTIVE, REVOKED, or EXPIRED' }, { status: 400 })
        }

        const existing = await withPrismaRetry(() =>
            prisma.idCard.findUnique({
                where: { id },
            })
        )

        if (!existing) {
            return NextResponse.json({ error: 'ID card not found' }, { status: 404 })
        }

        const updateData: any = { status }
        if (status === 'REVOKED') {
            updateData.revokedAt = new Date()
            updateData.revokedBy = user.userId
        } else if (status === 'ACTIVE') {
            updateData.revokedAt = null
            updateData.revokedBy = null
        }

        const card = await withPrismaRetry(() =>
            prisma.idCard.update({
                where: { id },
                data: updateData,
            })
        )

        return NextResponse.json({ card })
    } catch (error) {
        console.error('Failed to update ID card:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
