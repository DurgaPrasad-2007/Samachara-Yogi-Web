import { notFound, redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'

/**
 * Short, human-friendly newspaper route:
 * - /e/today -> latest published newspaper
 * - /e/YYYY-MM-DD -> published newspaper for that date
 * - /e/<id> -> /epaper/<id>
 */
export default async function ShortEpaperRedirect({
  params,
}: {
  params: Promise<{ slug: string }> | { slug: string }
}) {
  const { slug } = await Promise.resolve(params)

  if (slug === 'today') {
    const latest = await withPrismaRetry(() =>
      prisma.newspaperIssue.findFirst({
        where: { status: 'PUBLISHED' },
        orderBy: { date: 'desc' },
        select: { id: true },
      })
    )
    if (!latest) notFound()
    redirect(`/epaper/${latest.id}`)
  }

  // Match YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(slug)) {
    const start = new Date(`${slug}T00:00:00.000Z`)
    const end = new Date(`${slug}T23:59:59.999Z`)
    const issue = await withPrismaRetry(() =>
      prisma.newspaperIssue.findFirst({
        where: {
          status: 'PUBLISHED',
          date: { gte: start, lte: end },
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      })
    )
    if (!issue) notFound()
    redirect(`/epaper/${issue.id}`)
  }

  // Fallback: treat slug as issue id
  const byId = await withPrismaRetry(() =>
    prisma.newspaperIssue.findUnique({
      where: { id: slug },
      select: { id: true, status: true },
    })
  )
  if (!byId || byId.status !== 'PUBLISHED') notFound()
  redirect(`/epaper/${byId.id}`)
}
