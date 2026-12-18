import type { PdfQueueJob } from './pdf-queue'

export type PdfQueueWorkerOptions = {
  claimNextJob: () => Promise<PdfQueueJob | null>
  processJob: (job: PdfQueueJob) => Promise<unknown>
  shouldStop: () => boolean
  pollIntervalMs: number
  sleep?: (milliseconds: number) => Promise<void>
  onError?: (error: unknown) => void
}

const sleep = (milliseconds: number) => new Promise<void>(resolve => setTimeout(resolve, milliseconds))

export async function runPdfQueueWorker({
  claimNextJob,
  processJob,
  shouldStop,
  pollIntervalMs,
  sleep: wait = sleep,
  onError = error => console.error('[pdf-worker] Worker iteration failed:', error),
}: PdfQueueWorkerOptions): Promise<void> {
  while (!shouldStop()) {
    let job: PdfQueueJob | null

    try {
      job = await claimNextJob()
    } catch (error) {
      onError(error)
      await wait(pollIntervalMs)
      continue
    }

    if (!job) {
      await wait(pollIntervalMs)
      continue
    }

    try {
      console.info(`[pdf-worker] Claimed ${job.type} job ${job.issueId}`)
      await processJob(job)
    } catch (error) {
      onError(error)
      await wait(pollIntervalMs)
    }
  }
}
