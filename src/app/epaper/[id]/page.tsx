import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import type { Metadata } from 'next'
import { format } from 'date-fns'
import { GlobalViewer } from '@/components/GlobalViewer'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { getMaskedMediaUrl } from '@/lib/media-url'
import { jsonLd, generateBreadcrumbSchema } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getNewspaper(id: string) {
    return await withPrismaRetry(() =>
        prisma.newspaperIssue.findUnique({
            where: { id },
            include: {
                pages: {
                    orderBy: { pageNumber: 'asc' },
                    select: {
                        id: true,
                        pageNumber: true,
                        imageUrl: true,
                        pdfUrl: true,
                        thumbnailUrl: true,
                        width: true,
                        height: true,
                    },
                },
            },
        })
    )
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ id: string }> | { id: string }
}): Promise<Metadata> {
    const resolvedParams = await Promise.resolve(params)
    const newspaper = await getNewspaper(resolvedParams.id)
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

    if (!newspaper || newspaper.status !== 'PUBLISHED') {
        return {
            title: 'E-paper Not Found | Samachara Yogi',
            robots: { index: false, follow: false },
        }
    }

    const firstPage = newspaper.pages[0]
    const imageUrl = firstPage?.thumbnailUrl || firstPage?.imageUrl
    const dateLabel = format(new Date(newspaper.date), 'MMMM dd, yyyy')
    const title = `${newspaper.title} • ${dateLabel} | Samachara Yogi`
    const description = `Read ${newspaper.title} published on ${dateLabel}. View, share, and download the latest e-paper pages online.`
    const canonical = `${baseUrl}/epaper/${newspaper.id}`

    return {
        title,
        description,
        metadataBase: new URL(baseUrl),
        alternates: { canonical },
        keywords: [
            'Samachara Yogi',
            'Telugu e-paper',
            'Daily newspaper',
            'E-paper',
            newspaper.title,
        ],
        openGraph: {
            title,
            description,
            type: 'article',
            url: canonical,
            images: imageUrl
                ? [
                      {
                          url: imageUrl,
                          width: 1200,
                          height: 630,
                          alt: `${newspaper.title} cover`,
                      },
                  ]
                : [],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: imageUrl ? [imageUrl] : [],
        },
        robots: { index: true, follow: true },
    }
}

export default async function EpaperViewerPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
    const resolvedParams = await Promise.resolve(params)
    const newspaper = await getNewspaper(resolvedParams.id)

    if (!newspaper || newspaper.status !== 'PUBLISHED') {
        notFound()
    }

    const archiveIssues = await withPrismaRetry(() =>
        prisma.newspaperIssue.findMany({
            where: { status: 'PUBLISHED', language: newspaper.language },
            orderBy: { date: 'desc' },
            select: { id: true, date: true },
        })
    )

    // Transform to match component interface
    // Use thumbnailUrl for display if imageUrl is a PDF
    const pages = newspaper.pages.map((p) => {
        const rawImageUrl = p.imageUrl?.toLowerCase().endsWith('.pdf') ? (p.thumbnailUrl || p.imageUrl) : p.imageUrl
        return {
            id: p.id,
            pageNumber: p.pageNumber,
            imageUrl: getMaskedMediaUrl(rawImageUrl) || '',
            pdfUrl: getMaskedMediaUrl(p.pdfUrl),
            thumbnailUrl: getMaskedMediaUrl(p.thumbnailUrl),
            width: p.width,
            height: p.height,
        }
    })

    const dateLabel = format(new Date(newspaper.date), 'dd MMM yyyy')

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
    const issueLd = {
        '@context': 'https://schema.org',
        '@type': 'PublicationIssue',
        name: newspaper.title,
        datePublished: new Date(newspaper.date).toISOString(),
        url: `${siteUrl}/epaper/${newspaper.id}`,
        inLanguage: newspaper.language === 'TELUGU' ? 'te' : 'en',
        numberOfPages: newspaper.pages.length,
        isPartOf: { '@type': 'Periodical', name: 'Samachara Yogi', publisher: { '@type': 'Organization', name: 'Samachara Yogi', url: siteUrl } },
    }

    const breadcrumbLd = generateBreadcrumbSchema([
        { name: 'Home', url: siteUrl },
        { name: 'E-paper', url: `${siteUrl}/epaper` },
        { name: newspaper.title, url: `${siteUrl}/epaper/${newspaper.id}` },
    ])

    return (
        <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(issueLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbLd) }} />
        <h1 className="sr-only">{newspaper.title} - {dateLabel}</h1>
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
                    <div className="w-8 h-8 border-3 border-red-600 border-t-transparent rounded-full animate-spin" />
                </div>
            }
        >
            <GlobalViewer
                issue={{
                    id: newspaper.id,
                    title: newspaper.title,
                    dateLabel,
                    archiveValue: newspaper.date.toISOString().slice(0, 10),
                }}
                pages={pages}
                type="epaper"
                archiveIssues={archiveIssues.map((archiveIssue) => ({
                    id: archiveIssue.id,
                    value: archiveIssue.date.toISOString().slice(0, 10),
                }))}
                sections={[]}
            />
        </Suspense>
        </>
    )
}
