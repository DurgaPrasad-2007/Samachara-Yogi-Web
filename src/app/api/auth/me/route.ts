import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import { NextRequest } from 'next/server'
import { logger } from '@/lib/logger'
import { cookies } from 'next/headers'
import { verifyToken, generateTokens, setAuthCookies } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.api,
      identifier: 'auth-me',
    })

    let user = await getCurrentUser()
    
    // If no user but refresh token exists, try to refresh
    if (!user) {
      const cookieStore = await cookies()
      const refreshToken = cookieStore.get('refreshToken')?.value
      
      if (refreshToken) {
        try {
          const refreshSecret = process.env.JWT_REFRESH_SECRET
          if (refreshSecret) {
            const payload = verifyToken(refreshToken, refreshSecret)
            
            if (payload && (payload as any).userId) {
              // Get user from database
              const dbUser = await withPrismaRetry(() =>
                prisma.user.findUnique({
                  where: { id: (payload as any).userId },
                  include: {
                    roles: {
                      include: { role: true },
                    },
                  },
                })
              )

              if (dbUser && dbUser.isActive && !dbUser.isLocked) {
                // Generate new tokens
                const roles = dbUser.roles.map(ur => ur.role.name)
                const newPayload = {
                  userId: dbUser.id,
                  email: dbUser.email,
                  roles,
                }
                const { accessToken: newAccessToken, refreshToken: newRefreshToken } = generateTokens(newPayload)

                // Set new cookies
                await setAuthCookies(newAccessToken, newRefreshToken)

                user = {
                  userId: dbUser.id,
                  email: dbUser.email,
                  roles,
                }
              }
            }
          }
        } catch (error: any) {
          logger.error('Auto-refresh failed in /api/auth/me', { error: error.message })
          // Continue with null user
        }
      }
    }
    
    const response = NextResponse.json(
      user ? {
        user: {
          id: user.userId,
          email: user.email,
          roles: user.roles,
        },
      } : { user: null },
      { status: 200 }
    )

    // Add rate limit headers
    response.headers.set('X-RateLimit-Limit', '1000')
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString())
    response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.resetTime).toISOString())

    return response
  } catch (error: any) {
    // Log error but don't expose details to client
    logger.error('Error in /api/auth/me', {
      error: error.message,
      code: error.code,
    })
    
    // Return null user on error (user appears logged out)
    const response = NextResponse.json(
      { user: null },
      { status: 200 }
    )

    // Add rate limit headers even on error
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.api,
      identifier: 'auth-me',
    })
    response.headers.set('X-RateLimit-Limit', '1000')
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString())
    response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.resetTime).toISOString())

    return response
  }
}

