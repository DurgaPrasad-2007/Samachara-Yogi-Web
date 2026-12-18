import { IssueStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { claimNextPdfJob } from '@/lib/pdf-queue'

jest.mock('@/lib/prisma', () => ({
  prisma: {
    newspaperIssue: { findMany: jest.fn(), updateMany: jest.fn() },
    magazineIssue: { findMany: jest.fn(), updateMany: jest.fn() },
  },
}))

const mockedPrisma = prisma as unknown as {
  newspaperIssue: { findMany: jest.Mock; updateMany: jest.Mock }
  magazineIssue: { findMany: jest.Mock; updateMany: jest.Mock }
}

const now = new Date('2026-12-18T12:00:00.000Z')

beforeEach(() => {
  jest.clearAllMocks()
  mockedPrisma.newspaperIssue.findMany.mockResolvedValue([])
  mockedPrisma.magazineIssue.findMany.mockResolvedValue([])
})

test('claims a queued issue with an atomic status update', async () => {
  mockedPrisma.magazineIssue.findMany.mockResolvedValue([{
    id: 'issue-1',
    metadata: {
      processingStatus: 'QUEUED',
      pdfUrl: 'https://media.example.test/pages/issue.pdf',
      jobUserId: 'user-1',
      targetStatus: IssueStatus.PUBLISHED,
    },
    updatedAt: now,
  }])
  mockedPrisma.magazineIssue.updateMany.mockResolvedValue({ count: 1 })

  const job = await claimNextPdfJob(now)

  expect(job).toMatchObject({
    type: 'magazine',
    issueId: 'issue-1',
    pdfUrl: 'https://media.example.test/pages/issue.pdf',
    userId: 'user-1',
    targetStatus: IssueStatus.PUBLISHED,
    processingStartedAt: now.toISOString(),
  })
  expect(job?.processingAttemptId).toEqual(expect.any(String))
  expect(mockedPrisma.magazineIssue.updateMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { id: 'issue-1', metadata: { path: ['processingStatus'], equals: 'QUEUED' } },
    data: { metadata: expect.objectContaining({ processingStatus: 'PROCESSING' }) },
  }))
})

test('does not reclaim a processing job while its updatedAt heartbeat is fresh', async () => {
  mockedPrisma.magazineIssue.findMany.mockResolvedValue([{
    id: 'issue-active',
    metadata: {
      processingStatus: 'PROCESSING',
      pdfUrl: 'https://media.example.test/pages/issue.pdf',
      jobUserId: 'user-1',
    },
    updatedAt: new Date(now.getTime() - 60_000),
  }])

  await expect(claimNextPdfJob(now)).resolves.toBeNull()
  expect(mockedPrisma.magazineIssue.updateMany).not.toHaveBeenCalled()
})

test('reclaims a stale job only if its heartbeat is still expired', async () => {
  const staleUpdatedAt = new Date(now.getTime() - 4 * 60_000)
  mockedPrisma.magazineIssue.findMany.mockResolvedValue([{
    id: 'issue-stale',
    metadata: {
      processingStatus: 'PROCESSING',
      pdfUrl: 'https://media.example.test/pages/issue.pdf',
      jobUserId: 'user-1',
    },
    updatedAt: staleUpdatedAt,
  }])
  mockedPrisma.magazineIssue.updateMany.mockResolvedValue({ count: 1 })

  const job = await claimNextPdfJob(now)

  expect(job?.issueId).toBe('issue-stale')
  expect(mockedPrisma.magazineIssue.updateMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      id: 'issue-stale',
      updatedAt: { lt: new Date(now.getTime() - 3 * 60_000) },
      metadata: { path: ['processingStatus'], equals: 'PROCESSING' },
    },
  }))
})
