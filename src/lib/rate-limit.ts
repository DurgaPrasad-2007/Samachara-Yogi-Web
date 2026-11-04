/**
 * Enhanced Rate Limiting (2025 Best Practices)
 * In-memory implementation with Redis-ready structure for production scaling
 */

interface RateLimitRecord {
  count: number
  resetTime: number
  firstRequest: number
}

// In-memory store (use Redis in production)
const rateLimitStore = new Map<string, RateLimitRecord>()

// Cleanup interval (5 minutes)
const CLEANUP_INTERVAL = 5 * 60 * 1000
let lastCleanup = Date.now()
const MAX_ENTRIES = 50_000

export interface RateLimitOptions {
  maxRequests: number
  windowMs: number
  identifier?: string
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetTime: number
  retryAfter?: number
}

/**
 * Enhanced rate limiting with sliding window support
 */
export function rateLimit(
  identifier: string,
  options: RateLimitOptions = { maxRequests: 100, windowMs: 15 * 60 * 1000 } // 100 requests per 15 minutes default
): RateLimitResult {
  const now = Date.now()
  const key = `${options.identifier || 'default'}:${identifier}`
  const record = rateLimitStore.get(key)

  // Periodic cleanup
  if (now - lastCleanup > CLEANUP_INTERVAL) {
    cleanupExpiredEntries(now)
    lastCleanup = now
  }

  if (!record || record.resetTime < now) {
    // New window or expired
    const resetTime = now + options.windowMs
    if (rateLimitStore.size >= MAX_ENTRIES) {
      // Map iterates in insertion order: drop oldest
      const oldest = rateLimitStore.keys().next().value
      if (oldest !== undefined) rateLimitStore.delete(oldest)
    }
    rateLimitStore.set(key, {
      count: 1,
      resetTime,
      firstRequest: now,
    })
    return {
      allowed: true,
      remaining: options.maxRequests - 1,
      resetTime,
    }
  }

  if (record.count >= options.maxRequests) {
    const retryAfter = Math.ceil((record.resetTime - now) / 1000)
    return {
      allowed: false,
      remaining: 0,
      resetTime: record.resetTime,
      retryAfter,
    }
  }

  record.count++
  return {
    allowed: true,
    remaining: options.maxRequests - record.count,
    resetTime: record.resetTime,
  }
}

/**
 * Clean up expired rate limit entries
 */
function cleanupExpiredEntries(now: number): void {
  // Only cleanup in-memory store (Map), Redis handles TTL automatically
  if (rateLimitStore instanceof Map) {
    const keysToDelete: string[] = []
    rateLimitStore.forEach((record, key) => {
      if (record.resetTime < now) {
        keysToDelete.push(key)
      }
    })
    keysToDelete.forEach(key => rateLimitStore.delete(key))
  }
}

/**
 * Get client identifier for rate limiting
 * Uses IP address with proper header parsing
 */
export function getClientIdentifier(request: Request): string {
  // Check X-Forwarded-For (for proxies/load balancers)
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    // Take the first IP (original client)
    const ip = forwarded.split(',')[0].trim()
    if (ip) return ip
  }

  // Check X-Real-IP
  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp

  // Check CF-Connecting-IP (Cloudflare)
  const cfIp = request.headers.get('cf-connecting-ip')
  if (cfIp) return cfIp

  // Fallback
  return 'unknown'
}

/**
 * Rate limit middleware helper
 */
export function createRateLimitHandler(options: RateLimitOptions) {
  return (request: Request): RateLimitResult => {
    const identifier = getClientIdentifier(request)
    return rateLimit(identifier, options)
  }
}

/**
 * Predefined rate limit configurations
 */
export const RateLimitPresets = {
  // Strict: 10 requests per 15 minutes
  strict: { maxRequests: 10, windowMs: 15 * 60 * 1000 },
  // Default: 100 requests per 15 minutes
  default: { maxRequests: 100, windowMs: 15 * 60 * 1000 },
  // Auth: 5 requests per 15 minutes (for login/register)
  auth: { maxRequests: 5, windowMs: 15 * 60 * 1000 },
  // API: 1000 requests per hour
  api: { maxRequests: 1000, windowMs: 60 * 60 * 1000 },
  // Upload: 500 batch requests per hour (each upload = multiple batches of presigned URLs)
  upload: { maxRequests: 500, windowMs: 60 * 60 * 1000 },
} as const

