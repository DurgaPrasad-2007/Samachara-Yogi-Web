import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyToken, generateTokens, setAuthCookies } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import { logger } from '@/lib/logger'

/**
 * Refresh access token using refresh token
 * This endpoint can modify cookies (unlike server components)
 */
export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.auth,
      identifier: 'auth-refresh',
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { 
          error: 'Too many refresh requests. Please try again later.',
          retryAfter: rateLimitResult.retryAfter,
        },
        { 
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfter?.toString() || '3600',
            'X-RateLimit-Limit': '10',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
          },
        }
      )
    }

    const cookieStore = await cookies()
    const refreshToken = cookieStore.get('refreshToken')?.value

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'No refresh token provided' },
        { status: 401 }
      )
    }

    // Verify refresh token
    const refreshSecret = process.env.JWT_REFRESH_SECRET
    if (!refreshSecret) {
      logger.error('JWT_REFRESH_SECRET is not set')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }
    
    const payload = verifyToken(refreshToken, refreshSecret)
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid refresh token' },
        { status: 401 }
      )
    }

    // Get user from database
    const user = await withPrismaRetry(() =>
      prisma.user.findUnique({
        where: { id: (payload as any).userId },
        include: {
          roles: {
            include: { role: true },
          },
        },
      })
    )

    if (!user || !user.isActive || user.isLocked) {
      return NextResponse.json(
        { error: 'User not found or inactive' },
        { status: 401 }
      )
    }

    // Generate new tokens
    const roles = user.roles.map(ur => ur.role.name)
    const newPayload = {
      userId: user.id,
      email: user.email,
      roles,
    }
    const { accessToken: newAccessToken, refreshToken: newRefreshToken } = generateTokens(newPayload)

    // Set new cookies
    await setAuthCookies(newAccessToken, newRefreshToken)

    return NextResponse.json(
      { 
        success: true,
        user: {
          id: user.id,
          email: user.email,
          roles,
        },
      },
      {
        headers: {
          'X-RateLimit-Limit': '10',
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
        },
      }
    )
  } catch (error: any) {
    logger.error('Token refresh error', { error: error.message })
    return NextResponse.json(
      { error: 'Failed to refresh token' },
      { status: 500 }
    )
  }
}

