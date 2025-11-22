/**
 * Redis configuration for production scaling
 * Rate limiting and session storage scale better with Redis
 * Note: ioredis is an optional dependency - install it only if using Redis
 */

type Redis = any

// Redis connection (only create in production or when REDIS_URL is set)
let redis: Redis | null = null

// Dynamically import ioredis only if REDIS_URL is set and package is available
if (process.env.REDIS_URL) {
  try {
    // Dynamic import to avoid build errors if ioredis is not installed
    const RedisClient = require('ioredis')
    redis = new RedisClient.Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      lazyConnect: true,
    })

    redis.on('error', (error: Error) => {
      console.error('Redis connection error:', error)
    })

    redis.on('connect', () => {
      console.log('Connected to Redis')
    })
  } catch (error) {
    console.warn('ioredis package not found. Redis features will be disabled. Install ioredis to enable Redis support.')
    redis = null
  }
}

export { redis }

/**
 * Redis-based rate limiting store
 */
export class RedisRateLimitStore {
  private prefix = 'ratelimit:'

  async get(key: string): Promise<{ count: number; resetTime: number } | null> {
    if (!redis) return null

    try {
      const data = await redis.get(`${this.prefix}${key}`)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error('Redis get error:', error)
      return null
    }
  }

  async set(key: string, data: { count: number; resetTime: number }, ttl: number): Promise<void> {
    if (!redis) return

    try {
      await redis.setex(`${this.prefix}${key}`, ttl, JSON.stringify(data))
    } catch (error) {
      console.error('Redis set error:', error)
    }
  }

  async increment(key: string, windowMs: number): Promise<{ count: number; resetTime: number } | null> {
    if (!redis) return null

    try {
      const now = Date.now()
      const windowStart = Math.floor(now / windowMs) * windowMs
      const resetTime = windowStart + windowMs

      const result = await redis.eval(`
        local key = KEYS[1]
        local count = redis.call('get', key)
        local resetTime = ARGV[1]

        if not count then
          redis.call('setex', key, ARGV[2], '1')
          return {1, resetTime}
        else
          local newCount = redis.call('incr', key)
          return {newCount, resetTime}
        end
      `, 1, `${this.prefix}${key}`, resetTime.toString(), Math.ceil(windowMs / 1000).toString())

      if (Array.isArray(result)) {
        return {
          count: parseInt(result[0] as string),
          resetTime: parseInt(result[1] as string),
        }
      }

      return null
    } catch (error) {
      console.error('Redis increment error:', error)
      return null
    }
  }

  async cleanup(): Promise<void> {
    // Redis handles TTL automatically, no manual cleanup needed
  }
}

/**
 * Redis-based session store for horizontal scaling
 */
export class RedisSessionStore {
  private prefix = 'session:'

  async get(sessionId: string): Promise<any> {
    if (!redis) return null

    try {
      const data = await redis.get(`${this.prefix}${sessionId}`)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error('Redis session get error:', error)
      return null
    }
  }

  async set(sessionId: string, data: any, ttlSeconds: number): Promise<void> {
    if (!redis) return

    try {
      await redis.setex(`${this.prefix}${sessionId}`, ttlSeconds, JSON.stringify(data))
    } catch (error) {
      console.error('Redis session set error:', error)
    }
  }

  async destroy(sessionId: string): Promise<void> {
    if (!redis) return

    try {
      await redis.del(`${this.prefix}${sessionId}`)
    } catch (error) {
      console.error('Redis session destroy error:', error)
    }
  }
}

/**
 * Health check for Redis
 */
export async function checkRedisHealth(): Promise<boolean> {
  if (!redis) return false

  try {
    await redis.ping()
    return true
  } catch (error) {
    console.error('Redis health check failed:', error)
    return false
  }
}

/**
 * Graceful shutdown
 */
export async function closeRedisConnection(): Promise<void> {
  if (redis) {
    await redis.quit()
  }
}

