import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { IssueStatus, Language } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import { cancelPdfJob } from '@/lib/pdf-server-processor'
import { kickLocalPdfWorker } from '@/lib/local-pdf-worker'

export const runtime = 'nodejs'
export const maxDuration = 60

const processPdfSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('newspaper'),
    issueId: z.string().min(1).optional(),
    pdfUrl: z.string().min(1),
    title: z.string().min(1),
    date: z.string().min(1),
    edition: z.string().nullable().optional(),
    language: z.nativeEnum(Language),
    targetStatus: z.nativeEnum(IssueStatus).default(IssueStatus.PUBLISHED),
  }),
  z.object({
    type: z.literal('magazine'),
    issueId: z.string().min(1).optional(),
    pdfUrl: z.string().min(1),
    title: z.string().min(1),
    month: z.coerce.number().int().min(1).max(12),
    year: z.coerce.number().int().min(2000).max(2100),
    issueNumber: z.string().nullable().optional(),
    volume: z.string().nullable().optional(),
    language: z.nativeEnum(Language),
    targetStatus: z.nativeEnum(IssueStatus).default(IssueStatus.PUBLISHED),
    featuredImage: z
      .object({
        url: z.string().min(1),
        key: z.string(),
        mimeType: z.string().optional(),
      })
      .nullable()
      .optional(),
  }),
])

/**
 * POST /api/admin/process-pdf
 * Creates the issue in DRAFT with processingStatus=PROCESSING, kicks off
 * server-side PDF rendering + R2 upload + auto-publish asynchronously, and
 * returns 202 Accepted immediately.
 */
export async function POST(request: NextRequest) {
  try {
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.upload,
      identifier: 'admin-process-pdf',
    })
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many upload requests. Please try again later.' },
        { status: 429 }
      )
    }

    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const parsed = processPdfSchema.safeParse(body)
    if (!parsed.success) {
      console.error('[process-pdf] Validation error:', parsed.error.flatten())
      return NextResponse.json(
        { error: 'Invalid request payload', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const data = parsed.data
    const processingMeta = {
      processingType: 'PDF',
      processingStatus: 'QUEUED',
      queuedAt: new Date().toISOString(),
      targetStatus: data.targetStatus,
    }

    let issueId: string

    if (data.issueId) {
      issueId = data.issueId
      if (data.type === 'newspaper') {
        await withPrismaRetry(() =>
          prisma.newspaperIssue.update({
            where: { id: issueId },
            data: { status: IssueStatus.DRAFT, metadata: processingMeta },
          })
        )
      } else {
        await withPrismaRetry(() =>
          prisma.magazineIssue.update({
            where: { id: issueId },
            data: {
              status: IssueStatus.DRAFT,
              ...(data.featuredImage
                ? {
                    featuredImage: data.featuredImage.url,
                    featuredImageKey: data.featuredImage.key,
                    featuredImageMimeType: data.featuredImage.mimeType || null,
                  }
                : {}),
              metadata: processingMeta,
            },
          })
        )
      }
    } else if (data.type === 'newspaper') {
      const existing = await prisma.newspaperIssue.findUnique({
        where: {
          date_language: {
            date: new Date(data.date),
            language: data.language,
          },
        },
      })
      if (existing) {
        return NextResponse.json(
          { error: 'An issue already exists for this date and language' },
          { status: 400 }
        )
      }

      const created = await withPrismaRetry(() =>
        prisma.newspaperIssue.create({
          data: {
            date: new Date(data.date),
            title: data.title,
            edition: data.edition || null,
            language: data.language,
            status: IssueStatus.DRAFT,
            metadata: processingMeta,
          },
          select: { id: true },
        })
      )
      issueId = created.id
    } else {
      const existing = await prisma.magazineIssue.findFirst({
        where: {
          year: data.year,
          month: data.month,
          language: data.language,
        },
      })
      if (existing) {
        return NextResponse.json(
          { error: 'A magazine issue already exists for this month, year, and language' },
          { status: 400 }
        )
      }

      const created = await withPrismaRetry(() =>
        prisma.magazineIssue.create({
          data: {
            month: data.month,
            year: data.year,
            title: data.title,
            issueNumber: data.issueNumber || null,
            volume: data.volume || null,
            language: data.language,
            status: IssueStatus.DRAFT,
            featuredImage: data.featuredImage?.url || null,
            featuredImageKey: data.featuredImage?.key || null,
            featuredImageMimeType: data.featuredImage?.mimeType || null,
            metadata: processingMeta,
          },
          select: { id: true },
        })
      )
      issueId = created.id
    }

    const resolvedPdfUrl = data.pdfUrl.startsWith('/')
      ? `${request.nextUrl.origin}${data.pdfUrl}`
      : data.pdfUrl

    // Persist the complete job payload before acknowledging the upload. A scheduled
    // server worker picks it up even after this request and the admin session end.
    const queuedMeta = {
      ...processingMeta,
      pdfUrl: resolvedPdfUrl,
      jobUserId: user.userId,
    }
    if (data.type === 'newspaper') {
      await withPrismaRetry(() =>
        prisma.newspaperIssue.update({ where: { id: issueId }, data: { metadata: queuedMeta } })
      )
    } else {
      await withPrismaRetry(() =>
        prisma.magazineIssue.update({ where: { id: issueId }, data: { metadata: queuedMeta } })
      )
    }

    // `next dev` does not execute Vercel Cron schedules. Start the same
    // server-side worker locally so development uploads don't remain queued.
    kickLocalPdfWorker(request.nextUrl.origin)

    return NextResponse.json(
      {
        success: true,
        processing: true,
        issueId,
        type: data.type,
        message: 'PDF uploaded. Server processing has been queued.'
      },
      { status: 202 }
    )
  } catch (error) {
    console.error('Error queuing PDF processing:', error)
    return NextResponse.json({ error: 'Failed to queue PDF processing' }, { status: 500 })
  }
}

/**
 * GET /api/admin/process-pdf?type=newspaper|magazine&id=<issueId>
 * Poll async processing status.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
  if (!hasAdminRole) {
    return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const id = searchParams.get('id')

  if (!type && !id) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const [newspapers, magazines] = await Promise.all([
      prisma.newspaperIssue.findMany({
        where: {
          OR: [
            { metadata: { path: ['processingStatus'], equals: 'QUEUED' } },
            { metadata: { path: ['processingStatus'], equals: 'PROCESSING' } },
            { updatedAt: { gte: since } },
          ],
        },
        select: { id: true, title: true, date: true, status: true, metadata: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
        take: 30,
      }),
      prisma.magazineIssue.findMany({
        where: {
          OR: [
            { metadata: { path: ['processingStatus'], equals: 'QUEUED' } },
            { metadata: { path: ['processingStatus'], equals: 'PROCESSING' } },
            { updatedAt: { gte: since } },
          ],
        },
        select: { id: true, title: true, month: true, year: true, status: true, metadata: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
        take: 30,
      }),
    ])

    const jobs = [
      ...newspapers.map(issue => ({ ...issue, type: 'newspaper' as const })),
      ...magazines.map(issue => ({ ...issue, type: 'magazine' as const })),
    ].flatMap(issue => {
      const metadata = issue.metadata && typeof issue.metadata === 'object' && !Array.isArray(issue.metadata)
        ? issue.metadata as Record<string, unknown>
        : {}
      const processingStatus = metadata.processingStatus
      if (
        metadata.processingType !== 'PDF' && typeof metadata.pdfUrl !== 'string'
      ) return []
      if (!['QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'].includes(String(processingStatus))) return []

      const pagesProcessed = typeof metadata.pagesProcessed === 'number' ? metadata.pagesProcessed : 0
      const totalPages = typeof metadata.totalPages === 'number' ? metadata.totalPages : 0
      const progress = processingStatus === 'COMPLETED'
        ? 100
        : processingStatus === 'PROCESSING' && totalPages > 0
          ? Math.min(95, Math.round((pagesProcessed / totalPages) * 95))
          : 0

      return [{
        id: issue.id,
        type: issue.type,
        title: issue.title,
        period: issue.type === 'newspaper'
          ? issue.date.toISOString().slice(0, 10)
          : `${issue.month}/${issue.year}`,
        issueStatus: issue.status,
        processingStatus,
        pagesProcessed,
        totalPages,
        progress,
        processingStartedAt: typeof metadata.processingStartedAt === 'string' ? metadata.processingStartedAt : null,
        message: typeof metadata.processingError === 'string'
          ? metadata.processingError
          : processingStatus === 'QUEUED'
            ? 'Waiting for server worker'
            : processingStatus === 'PROCESSING' && totalPages > 0
              ? `Processing page ${pagesProcessed} of ${totalPages}`
              : processingStatus === 'PROCESSING'
                ? 'Downloading PDF and preparing pages'
                : processingStatus === 'COMPLETED'
                  ? 'Processing complete'
                  : processingStatus === 'CANCELLED'
                    ? 'Processing cancelled'
                    : 'Processing failed',
        updatedAt: issue.updatedAt.toISOString(),
      }]
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

    const localWorkerNeedsJob = jobs.some(job => {
      if (job.processingStatus === 'QUEUED') return true
      if (job.processingStatus !== 'PROCESSING') return false
      return Date.now() - Date.parse(job.updatedAt) > 3 * 60 * 1000
    })
    if (localWorkerNeedsJob) kickLocalPdfWorker(request.nextUrl.origin)

    return NextResponse.json({ jobs }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (!id || (type !== 'newspaper' && type !== 'magazine')) {
    return NextResponse.json({ error: 'Invalid type or id' }, { status: 400 })
  }

  if (type === 'newspaper') {
    const issue = await prisma.newspaperIssue.findUnique({
      where: { id },
      select: { id: true, status: true, metadata: true, _count: { select: { pages: true } } },
    })
    if (!issue) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({
      id: issue.id,
      status: issue.status,
      metadata: issue.metadata,
      pagesCount: issue._count.pages,
    })
  } else {
    const issue = await prisma.magazineIssue.findUnique({
      where: { id },
      select: { id: true, status: true, metadata: true, _count: { select: { pages: true } } },
    })
    if (!issue) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({
      id: issue.id,
      status: issue.status,
      metadata: issue.metadata,
      pagesCount: issue._count.pages,
    })
  }
}

/**
 * DELETE /api/admin/process-pdf?type=newspaper|magazine&id=<issueId>
 * Cancel an in-progress server PDF processing job.
 */
export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
  if (!hasAdminRole) {
    return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const id = searchParams.get('id')
  if (!id || (type !== 'newspaper' && type !== 'magazine')) {
    return NextResponse.json({ error: 'Invalid type or id' }, { status: 400 })
  }

  cancelPdfJob(type, id)

  const cancelMeta = {
    processingStatus: 'CANCELLED',
    cancelledAt: new Date().toISOString(),
  }
  if (type === 'newspaper') {
    await prisma.newspaperIssue.update({ where: { id }, data: { metadata: cancelMeta } }).catch(() => {})
  } else {
    await prisma.magazineIssue.update({ where: { id }, data: { metadata: cancelMeta } }).catch(() => {})
  }

  return NextResponse.json({ success: true, cancelled: true })
}
