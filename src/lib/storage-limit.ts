import { prisma } from './prisma'

const STORAGE_LIMIT_BYTES = 9.5 * 1024 * 1024 * 1024

export async function checkStorageLimit(newFileSizeBytes: number = 0): Promise<boolean> {
  try {
    const result = await prisma.uploadBatch.aggregate({
      _sum: { fileSize: true }
    })
    const currentTotal = Number(result._sum.fileSize ?? 0)
    return (currentTotal + newFileSizeBytes) <= STORAGE_LIMIT_BYTES
  } catch (error) {
    console.error('Failed to check storage limit:', error)
    return true // fail-open: don't block uploads if DB check fails
  }
}

