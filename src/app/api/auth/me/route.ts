import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import { NextRequest } from 'next/server'
import { logger } from '@/lib/logger'

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.api,
      identifier: 'auth-me',
    })

    const user = await getCurrentUser()
    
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

