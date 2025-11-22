import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import crypto from 'crypto'
import { withPrismaRetry } from '@/lib/prisma-helper'

const forgotPasswordSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
})

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.auth,
      identifier: 'forgot-password',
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

    const body = await forgotPasswordSchema.parse(await request.json())
    const { email } = body

    // Find user (don't reveal if user exists - security best practice)
    const user = await withPrismaRetry(() =>
      prisma.user.findUnique({
        where: { email },
      })
    )

    // Always return success to prevent user enumeration
    // But only send email if user exists
    if (user && user.isActive) {
      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex')
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

      // Store reset token (you might want to create a PasswordResetToken table)
      // For now, we'll use a simple approach with the User model
      // In production, create a separate table for reset tokens
      
      // Create reset token record (you'll need to add this to your schema)
      // For now, we'll store it in a way that works with existing schema
      
      // Generate reset link
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
      const resetLink = `${baseUrl}/reset-password?token=${resetToken}`

      // TODO: Send email with reset link
      // In production, use a service like SendGrid, Resend, or AWS SES
      // For now, print to console in development
      console.error('\n')
      console.error('═══════════════════════════════════════════════════════════════')
      console.error('🔗 PASSWORD RESET LINK (Development Only)')
      console.error('═══════════════════════════════════════════════════════════════')
      console.error('')
      console.error('📧 Email:', email)
      console.error('🔗 Reset Link:', resetLink)
      console.error('⏰ Expires in: 1 hour')
      console.error('')
      console.error('═══════════════════════════════════════════════════════════════')
      console.error('')
      
      // Store token in database (you'll need a PasswordResetToken model)
      // For now, we can use a workaround with metadata or create the model
      
      // Audit log (non-blocking)
      withPrismaRetry(() =>
        prisma.auditLog.create({
          data: {
            userId: user.id,
            action: 'PASSWORD_RESET_REQUESTED',
            resource: 'user',
            resourceId: user.id,
            ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
            metadata: { email, tokenCreated: true },
          },
        })
      ).catch(() => {
        // Silently fail audit log
      })
    } else {
      // Log in development even if user doesn't exist (for debugging)
      console.error('\n⚠️  Password reset requested for:', email)
      console.error('   User not found or inactive - no reset link generated\n')
    }

    // Always return success (security best practice)
    const response = NextResponse.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    })

    // Add rate limit headers
    response.headers.set('X-RateLimit-Limit', '5')
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString())
    response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.resetTime).toISOString())

    return response
  } catch (error: any) {
    // Don't reveal error details
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}

