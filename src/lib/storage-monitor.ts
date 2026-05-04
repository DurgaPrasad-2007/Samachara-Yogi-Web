/**
 * Storage Usage Monitor
 * Run periodically to check current usage against quota
 * npm run check-storage-usage
 */

import { prisma } from '@/lib/prisma'

const STORAGE_LIMIT_BYTES = 9.5 * 1024 * 1024 * 1024
const STORAGE_WARNING_THRESHOLD = 0.8 // Warn at 80%

export async function getStorageUsage() {
  try {
    const result = await prisma.uploadBatch.aggregate({
      _sum: { fileSize: true }
    })
    const currentUsage = Number(result._sum.fileSize ?? 0)
    const percentUsed = (currentUsage / STORAGE_LIMIT_BYTES) * 100
    const percentRemaining = 100 - percentUsed
    const bytesRemaining = STORAGE_LIMIT_BYTES - currentUsage

    return {
      currentUsageBytes: currentUsage,
      currentUsageGB: (currentUsage / (1024 * 1024 * 1024)).toFixed(2),
      quotaBytes: STORAGE_LIMIT_BYTES,
      quotaGB: (STORAGE_LIMIT_BYTES / (1024 * 1024 * 1024)).toFixed(2),
      percentUsed: percentUsed.toFixed(1),
      percentRemaining: percentRemaining.toFixed(1),
      bytesRemaining,
      gbRemaining: (bytesRemaining / (1024 * 1024 * 1024)).toFixed(2),
      status: percentUsed > 90 ? 'CRITICAL' : percentUsed > STORAGE_WARNING_THRESHOLD * 100 ? 'WARNING' : 'HEALTHY',
      warningThresholdPercent: STORAGE_WARNING_THRESHOLD * 100,
    }
  } catch (error) {
    throw new Error(`Failed to get storage usage: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export async function logStorageMetrics() {
  const metrics = await getStorageUsage()
  console.log(`
╔════════════════════════════════════════╗
║     📊 R2 Storage Usage Report         ║
╚════════════════════════════════════════╝

Status:          ${metrics.status}
Usage:           ${metrics.currentUsageGB} GB / ${metrics.quotaGB} GB
Percentage:      ${metrics.percentUsed}%
Remaining:       ${metrics.gbRemaining} GB (${metrics.percentRemaining}%)

⚠️  Warning Threshold: ${metrics.warningThresholdPercent}%
🚨 Critical Threshold: 90%

Cost Impact:
- Current monthly cost: $${(Number(metrics.currentUsageGB) * 0.015).toFixed(2)}
- Max monthly cost: $${(9.5 * 0.015).toFixed(2)}
`)

  if (metrics.status === 'CRITICAL') {
    console.error('🚨 CRITICAL: Storage quota is 90% full! Uploads will be blocked soon.')
  } else if (metrics.status === 'WARNING') {
    console.warn(`⚠️  WARNING: Storage quota is ${metrics.percentUsed}% full. Consider cleanup.`)
  }

  return metrics
}
