import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { hashPassword, generateTokens } from '@/lib/auth'
import { rateLimit, getClientIdentifier } from '@/lib/rate-limit'
import { isValidInviteCode, sanitizeInput } from '@/lib/security'
import { RoleType } from '@prisma/client'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { logger } from '@/lib/logger'

const registerSchema = z.object({
  email: z.string().email().toLowerCase().trim().max(255),
  password: z.string().min(8).max(128).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and number'),
  name: z.union([
    z.string().trim().min(2).max(100).transform(sanitizeInput),
    z.literal(''),
  ]).optional().transform(val => val === '' ? undefined : val),
  inviteCode: z.string().min(1, 'Invite code is required').transform(val => {
    if (!val || typeof val !== 'string' || !val.trim()) {
      throw new z.ZodError([{
        code: 'custom',
        path: ['inviteCode'],
        message: 'Invite code is required',
      }])
    }
    const trimmed = val.trim().toUpperCase()
    if (!isValidInviteCode(trimmed)) {
      throw new z.ZodError([{
        code: 'custom',
        path: ['inviteCode'],
        message: 'Invalid invite code format',
      }])
    }
    return trimmed
  }),
})

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(`register:${clientId}`, {
      maxRequests: 3, // 3 registrations per 15 minutes per IP
      windowMs: 15 * 60 * 1000,
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Please try again later.' },
        { 
          status: 429,
          headers: {
            'Retry-After': Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString(),
            'X-RateLimit-Limit': '3',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
          },
        }
      )
    }

    const body = await request.json()
    const data = registerSchema.parse(body)

    // Check if user already exists (use same error message to prevent email enumeration)
    const existingUser = await withPrismaRetry(() =>
      prisma.user.findUnique({
        where: { email: data.email },
      })
    )

    if (existingUser) {
      // Don't reveal if email exists - security best practice
      return NextResponse.json(
        { error: 'Registration failed. Please check your information and try again.' },
        { status: 400 }
      )
    }

    // Invite code is now mandatory - validate it
    const normalizedCode = data.inviteCode
    
    const invite = await withPrismaRetry(() =>
      prisma.inviteCode.findUnique({
        where: { code: normalizedCode },
      })
    )

    // Use generic error message to prevent invite code enumeration
    if (!invite || !invite.isActive) {
      return NextResponse.json(
        { error: 'Invalid invite code. Please check your invite code and try again.' },
        { status: 400 }
      )
    }

    if (invite.expiresAt && invite.expiresAt < new Date()) {
      return NextResponse.json(
        { error: 'Invite code has expired. Please contact support for a new invite code.' },
        { status: 400 }
      )
    }

    if (invite.maxUses && invite.usedCount >= invite.maxUses) {
      return NextResponse.json(
        { error: 'Invite code has reached maximum usage limit. Please contact support for a new invite code.' },
        { status: 400 }
      )
    }

    const roleType = invite.roleType

    // Update invite code usage
    await withPrismaRetry(() =>
      prisma.inviteCode.update({
        where: { id: invite.id },
        data: { usedCount: { increment: 1 } },
      })
    )

    // Create user
    const passwordHash = await hashPassword(data.password)
    const user = await withPrismaRetry(() =>
      prisma.user.create({
        data: {
          email: data.email,
          passwordHash,
          name: data.name,
        },
      })
    )

    // Assign role - create role if it doesn't exist
    let role = await withPrismaRetry(() =>
      prisma.role.findUnique({
        where: { name: roleType },
      })
    )

    if (!role) {
      // Create role if it doesn't exist
      role = await withPrismaRetry(() =>
        prisma.role.create({
          data: {
            name: roleType,
            description: `Default ${roleType} role`,
          },
        })
      )
    }

    // Assign role to user
    await withPrismaRetry(() =>
      prisma.userRole.create({
        data: {
          userId: user.id,
          roleId: role.id,
        },
      })
    )

    // Check JWT secrets are set
    if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
      logger.error('JWT secrets are not configured')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }
    
    // Generate tokens
    const payload = {
      userId: user.id,
      email: user.email,
      roles: [roleType],
    }
    const { accessToken, refreshToken } = generateTokens(payload)

    // Create session
    await withPrismaRetry(() =>
      prisma.session.create({
        data: {
          userId: user.id,
          token: accessToken,
          refreshToken,
          ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          refreshExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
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
        roles: [roleType],
      },
    })

    // Set authentication cookies on response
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
    response.headers.set('X-RateLimit-Limit', '3')
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString())
    response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.resetTime).toISOString())

    // Audit log (non-blocking)
    withPrismaRetry(() =>
      prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'USER_REGISTERED',
          resource: 'user',
          resourceId: user.id,
          ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
        },
      })
    ).catch(() => {
      // Silently fail audit log - don't block registration
    })

    return response
  } catch (error: any) {
    // Log the error for debugging
    logger.error('Register API error', {
      error: error?.message || 'Unknown error',
      stack: error?.stack,
      name: error?.name,
    })

    if (error instanceof z.ZodError) {
      // Don't expose validation details in production
      const isDevelopment = process.env.NODE_ENV === 'development'
      return NextResponse.json(
        { 
          error: 'Invalid input. Please check your information and try again.',
          ...(isDevelopment && { details: error.errors })
        },
        { status: 400 }
      )
    }

    // Generic error message to prevent information leakage
    return NextResponse.json(
      { error: 'Registration failed. Please try again later.' },
      { status: 500 }
    )
  }
}

