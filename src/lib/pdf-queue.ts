import { randomUUID } from 'node:crypto'
import { IssueStatus } from '@prisma/client'
import { prisma } from './prisma'

export type PdfQueueJob = {
  type: 'newspaper' | 'magazine'
  issueId: string
  pdfUrl: string
  userId: string
  targetStatus: IssueStatus
  processingAttemptId: string
  processingStartedAt: string
}

const STALE_JOB_MS = 3 * 60 * 1000

type IssueCandidate = {
  id: string
  metadata: unknown
  updatedAt: Date
  type: PdfQueueJob['type']
}

function asMetadata(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {}
}

/** Atomically claims one queued job, or reclaims one whose heartbeat expired. */
export async function claimNextPdfJob(now = new Date()): Promise<PdfQueueJob | null> {
  const staleBefore = new Date(now.getTime() - STALE_JOB_MS)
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

  const candidates: IssueCandidate[] = [
    ...newspapers.map(issue => ({ ...issue, type: 'newspaper' as const })),
    ...magazines.map(issue => ({ ...issue, type: 'magazine' as const })),
  ].sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime())

  for (const issue of candidates) {
    const metadata = asMetadata(issue.metadata)
    const status = metadata.processingStatus
    const queued = status === 'QUEUED'
    const stale = status === 'PROCESSING' && issue.updatedAt < staleBefore
    if (!queued && !stale) continue
    if (typeof metadata.pdfUrl !== 'string' || typeof metadata.jobUserId !== 'string') continue

    const processingAttemptId = randomUUID()
    const processingStartedAt = now.toISOString()
    const claimedMetadata = {
      ...metadata,
      processingStatus: 'PROCESSING',
      processingStartedAt,
      processingAttemptId,
    }
    const where = queued
      ? { id: issue.id, metadata: { path: ['processingStatus'], equals: 'QUEUED' } }
      : {
          id: issue.id,
          updatedAt: { lt: staleBefore },
          metadata: { path: ['processingStatus'], equals: 'PROCESSING' },
        }

    const claim = issue.type === 'newspaper'
      ? await prisma.newspaperIssue.updateMany({ where, data: { metadata: claimedMetadata } })
      : await prisma.magazineIssue.updateMany({ where, data: { metadata: claimedMetadata } })

    if (claim.count === 0) continue

    return {
      type: issue.type,
      issueId: issue.id,
      pdfUrl: metadata.pdfUrl,
      userId: metadata.jobUserId,
      targetStatus: (metadata.targetStatus as IssueStatus) || IssueStatus.PUBLISHED,
      processingAttemptId,
      processingStartedAt,
    }
  }

  return null
}
