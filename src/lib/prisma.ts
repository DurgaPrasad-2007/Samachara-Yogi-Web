import { PrismaClient } from '@/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Check if we're in build environment without DATABASE_URL
const isBuildTime = process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL

// Validate DATABASE_URL before creating client
if (!process.env.DATABASE_URL && process.env.NODE_ENV === 'development') {
  // Only show error in development
  const logger = require('./logger').logger
  logger.error('DATABASE_URL is not set in .env file')
}

// Enhanced Prisma client with connection pooling and error handling
// Note: For Supabase with pgbouncer, ensure DATABASE_URL includes ?pgbouncer=true
const databaseUrl = process.env.DATABASE_URL

// Ensure pgbouncer=true is in the connection string for Supabase
let finalDatabaseUrl = databaseUrl
if (databaseUrl && !databaseUrl.includes('pgbouncer=true') && databaseUrl.includes('supabase')) {
  const separator = databaseUrl.includes('?') ? '&' : '?'
  finalDatabaseUrl = `${databaseUrl}${separator}pgbouncer=true`
}

// Create a mock client for build time when DATABASE_URL is not available
const createPrismaClient = () => {
  if (isBuildTime || !finalDatabaseUrl) {
    // Return a proxy that throws meaningful errors for build-time access
    return new Proxy({} as PrismaClient, {
      get(target, prop) {
        if (prop === '$connect' || prop === '$disconnect') {
          return () => Promise.resolve()
        }
        if (prop === '$queryRaw' || prop === '$executeRaw') {
          return () => Promise.reject(new Error('Database not available during build'))
        }
        return new Proxy({}, {
          get() {
            return () => Promise.reject(new Error('Database not available during build'))
          }
        })
      }
    }) as PrismaClient
  }

  const adapter = new PrismaPg({ connectionString: finalDatabaseUrl })
  return new PrismaClient({ adapter, log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'] })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

// Graceful shutdown
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

// Add connection health check with better error messages
export async function checkDatabaseConnection(): Promise<boolean> {
  if (!process.env.DATABASE_URL) {
    return false
  }

  try {
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch (error: any) {
    if (process.env.NODE_ENV === 'development') {
      const logger = require('./logger').logger
      logger.error('Database connection failed', {
        code: error.code,
        message: error.message
      })
    }
    return false
  }
}
