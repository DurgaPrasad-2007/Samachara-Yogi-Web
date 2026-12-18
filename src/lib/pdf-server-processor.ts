
import { IssueStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { processPdfPagesSequentially } from '@/lib/pdf-thumbnail'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'
import { logger } from '@/lib/logger'

const cancelledJobs = new Set<string>()

export function cancelPdfJob(type: 'newspaper' | 'magazine', issueId: string) {
  cancelledJobs.add(`${type}:${issueId}`)
}

export interface ProcessPdfJobInput {
  type: 'newspaper' | 'magazine'
  issueId: string
  pdfUrl: string
  targetStatus: IssueStatus
  userId: string
  processingAttemptId: string
  processingStartedAt: string
}

/**
 * Validate that the PDF URL points to our own R2/CDN origin or configured public URL.
 */
function isAllowedPdfUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
    const allowedHosts = new Set<string>(['media.samacharayogi.in', 'localhost', '127.0.0.1'])
    if (process.env.NEXT_PUBLIC_R2_URL) {
      allowedHosts.add(new URL(process.env.NEXT_PUBLIC_R2_URL).hostname)
    }
    if (process.env.NEXT_PUBLIC_APP_URL) {
      allowedHosts.add(new URL(process.env.NEXT_PUBLIC_APP_URL).hostname)
    }
    return allowedHosts.has(parsed.hostname) || parsed.hostname.endsWith('.r2.dev') || parsed.hostname.endsWith('.r2.cloudflarestorage.com')
  } catch {
    return false
  }
}

/**
 * Download PDF from R2, render every page on the server, upload page images + thumbnails,
 * persist Page rows in Prisma, and automatically transition the issue to targetStatus (e.g. PUBLISHED).
 */
export async function processPdfIssueAsync(
  job: ProcessPdfJobInput,
  onComplete?: () => void | Promise<void>
): Promise<void> {
  const { type, issueId, pdfUrl, targetStatus, userId, processingAttemptId, processingStartedAt } = job
  const jobKey = `${type}:${issueId}`
  const jobStartedAt = Date.now()
  cancelledJobs.delete(jobKey)

  try {
    if (!isAllowedPdfUrl(pdfUrl)) {
      throw new Error('Disallowed PDF URL host')
    }

    const downloadStartedAt = Date.now()
    const res = await fetch(pdfUrl, { signal: AbortSignal.timeout(60_000) })
    if (!res.ok) {
      throw new Error(`Failed to download PDF from storage (${res.status})`)
    }
    const pdfBuffer = Buffer.from(await res.arrayBuffer())
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[pdf-worker] ${type} ${issueId}: downloaded ${(pdfBuffer.length / 1024 / 1024).toFixed(1)}MB in ${Date.now() - downloadStartedAt}ms`)
    }

    const createdPages: Array<{
      pageNumber: number
      imageUrl: string
      thumbnailUrl: string
      pdfUrl: string
      fileMimeType: string
      fileName: string
      bucketKey: string
      thumbnailKey: string
      width: number
      height: number
    }> = []

    let completedPages = 0
    let progressWrites = Promise.resolve()
    await processPdfPagesSequentially(pdfBuffer, async (rendered) => {
      if (cancelledJobs.has(jobKey)) {
        throw new Error('CANCELLED_BY_USER')
      }
      const baseName = `${type}-${issueId}-page-${rendered.pageNumber}`
      const uploadStartedAt = Date.now()
      const [pageUpload, thumbUpload] = await Promise.all([
        uploadToSupabaseStorage(
          rendered.imageBuffer,
          `${baseName}.jpg`,
          'pages',
          'samachara-yogi-media',
          undefined,
          { contentType: 'image/jpeg' }
        ),
        uploadToSupabaseStorage(
          rendered.thumbBuffer,
          `${baseName}-thumb.jpg`,
          'thumbnails',
          'samachara-yogi-media',
          undefined,
          { contentType: 'image/jpeg' }
        ),
      ])
      const uploadDurationMs = Date.now() - uploadStartedAt

      createdPages.push({
        pageNumber: rendered.pageNumber,
        imageUrl: pageUpload.url,
        thumbnailUrl: thumbUpload.url,
        pdfUrl,
        fileMimeType: 'image/jpeg',
        fileName: `${baseName}.jpg`,
        bucketKey: pageUpload.key,
        thumbnailKey: thumbUpload.key,
        width: rendered.width,
        height: rendered.height,
      })

      // Serialize progress writes so concurrent pages can't move the count backwards.
      completedPages += 1
      const pagesProcessed = completedPages
      const progressMeta = {
        processingType: 'PDF',
        processingStatus: 'PROCESSING',
        processingStartedAt,
        processingAttemptId,
        pdfUrl,
        jobUserId: userId,
        pagesProcessed,
        totalPages: rendered.totalPages,
        targetStatus,
      }
      const progressWriteStartedAt = Date.now()
      progressWrites = progressWrites.then(async () => {
        if (type === 'newspaper') {
          await prisma.newspaperIssue.update({ where: { id: issueId }, data: { metadata: progressMeta } })
        } else {
          await prisma.magazineIssue.update({ where: { id: issueId }, data: { metadata: progressMeta } })
        }
      }).catch(() => {})
      await progressWrites
      const progressWriteDurationMs = Date.now() - progressWriteStartedAt
      if (process.env.NODE_ENV !== 'production') {
        console.info(
          `[pdf-worker] ${type} ${issueId}: ${pagesProcessed}/${rendered.totalPages} complete ` +
          `(page ${rendered.pageNumber}; render ${rendered.renderDurationMs}ms, ` +
          `encode ${rendered.encodeDurationMs}ms, uploads ${uploadDurationMs}ms, ` +
          `progress-db ${progressWriteDurationMs}ms)`
        )
      }
    })

    if (createdPages.length === 0) {
      throw new Error('PDF contained 0 pages')
    }
    createdPages.sort((a, b) => a.pageNumber - b.pageNumber)

    if (type === 'newspaper') {
      await withPrismaRetry(async () => {
        await prisma.page.deleteMany({ where: { issueId } })
        await prisma.newspaperIssue.update({
          where: { id: issueId },
          data: {
            status: targetStatus,
            publishedAt: targetStatus === IssueStatus.PUBLISHED ? new Date() : null,
            publishedBy: targetStatus === IssueStatus.PUBLISHED ? userId : null,
            metadata: {
              processingType: 'PDF',
              processingStatus: 'COMPLETED',
              pagesProcessed: createdPages.length,
              completedAt: new Date().toISOString(),
            },
            pages: {
              create: createdPages,
            },
          },
        })
      })
    } else {
      await withPrismaRetry(async () => {
        await prisma.page.deleteMany({ where: { magazineIssueId: issueId } })
        await prisma.magazineIssue.update({
          where: { id: issueId },
          data: {
            status: targetStatus,
            publishedAt: targetStatus === IssueStatus.PUBLISHED ? new Date() : null,
            publishedBy: targetStatus === IssueStatus.PUBLISHED ? userId : null,
            metadata: {
              processingType: 'PDF',
              processingStatus: 'COMPLETED',
              pagesProcessed: createdPages.length,
              completedAt: new Date().toISOString(),
            },
            pages: {
              create: createdPages,
            },
          },
        })
      })
    }

    try {
      await onComplete?.()
    } catch (error) {
      logger.warn(`PDF processing completed but cache revalidation failed for ${type} ${issueId}`, {
              message: error instanceof Error ? error.message : String(error),
            })
    }

    logger.info(`Async PDF processing completed for ${type} ${issueId}`, {
      pages: createdPages.length,
      targetStatus,
    })
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[pdf-worker] ${type} ${issueId}: completed ${createdPages.length} pages in ${Date.now() - jobStartedAt}ms`)
    }
  } catch (error: any) {
    const isCancelled = error?.message === 'CANCELLED_BY_USER' || cancelledJobs.has(jobKey)
    cancelledJobs.delete(jobKey)
    if (!isCancelled) {
      logger.error(`Async PDF processing failed for ${type} ${issueId}`, error)
      if (process.env.NODE_ENV !== 'production') {
        console.error(`[pdf-worker] ${type} ${issueId}: failed after ${Date.now() - jobStartedAt}ms`, error)
      }
    }
    const errorMeta = isCancelled
      ? {
          processingType: 'PDF',
          processingStatus: 'CANCELLED',
          cancelledAt: new Date().toISOString(),
        }
      : {
          processingType: 'PDF',
          processingStatus: 'FAILED',
          processingError: error?.message || 'PDF processing failed',
          failedAt: new Date().toISOString(),
        }
    try {
      if (type === 'newspaper') {
        await prisma.newspaperIssue.update({
          where: { id: issueId },
          data: { metadata: errorMeta },
        })
      } else {
        await prisma.magazineIssue.update({
          where: { id: issueId },
          data: { metadata: errorMeta },
        })
      }
    } catch {
      // Ignore secondary metadata update error
    }
  }
}
