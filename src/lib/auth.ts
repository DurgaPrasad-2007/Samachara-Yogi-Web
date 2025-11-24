import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { prisma } from './prisma'
import { RoleType } from '@prisma/client'
import { withPrismaRetry } from './prisma-helper'

const JWT_SECRET = process.env.JWT_SECRET!
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!

if (!JWT_SECRET || !JWT_REFRESH_SECRET) {
  throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be set in environment variables')
}
const SESSION_TIMEOUT = parseInt(process.env.SESSION_TIMEOUT_MINUTES || '30') * 60 * 1000
const REFRESH_EXPIRY = 7 * 24 * 60 * 60 * 1000 // 7 days

export interface JWTPayload {
  userId: string
  email: string
  roles: RoleType[]
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function generateTokens(payload: JWTPayload) {
  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' })
  const refreshToken = jwt.sign({ userId: payload.userId }, JWT_REFRESH_SECRET, { expiresIn: '7d' })
  return { accessToken, refreshToken }
}

export function verifyToken(token: string, secret: string = JWT_SECRET!): JWTPayload | null {
  try {
    return jwt.verify(token, secret) as JWTPayload
  } catch {
    return null
  }
}

export async function setAuthCookies(accessToken: string, refreshToken: string) {
  const cookieStore = await cookies()
  cookieStore.set('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 15 * 60, // 15 minutes
    path: '/',
  })
  cookieStore.set('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  })
}

export async function clearAuthCookies() {
  const cookieStore = await cookies()
  cookieStore.delete('accessToken')
  cookieStore.delete('refreshToken')
}

/**
 * Get current user from cookies (read-only, no cookie modification)
 * This function can be safely called from server components
 * For token refresh, use the /api/auth/refresh endpoint
 */
export async function getCurrentUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('accessToken')?.value

  // If access token exists, try to verify it
  if (accessToken) {
    const payload = verifyToken(accessToken)
    if (payload) {
      // Access token is valid, continue with user verification
      // Verify user still exists and is active
      const user = await withPrismaRetry(() =>
        prisma.user.findUnique({
          where: { id: payload.userId },
          include: {
            roles: {
              include: { role: true },
            },
          },
        })
      )

      if (user && user.isActive && !user.isLocked) {
        // Update session last activity (non-blocking)
        withPrismaRetry(() =>
          prisma.session.updateMany({
            where: {
              userId: user.id,
              expiresAt: { gt: new Date() },
            },
            data: {
              lastActivityAt: new Date(),
            },
          })
        ).catch(() => {
          // Silently fail - don't block user authentication
        })

        return {
          userId: user.id,
          email: user.email,
          roles: user.roles.map(ur => ur.role.name),
        }
      }
    }
    // Access token exists but is invalid/expired - check for refresh token
  }

  // No valid access token - check if refresh token exists
  const refreshToken = cookieStore.get('refreshToken')?.value
  if (!refreshToken) {
    return null
  }

  // Refresh token exists but we can't refresh here (server component limitation)
  // Return null to indicate user needs to refresh via API route
  return null

  // Verify user still exists and is active
  const user = await withPrismaRetry(() =>
    prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        roles: {
          include: { role: true },
        },
      },
    })
  )

  if (!user || !user.isActive || user.isLocked) return null

  // Update session last activity (non-blocking)
  withPrismaRetry(() =>
    prisma.session.updateMany({
      where: {
        userId: user.id,
        expiresAt: { gt: new Date() },
      },
      data: {
        lastActivityAt: new Date(),
      },
    })
  ).catch(() => {
    // Silently fail - don't block user authentication
  })

  return {
    userId: user.id,
    email: user.email,
    roles: user.roles.map(ur => ur.role.name),
  }
}

export async function getUserRoles(userId: string): Promise<RoleType[]> {
  const user = await withPrismaRetry(() =>
    prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: {
          include: { role: true },
        },
      },
    })
  )

  return user?.roles.map(ur => ur.role.name) || []
}

export function hasPermission(userRoles: RoleType[], resource: string, action: string): boolean {
  // Super Admin has all permissions
  if (userRoles.includes(RoleType.SUPER_ADMIN)) return true

  // Define permission matrix
  const permissions: Record<RoleType, Record<string, string[]>> = {
    [RoleType.SUPER_ADMIN]: {},
    [RoleType.ADMIN]: {
      content: ['create', 'read', 'update', 'delete', 'manage'],
      uploads: ['create', 'read', 'update', 'delete', 'manage'],
      users: ['read', 'update'],
      roles: ['read'],
    },
    [RoleType.EDITOR]: {
      content: ['create', 'read', 'update'],
      uploads: ['create', 'read', 'update'],
    },
    [RoleType.MODERATOR]: {
      content: ['read', 'update'],
      uploads: ['read'],
    },
    [RoleType.VIEWER]: {
      content: ['read'],
    },
  }

  for (const role of userRoles) {
    const rolePerms = permissions[role]
    if (rolePerms && rolePerms[resource]?.includes(action)) {
      return true
    }
  }

  return false
}

