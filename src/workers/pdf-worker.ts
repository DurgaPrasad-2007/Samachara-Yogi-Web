import { prisma } from '../lib/prisma'
import { claimNextPdfJob } from '../lib/pdf-queue'
import { runPdfQueueWorker } from '../lib/pdf-queue-worker'
import { processPdfIssueAsync } from '../lib/pdf-server-processor'

let stopRequested = false

function requestStop(signal: string) {
  console.info(`[pdf-worker] Received ${signal}; finishing the active job before shutdown`)
  stopRequested = true
}

async function revalidateIssue(type: 'newspaper' | 'magazine', issueId: string) {
  const appUrl = process.env.PDF_WORKER_APP_URL || process.env.NEXT_PUBLIC_APP_URL
  const secret = process.env.CRON_SECRET
  if (!appUrl || !secret) throw new Error('PDF_WORKER_APP_URL and CRON_SECRET are required')

  const response = await fetch(new URL('/api/internal/revalidate-pdf', appUrl), {
    method: 'POST',
    headers: {
      authorization: `Bearer ${secret}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ type, issueId }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Cache revalidation endpoint returned ${response.status}`)
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required to run the PDF worker')
  const pollIntervalMs = Number(process.env.PDF_WORKER_POLL_MS || 5000)
  if (!Number.isInteger(pollIntervalMs) || pollIntervalMs < 500) {
    throw new Error('PDF_WORKER_POLL_MS must be an integer of at least 500ms')
  }

  process.once('SIGINT', () => requestStop('SIGINT'))
  process.once('SIGTERM', () => requestStop('SIGTERM'))
  await prisma.$connect()
  console.info(`[pdf-worker] Started; polling every ${pollIntervalMs}ms`)

  try {
    await runPdfQueueWorker({
      claimNextJob: claimNextPdfJob,
      processJob: job => processPdfIssueAsync(job, () => revalidateIssue(job.type, job.issueId)),
      shouldStop: () => stopRequested,
      pollIntervalMs,
    })
  } finally {
    await prisma.$disconnect()
    console.info('[pdf-worker] Stopped')
  }
}

main().catch(error => {
  console.error('[pdf-worker] Fatal startup error:', error)
  process.exitCode = 1
})
