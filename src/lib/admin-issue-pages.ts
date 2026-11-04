import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'

export type IssueKind = 'magazine' | 'newspaper'
const MAX_PAGES_PER_REQUEST = 50

// Our uploads are always served as /api/media/<r2 key> (see supabase-storage.ts)
const isOurUrl = (v: unknown) => typeof v === 'string' && v.startsWith('/api/media/') && !v.includes('..')
const isOurKey = (v: unknown) => typeof v === 'string' && v.length > 0 && !v.startsWith('/') && !v.includes('..') && !v.includes(String.fromCharCode(92))
const optUrl = (v: unknown) => v == null || isOurUrl(v)
const optInt = (v: unknown) => v == null || (Number.isInteger(v) && (v as number) > 0)

async function authorize(request: NextRequest, kind: IssueKind) {
  const rl = rateLimit(getClientIdentifier(request), { ...RateLimitPresets.upload, identifier: `admin-${kind}-pages` })
  if (!rl.allowed) return { error: NextResponse.json({ error: 'Too many upload requests. Please try again later.' }, { status: 429 }) }
  const user = await getCurrentUser()
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  if (!(user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN'))) {
    return { error: NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 }) }
  }
  return { user }
}

const fkOf = (kind: IssueKind) => (kind === 'magazine' ? 'magazineIssueId' : 'issueId')
const findIssue = (kind: IssueKind, id: string) =>
  kind === 'magazine'
    ? prisma.magazineIssue.findUnique({ where: { id }, select: { id: true, status: true, publishedAt: true } })
    : prisma.newspaperIssue.findUnique({ where: { id }, select: { id: true, status: true, publishedAt: true } })

// POST: upsert pages by (issue, pageNumber). Page has no DB unique key, so delete+create in a tx.
export async function savePages(request: NextRequest, kind: IssueKind, id: string) {
  try {
    const auth = await authorize(request, kind)
    if (auth.error) return auth.error
    const body = await request.json()
    const pages: any[] = Array.isArray(body.pages) ? body.pages : []
    if (pages.length === 0 || pages.length > MAX_PAGES_PER_REQUEST) {
      return NextResponse.json({ error: `Provide 1-${MAX_PAGES_PER_REQUEST} pages` }, { status: 400 })
    }
    for (const p of pages) {
      if (!Number.isInteger(p?.pageNumber) || p.pageNumber < 1 || !isOurUrl(p.imageUrl) || !optUrl(p.thumbnailUrl) ||
          !optUrl(p.pdfUrl) || !isOurKey(p.bucketKey) || !(p.thumbnailKey == null || isOurKey(p.thumbnailKey)) ||
          !optInt(p.width) || !optInt(p.height)) {
        return NextResponse.json({ error: `Invalid page data (page ${p?.pageNumber})` }, { status: 400 })
      }
    }
    const issue = await withPrismaRetry(() => findIssue(kind, id))
    if (!issue) return NextResponse.json({ error: 'Issue not found' }, { status: 404 })

    const fk = fkOf(kind)
    await prisma.$transaction([
      prisma.page.deleteMany({ where: { [fk]: id, pageNumber: { in: pages.map(p => p.pageNumber) } } }),
      prisma.page.createMany({
        data: pages.map(p => ({
          [fk]: id,
          pageNumber: p.pageNumber,
          imageUrl: p.imageUrl,
          thumbnailUrl: p.thumbnailUrl ?? null,
          pdfUrl: p.pdfUrl ?? null,
          width: p.width ?? null,
          height: p.height ?? null,
          fileMimeType: typeof p.fileMimeType === 'string' ? p.fileMimeType.slice(0, 100) : 'image/jpeg',
          fileName: typeof p.fileName === 'string' ? p.fileName.slice(0, 255) : '',
          bucketKey: p.bucketKey,
          thumbnailKey: p.thumbnailKey ?? null,
        })),
      }),
    ])
    return NextResponse.json({ success: true, saved: pages.length })
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to save pages' }, { status: 500 })
  }
}

// PUT: finalize -> chosen status + featured image (magazine only). Audit + revalidate.
export async function finalizeIssue(request: NextRequest, kind: IssueKind, id: string) {
  try {
    const auth = await authorize(request, kind)
    if (auth.error) return auth.error
    const { user } = auth
    const body = await request.json()
    const status = body.status
    if (!['DRAFT', 'PUBLISHED'].includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    const fi = body.featuredImage
    if (fi && (!isOurUrl(fi.url) || !isOurKey(fi.key))) return NextResponse.json({ error: 'Invalid featured image' }, { status: 400 })
    const issue = await withPrismaRetry(() => findIssue(kind, id))
    if (!issue) return NextResponse.json({ error: 'Issue not found' }, { status: 404 })
    const fk = fkOf(kind)
    const count = await prisma.page.count({ where: { [fk]: id } })
    if (count === 0) return NextResponse.json({ error: 'At least one page is required' }, { status: 400 })

    const data: any = {
      status,
      publishedAt: status === 'PUBLISHED' ? issue.publishedAt ?? new Date() : null,
      publishedBy: status === 'PUBLISHED' ? user!.userId : null,
    }
    if (kind === 'magazine' && fi) {
      data.featuredImage = fi.url
      data.featuredImageKey = fi.key
      data.featuredImageMimeType = typeof fi.mimeType === 'string' ? fi.mimeType : null
    }
    await withPrismaRetry(async () => {
      if (kind === 'magazine') await prisma.magazineIssue.update({ where: { id }, data })
      else await prisma.newspaperIssue.update({ where: { id }, data })
    })
    await withPrismaRetry(() =>
      prisma.auditLog.create({
        data: {
          userId: user!.userId,
          action: kind === 'magazine' ? 'MAGAZINE_UPLOADED' : 'NEWSPAPER_UPLOADED',
          resource: kind,
          resourceId: id,
          ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
        },
      })
    )
    revalidatePath('/', 'layout')
    const section = kind === 'magazine' ? 'magazine' : 'epaper'
    revalidatePath(`/${section}`, 'page')
    revalidatePath(`/${section}/${id}`, 'page')
    return NextResponse.json({ success: true, pages: count })
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to finalize issue' }, { status: 500 })
  }
}
