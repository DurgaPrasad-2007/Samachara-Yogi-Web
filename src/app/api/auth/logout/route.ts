import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { withPrismaRetry } from '@/lib/prisma-helper'

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const accessToken = cookieStore.get('accessToken')?.value

    if (accessToken) {
      const payload = verifyToken(accessToken)
      if (payload) {
        // Delete session (non-blocking)
        withPrismaRetry(() =>
          prisma.session.deleteMany({
            where: {
              userId: payload.userId,
              token: accessToken,
            },
          })
        ).catch(() => {
          // Silently fail - don't block logout
        })

        // Audit log (non-blocking)
        withPrismaRetry(() =>
          prisma.auditLog.create({
            data: {
              userId: payload.userId,
              action: 'USER_LOGOUT',
              resource: 'user',
              resourceId: payload.userId,
              ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
              userAgent: request.headers.get('user-agent') || 'unknown',
            },
          })
        ).catch(() => {
          // Silently fail - don't block logout
        })
      }
    }

    // Create response and clear cookies
    const response = NextResponse.json({ success: true })
    
    // Clear authentication cookies
    response.cookies.set('accessToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    })

    response.cookies.set('refreshToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    })

    return response
  } catch (error) {
    // Error handled - still clear cookies
    const response = NextResponse.json({ success: true })
    
    response.cookies.set('accessToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    })

    response.cookies.set('refreshToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    })

    return response
  }
}

