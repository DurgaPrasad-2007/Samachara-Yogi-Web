/**
 * Performance monitoring and optimization utilities
 */

import { NextWebVitalsMetric } from 'next/app'

/**
 * Web Vitals tracking for performance monitoring
 */
export function reportWebVitals(metric: NextWebVitalsMetric) {
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log('Web Vitals:', metric)
  }

  // Send to analytics service in production
  if (process.env.NODE_ENV === 'production') {
    // Example: Send to Vercel Analytics, Google Analytics, or custom service
    if (typeof window !== 'undefined' && 'gtag' in window) {
      // @ts-ignore
      window.gtag('event', metric.name, {
        event_category: 'Web Vitals',
        event_label: metric.id,
        value: Math.round(metric.value),
        non_interaction: true,
      })
    }
  }
}

/**
 * Performance monitoring for API routes
 */
export function withPerformanceMonitoring<T extends any[]>(
  fn: (...args: T) => Promise<any>,
  operationName: string
) {
  return async (...args: T) => {
    const start = Date.now()
    try {
      const result = await fn(...args)
      const duration = Date.now() - start

      // Log slow operations
      if (duration > 1000) { // More than 1 second
        console.warn(`Slow operation: ${operationName} took ${duration}ms`)
      }

      return result
    } catch (error) {
      const duration = Date.now() - start
      console.error(`Operation failed: ${operationName} took ${duration}ms`, error)
      throw error
    }
  }
}

/**
 * Database query performance monitoring
 */
export function logQueryPerformance(query: string, duration: number, params?: any[]) {
  if (duration > 500) { // Slow query threshold
    console.warn('Slow database query:', {
      query: query.substring(0, 100) + (query.length > 100 ? '...' : ''),
      duration: `${duration}ms`,
      params: params?.slice(0, 5), // Limit param logging
    })
  }
}

/**
 * Image optimization utilities
 */
export function getOptimizedImageProps(src: string, width: number, height: number) {
  return {
    src,
    width,
    height,
    placeholder: 'blur' as const,
    blurDataURL: `data:image/svg+xml;base64,${Buffer.from(
      `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f3f4f6"/></svg>`
    ).toString('base64')}`,
  }
}

/**
 * Cache control headers for different resource types
 */
export const cacheHeaders = {
  static: {
    'Cache-Control': 'public, max-age=31536000, immutable',
  },
  dynamic: {
    'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400',
  },
  api: {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
  },
  images: {
    'Cache-Control': 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800',
  },
}

/**
 * Memory usage monitoring (development only)
 */
export function logMemoryUsage() {
  if (process.env.NODE_ENV === 'development' && typeof process !== 'undefined') {
    const usage = process.memoryUsage()
    console.log('Memory Usage:', {
      rss: `${Math.round(usage.rss / 1024 / 1024)}MB`,
      heapUsed: `${Math.round(usage.heapUsed / 1024 / 1024)}MB`,
      heapTotal: `${Math.round(usage.heapTotal / 1024 / 1024)}MB`,
      external: `${Math.round(usage.external / 1024 / 1024)}MB`,
    })
  }
}