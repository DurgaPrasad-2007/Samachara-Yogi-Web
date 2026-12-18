import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { claimNextPdfJob } from '@/lib/pdf-queue'
import { processPdfIssueAsync } from '@/lib/pdf-server-processor'

export const runtime = 'nodejs'
export const maxDuration = 60

/** Legacy/manual worker endpoint. Production processing now runs in the standalone worker. */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const job = await claimNextPdfJob()
    if (!job) return NextResponse.json({ success: true, processed: null })

    await processPdfIssueAsync(job, () => {
      revalidatePath('/')
      revalidatePath('/epaper')
      revalidatePath('/magazine')
      revalidatePath(job.type === 'newspaper' ? `/epaper/${job.issueId}` : `/magazine/${job.issueId}`)
    })

    return NextResponse.json({ success: true, processed: job.issueId, type: job.type })
  } catch (error) {
    console.error('[pdf-worker] Worker failed:', error)
    return NextResponse.json({ error: 'PDF worker failed' }, { status: 500 })
  }
}
