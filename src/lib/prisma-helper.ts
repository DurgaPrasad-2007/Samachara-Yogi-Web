/**
 * Helper functions to handle Prisma prepared statement errors
 * This is a workaround for Supabase pgbouncer connection pooling issues
 */

import { prisma } from './prisma'

/**
 * Retry Prisma operation on prepared statement errors
 * Handles both:
 * - 42P05: prepared statement already exists
 * - 26000: prepared statement does not exist
 */
export async function withPrismaRetry<T>(
  operation: () => Promise<T>,
  retries = 5
): Promise<T> {
  let lastError: any
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await operation()
    } catch (error: any) {
      lastError = error
      
      // Check if it's a prepared statement error
      const isPreparedStatementError = 
        error?.message?.includes('prepared statement') ||
        error?.code === '42P05' || // already exists
        error?.code === '26000' || // does not exist
        error?.meta?.code === '42P05' ||
        error?.meta?.code === '26000'
      
      if (isPreparedStatementError && attempt < retries) {
        // Wait with exponential backoff: 50ms, 100ms, 200ms, 400ms, 800ms
        const delay = Math.min(50 * Math.pow(2, attempt), 800)
        await new Promise(resolve => setTimeout(resolve, delay))
        
        // Force a new connection by disconnecting and reconnecting
        if (attempt > 2) {
          try {
            await prisma.$disconnect()
            await new Promise(resolve => setTimeout(resolve, 100))
          } catch {
            // Ignore disconnect errors
          }
        }
        
        continue // Retry
      }
      
      // Not a prepared statement error or out of retries
      throw error
    }
  }
  
  throw lastError
}

