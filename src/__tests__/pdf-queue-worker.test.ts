import { IssueStatus } from '@prisma/client'
import { runPdfQueueWorker } from '@/lib/pdf-queue-worker'
import type { PdfQueueJob } from '@/lib/pdf-queue'

const job: PdfQueueJob = {
  type: 'magazine',
  issueId: 'issue-1',
  pdfUrl: 'https://media.example.test/pages/issue.pdf',
  userId: 'user-1',
  targetStatus: IssueStatus.PUBLISHED,
  processingAttemptId: 'attempt-1',
  processingStartedAt: new Date(0).toISOString(),
}

test('worker drains claimed jobs sequentially and exits when asked', async () => {
  const controller = new AbortController()
  const claimNextJob = jest.fn()
    .mockResolvedValueOnce(job)
    .mockResolvedValueOnce(null)
  const processJob = jest.fn().mockResolvedValue(undefined)

  await runPdfQueueWorker({
    claimNextJob,
    processJob,
    shouldStop: () => controller.signal.aborted,
    pollIntervalMs: 5000,
    sleep: async () => controller.abort(),
    onError: error => { throw error },
  })

  expect(claimNextJob).toHaveBeenCalledTimes(2)
  expect(processJob).toHaveBeenCalledTimes(1)
  expect(processJob).toHaveBeenCalledWith(job)
})

test('worker backs off and retries polling after a claim failure', async () => {
  const controller = new AbortController()
  const claimNextJob = jest.fn()
    .mockRejectedValueOnce(new Error('temporary database issue'))
    .mockResolvedValueOnce(null)
  const onError = jest.fn()
  const sleep = jest.fn()
    .mockResolvedValueOnce(undefined)
    .mockImplementationOnce(async () => controller.abort())

  await runPdfQueueWorker({
    claimNextJob,
    processJob: jest.fn(),
    shouldStop: () => controller.signal.aborted,
    pollIntervalMs: 5000,
    sleep,
    onError,
  })

  expect(claimNextJob).toHaveBeenCalledTimes(2)
  expect(onError).toHaveBeenCalledTimes(1)
  expect(sleep).toHaveBeenCalledTimes(2)
})
