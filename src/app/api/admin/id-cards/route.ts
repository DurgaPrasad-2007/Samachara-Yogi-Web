import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'

// GET /api/admin/id-cards - List all ID cards
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const search = searchParams.get('search') || ''
        const status = searchParams.get('status') || ''
        const page = parseInt(searchParams.get('page') || '1')
        const limit = parseInt(searchParams.get('limit') || '20')
        const skip = (page - 1) * limit

        const where: any = {}
        if (search) {
            where.OR = [
                { fullName: { contains: search, mode: 'insensitive' } },
                { licenseNumber: { contains: search, mode: 'insensitive' } },
                { idNumber: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
            ]
        }
        if (status && ['ACTIVE', 'REVOKED', 'EXPIRED'].includes(status)) {
            where.status = status
        }

        const [cards, total] = await Promise.all([
            withPrismaRetry(() =>
                prisma.idCard.findMany({
                    where,
                    orderBy: { createdAt: 'desc' },
                    skip,
                    take: limit,
                })
            ),
            withPrismaRetry(() => prisma.idCard.count({ where })),
        ])

        return NextResponse.json({
            cards,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        })
    } catch (error) {
        console.error('Failed to fetch ID cards:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// POST /api/admin/id-cards - Create new ID card
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const {
            fullName,
            designation,
            idNumber,
            licenseNumber,
            bloodGroup,
            joiningDate,
            validUntil,
            mobile,
            email,
            address,
            state,
            photoUrl,
            logoUrl,
            stampUrl,
            signatureUrl,
        } = body

        // Validate required fields
        if (!fullName || !designation || !idNumber || !licenseNumber || !joiningDate || !validUntil || !mobile || !email || !address || !state) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        // Check for duplicate ID or license number
        const existing = await withPrismaRetry(() =>
            prisma.idCard.findFirst({
                where: {
                    OR: [
                        { idNumber },
                        { licenseNumber },
                    ],
                },
            })
        )

        if (existing) {
            const field = existing.idNumber === idNumber ? 'ID Number' : 'License Number'
            return NextResponse.json({ error: `${field} already exists` }, { status: 409 })
        }

        // Build QR data
        const qrData = JSON.stringify({
            name: fullName,
            id: idNumber,
            mobile,
            email,
        })

        const card = await withPrismaRetry(() =>
            prisma.idCard.create({
                data: {
                    fullName,
                    designation,
                    idNumber,
                    licenseNumber,
                    bloodGroup: bloodGroup || null,
                    joiningDate: new Date(joiningDate),
                    validUntil: new Date(validUntil),
                    mobile,
                    email,
                    address,
                    state,
                    photoUrl: photoUrl || null,
                    logoUrl: logoUrl || null,
                    stampUrl: stampUrl || null,
                    signatureUrl: signatureUrl || null,
                    qrData,
                    createdBy: user.userId,
                },
            })
        )

        return NextResponse.json({ card }, { status: 201 })
    } catch (error) {
        console.error('Failed to create ID card:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
