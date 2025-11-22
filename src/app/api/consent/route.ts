import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { ConsentCategory } from '@prisma/client'
import { z } from 'zod'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'

const consentSchema = z.object({
  consents: z.record(z.string(), z.boolean()),
})

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.default,
      identifier: 'consent',
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { 
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfter?.toString() || '900',
          },
        }
      )
    }

    const body = consentSchema.parse(await request.json())
    const { consents } = body

    const user = await getCurrentUser()
    const sessionId = request.cookies.get('sessionId')?.value || `anon-${Date.now()}`
    const ipAddress = request.headers.get('x-forwarded-for') || request.ip || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'

    const consentVersion = process.env.CONSENT_VERSION || '1.0'

    // Save each consent category
    for (const [category, consented] of Object.entries(consents)) {
      // Validate category
      if (!Object.values(ConsentCategory).includes(category as ConsentCategory)) {
        continue // Skip invalid categories
      }

      await prisma.consent.create({
        data: {
          userId: user?.userId || null,
          sessionId: user ? null : sessionId,
          category: category as ConsentCategory,
          consented: consented as boolean,
          version: consentVersion,
          ipAddress,
          userAgent,
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to save consent' },
      { status: 500 }
    )
  }
}

