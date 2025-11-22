import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Validate DATABASE_URL before creating client
if (!process.env.DATABASE_URL && process.env.NODE_ENV === 'development') {
  // Only show error in development
  const logger = require('./logger').logger
  logger.error('DATABASE_URL is not set in .env file')
}

// Enhanced Prisma client with connection pooling and error handling
// Note: For Supabase with pgbouncer, ensure DATABASE_URL includes ?pgbouncer=true
// This tells Prisma to disable prepared statements which are incompatible with pgbouncer
const databaseUrl = process.env.DATABASE_URL

// Ensure pgbouncer=true is in the connection string for Supabase
let finalDatabaseUrl = databaseUrl
if (databaseUrl && !databaseUrl.includes('pgbouncer=true') && databaseUrl.includes('supabase')) {
  // Add pgbouncer=true if using Supabase and it's not already there
  const separator = databaseUrl.includes('?') ? '&' : '?'
  finalDatabaseUrl = `${databaseUrl}${separator}pgbouncer=true`
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    datasources: {
      db: {
        url: finalDatabaseUrl,
      },
    },
  })

// Don't connect immediately - let Prisma connect on first query
// This prevents errors on app startup if DATABASE_URL is missing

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
    // Error details only logged in development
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

