import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { verifyPassword, generateTokens } from '@/lib/auth'
import { rateLimit, getClientIdentifier } from '@/lib/rate-limit'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { logger } from '@/lib/logger'
import { updateUserLoginState } from '@/lib/user-login-tracking'

const loginSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(1),
})

const MAX_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5')
const LOCKOUT_MINUTES = parseInt(process.env.LOCKOUT_DURATION_MINUTES || '30')

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(`login:${clientId}`, {
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again later.' },
        { 
          status: 429,
          headers: {
            'Retry-After': Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString(),
          },
        }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const data = loginSchema.parse(body)

    // Find user with roles (with retry for prepared statement errors)
    const user = await withPrismaRetry(() =>
      prisma.user.findUnique({
        where: { email: data.email },
        include: {
          roles: {
            include: {
              role: true,
            },
          },
        },
      })
    )

    // Use generic error message to prevent user enumeration
    const genericError = { error: 'Invalid email or password' }

    if (!user) {
      return NextResponse.json(genericError, { status: 401 })
    }

    // Check if account is locked
    if (user.isLocked && user.lockedUntil && user.lockedUntil > new Date()) {
      return NextResponse.json(
        { error: 'Account is locked. Please try again later.' },
        { status: 403 }
      )
    }

    // Check if account is active
    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Account is disabled' },
        { status: 403 }
      )
    }

    // Verify password
    const isValid = await verifyPassword(data.password, user.passwordHash)

    if (!isValid) {
      // Increment failed attempts
      const failedAttempts = user.failedLoginAttempts + 1
      const isLocked = failedAttempts >= MAX_ATTEMPTS

      try {
        await withPrismaRetry(() =>
          prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: failedAttempts,
              isLocked: isLocked,
              lockedUntil: isLocked
                ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
                : null,
            },
          })
        )
      } catch (error: any) {
        await updateUserLoginState(user.id, {
          failedLoginAttempts: failedAttempts,
          isLocked: isLocked,
          lockedUntil: isLocked
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
            : null,
        })
      }

      // Audit log (non-blocking)
      prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'LOGIN_FAILED',
          resource: 'user',
          resourceId: user.id,
          ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          metadata: { failedAttempts },
        },
      }).catch(() => {
        // Silently fail audit log
      })

      return NextResponse.json(genericError, { status: 401 })
    }

    // Reset failed attempts on successful login
    const ipAddress = request.headers.get('x-forwarded-for') || request.ip || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'

    try {
      await withPrismaRetry(() =>
        prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: 0,
            isLocked: false,
            lockedUntil: null,
            lastLoginAt: new Date(),
            lastLoginIp: ipAddress,
            lastLoginDevice: userAgent,
          },
        })
      )
    } catch (error: any) {
      await updateUserLoginState(user.id, {
        failedLoginAttempts: 0,
        isLocked: false,
        lockedUntil: null,
        lastLoginAt: new Date(),
        lastLoginIp: ipAddress,
        lastLoginDevice: userAgent,
      })
    }

    // Extract roles as array of RoleType enum values
    const roles = user.roles.map(ur => ur.role.name)
    
    // Check JWT secrets are set
    if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
      logger.error('JWT secrets are not configured')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }
    
    // Generate JWT tokens
    const payload = {
      userId: user.id,
      email: user.email,
      roles,
    }
    const { accessToken, refreshToken } = generateTokens(payload)

    // Create session
    await withPrismaRetry(() =>
      prisma.session.create({
        data: {
          userId: user.id,
          token: accessToken,
          refreshToken,
          ipAddress,
          userAgent,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
          refreshExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      })
    )

    // Create response with user data
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roles: roles, // Array of RoleType enum values
      },
    })

    // Set authentication cookies
    response.cookies.set('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 minutes
      path: '/',
    })

    response.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    })

    // Add rate limit headers
    response.headers.set('X-RateLimit-Limit', '10')
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString())
    response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.resetTime).toISOString())

    // Audit log for successful login (non-blocking)
    withPrismaRetry(() =>
      prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'USER_LOGIN',
          resource: 'user',
          resourceId: user.id,
          ipAddress,
          userAgent,
        },
      })
    ).catch(() => {
      // Silently fail audit log - don't block login
    })

    return response
  } catch (error: any) {
    // Log the error for debugging
    logger.error('Login API error', {
      error: error?.message || 'Unknown error',
      stack: error?.stack,
      name: error?.name,
    })

    if (error instanceof z.ZodError) {
      const isDevelopment = process.env.NODE_ENV === 'development'
      return NextResponse.json(
        { 
          error: 'Invalid input. Please check your information and try again.',
          ...(isDevelopment && { details: error.errors })
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
