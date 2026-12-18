type WorkerResult = {
  processed: string | null
  type?: string
}

type WorkerResponse = {
  ok: boolean
  status: number
  json: () => Promise<WorkerResult>
}

type WorkerFetch = (
  input: string,
  init: { headers: { authorization: string }; cache: 'no-store' }
) => Promise<WorkerResponse>

export async function drainLocalPdfQueue(
  origin: string,
  cronSecret: string,
  workerFetch: WorkerFetch = fetch as WorkerFetch
): Promise<void> {
  const workerUrl = new URL('/api/cron/process-pdf', origin).toString()

  while (true) {
    const response = await workerFetch(workerUrl, {
      headers: { authorization: `Bearer ${cronSecret}` },
      cache: 'no-store',
    })

    if (!response.ok) {
      throw new Error(`Local PDF worker returned ${response.status}`)
    }

    const result = await response.json()
    if (!result.processed) {
      console.info('[local-pdf-worker] Queue is empty')
      return
    }
    console.info(`[local-pdf-worker] Processing ${result.type || 'PDF'} job ${result.processed}`)
  }
}

let localWorkerRunning = false

/**
 * `next dev` does not run Vercel Cron, so kick the same authenticated worker
 * locally after a job is persisted. Production continues to use scheduled Cron.
 */
export function kickLocalPdfWorker(origin: string): void {
  if (process.env.NODE_ENV !== 'development' || localWorkerRunning) return

  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) {
    console.error('[local-pdf-worker] CRON_SECRET is missing; queued PDFs will not run locally')
    return
  }

  localWorkerRunning = true
  console.info('[local-pdf-worker] Starting local PDF worker')
  void drainLocalPdfQueue(origin, cronSecret)
    .catch(error => console.error('[local-pdf-worker] Failed to drain PDF queue:', error))
    .finally(() => {
      localWorkerRunning = false
    })
}
