import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { IssueStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { processPdfIssueAsync } from '@/lib/pdf-server-processor'

export const runtime = 'nodejs'
export const maxDuration = 60

const STALE_JOB_MS = 3 * 60 * 1000

type QueuedPdfJob = {
  type: 'newspaper' | 'magazine'
  issueId: string
  pdfUrl: string
  userId: string
  targetStatus: IssueStatus
  processingAttemptId: string
  processingStartedAt: string
}

function asMetadata(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

/**
 * Vercel Cron polls this endpoint. The issue metadata is the durable queue,
 * so processing is independent of the admin browser and its session.
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.info('[pdf-worker] Checking the persistent PDF queue')
    const [newspapers, magazines] = await Promise.all([
      prisma.newspaperIssue.findMany({
        where: {
          OR: [
            { metadata: { path: ['processingStatus'], equals: 'QUEUED' } },
            { metadata: { path: ['processingStatus'], equals: 'PROCESSING' } },
          ],
        },
        select: { id: true, metadata: true, updatedAt: true },
        orderBy: { updatedAt: 'asc' },
        take: 50,
      }),
      prisma.magazineIssue.findMany({
        where: {
          OR: [
            { metadata: { path: ['processingStatus'], equals: 'QUEUED' } },
            { metadata: { path: ['processingStatus'], equals: 'PROCESSING' } },
          ],
        },
        select: { id: true, metadata: true, updatedAt: true },
        orderBy: { updatedAt: 'asc' },
        take: 50,
      }),
    ])

    const now = Date.now()
    const candidates = [
      ...newspapers.map(issue => ({ ...issue, type: 'newspaper' as const })),
      ...magazines.map(issue => ({ ...issue, type: 'magazine' as const })),
    ].flatMap(issue => {
      const metadata = asMetadata(issue.metadata)
      const status = metadata.processingStatus
      const queued = status === 'QUEUED'
      const startedAt = typeof metadata.processingStartedAt === 'string'
        ? Date.parse(metadata.processingStartedAt)
        : NaN
      const stale = status === 'PROCESSING' && Number.isFinite(startedAt) && now - startedAt > STALE_JOB_MS
      if (!queued && !stale) return []
      if (typeof metadata.pdfUrl !== 'string' || typeof metadata.jobUserId !== 'string') return []

      return [{ issue, metadata, stale }]
    }).sort((a, b) => a.issue.updatedAt.getTime() - b.issue.updatedAt.getTime())

    for (const candidate of candidates) {
      const { issue, metadata, stale } = candidate
      const processingAttemptId = randomUUID()
      const processingStartedAt = new Date().toISOString()
      const claimedMetadata = {
        ...metadata,
        processingStatus: 'PROCESSING',
        processingStartedAt,
        processingAttemptId,
      }

      const claim = issue.type === 'newspaper'
        ? await prisma.newspaperIssue.updateMany({
            where: stale
              ? {
                  id: issue.id,
                  metadata: { path: ['processingAttemptId'], equals: metadata.processingAttemptId as string },
                }
              : { id: issue.id, metadata: { path: ['processingStatus'], equals: 'QUEUED' } },
            data: { metadata: claimedMetadata },
          })
        : await prisma.magazineIssue.updateMany({
            where: stale
              ? {
                  id: issue.id,
                  metadata: { path: ['processingAttemptId'], equals: metadata.processingAttemptId as string },
                }
              : { id: issue.id, metadata: { path: ['processingStatus'], equals: 'QUEUED' } },
            data: { metadata: claimedMetadata },
          })

      if (claim.count === 0) continue

      console.info(`[pdf-worker] Claimed ${issue.type} job ${issue.id}`)
      const job: QueuedPdfJob = {
        type: issue.type,
        issueId: issue.id,
        pdfUrl: metadata.pdfUrl as string,
        userId: metadata.jobUserId as string,
        targetStatus: (metadata.targetStatus as IssueStatus) || IssueStatus.PUBLISHED,
        processingAttemptId,
        processingStartedAt,
      }
      await processPdfIssueAsync(job)
      console.info(`[pdf-worker] Processing returned for ${issue.type} job ${issue.id}`)
      return NextResponse.json({ success: true, processed: issue.id, type: issue.type })
    }

    console.info('[pdf-worker] No queued PDF jobs found')
    return NextResponse.json({ success: true, processed: null })
  } catch (error) {
    console.error('[cron/process-pdf] Worker failed:', error)
    return NextResponse.json({ error: 'PDF worker failed' }, { status: 500 })
  }
}
