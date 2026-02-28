import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'

// GET /api/verify/[licenseNumber] - Public verification endpoint
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ licenseNumber: string }> }
) {
    try {
        const { licenseNumber } = await params
        const licenseNumberDecoded = decodeURIComponent(licenseNumber).toUpperCase()

        if (!licenseNumberDecoded || licenseNumberDecoded.length < 3) {
            return NextResponse.json({ error: 'Invalid license number' }, { status: 400 })
        }

        const card = await withPrismaRetry(() =>
            prisma.idCard.findUnique({
                where: { licenseNumber: licenseNumberDecoded },
                select: {
                    id: true,
                    fullName: true,
                    designation: true,
                    idNumber: true,
                    licenseNumber: true,
                    bloodGroup: true,
                    joiningDate: true,
                    validUntil: true,
                    mobile: true,
                    email: true,
                    address: true,
                    state: true,
                    photoUrl: true,
                    logoUrl: true,
                    stampUrl: true,
                    status: true,
                    createdAt: true,
                },
            })
        )

        if (!card) {
            return NextResponse.json(
                { found: false, message: 'No ID card found with this license number' },
                { status: 404 }
            )
        }

        // Check if card has expired
        const now = new Date()
        const validUntil = new Date(card.validUntil)
        const isExpired = validUntil < now

        return NextResponse.json({
            found: true,
            card: {
                ...card,
                isExpired,
                statusDisplay: card.status === 'REVOKED'
                    ? 'REVOKED'
                    : isExpired
                        ? 'EXPIRED'
                        : 'ACTIVE',
            },
        })
    } catch (error) {
        console.error('Verification error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
