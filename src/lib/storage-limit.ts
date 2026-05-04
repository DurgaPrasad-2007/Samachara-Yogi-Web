import { prisma } from './prisma'
import { logger } from './logger'

/**
 * Storage quota targeting ONLY FREE TIER usage
 * R2 Free tier: 150GB/month free
 * Conservative limit: 100GB (leaves buffer for daily uploads)
 * Cost: $0.00/month (completely free)
 */
const STORAGE_LIMIT_BYTES = 100 * 1024 * 1024 * 1024

export async function checkStorageLimit(newFileSizeBytes: number = 0): Promise<boolean> {
  try {
    const result = await prisma.uploadBatch.aggregate({
      _sum: { fileSize: true }
    })
    const currentTotal = Number(result._sum.fileSize ?? 0)
    return (currentTotal + newFileSizeBytes) <= STORAGE_LIMIT_BYTES
  } catch (error) {
    logger.error('Storage limit check failed', { message: error instanceof Error ? error.message : String(error) })
    // CRITICAL: Fail-closed to prevent overage charges if DB is down
    // Rejecting uploads when we cannot verify the limit prevents accidental overages
    return false
  }
}

