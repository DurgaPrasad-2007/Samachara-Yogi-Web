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

async function getMagazine(id: string) {
    return await withPrismaRetry(() =>
        prisma.magazineIssue.findUnique({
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
    const magazine = await getMagazine(resolvedParams.id)
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

    if (!magazine || magazine.status !== 'PUBLISHED') {
        return {
            title: 'Magazine Not Found | Samachara Yogi',
            robots: { index: false, follow: false },
        }
    }

    const firstPage = magazine.pages[0]
    const imageUrl = firstPage?.thumbnailUrl || firstPage?.imageUrl
    const dateLabel = format(new Date(magazine.year, magazine.month - 1), 'MMMM yyyy')
    const title = `${magazine.title} • ${dateLabel} | Samachara Yogi`
    const description = `Read ${magazine.title} (${dateLabel} edition). View, share, and download the latest magazine pages online.`
    const canonical = `${baseUrl}/magazine/${magazine.id}`

    return {
        title,
        description,
        metadataBase: new URL(baseUrl),
        alternates: { canonical },
        keywords: [
            'Samachara Yogi',
            'Telugu magazine',
            'Monthly magazine',
            'Magazine',
            magazine.title,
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
                          alt: `${magazine.title} cover`,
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

export default async function MagazineViewerPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
    const resolvedParams = await Promise.resolve(params)
    const magazine = await getMagazine(resolvedParams.id)

    if (!magazine || magazine.status !== 'PUBLISHED') {
        notFound()
    }

    const archiveIssues = await withPrismaRetry(() =>
        prisma.magazineIssue.findMany({
            where: { status: 'PUBLISHED', language: magazine.language },
            orderBy: [{ year: 'desc' }, { month: 'desc' }],
            select: { id: true, year: true, month: true },
        })
    )

    // Transform to match component interface
    // Use thumbnailUrl for display if imageUrl is a PDF
    const pages = magazine.pages.map((p) => {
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

    const dateLabel = format(new Date(magazine.year, magazine.month - 1), 'MMMM yyyy')

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
    const issueLd = {
        '@context': 'https://schema.org',
        '@type': 'PublicationIssue',
        name: magazine.title,
        datePublished: new Date(magazine.year, magazine.month - 1, 1).toISOString(),
        url: `${siteUrl}/magazine/${magazine.id}`,
        inLanguage: magazine.language === 'TELUGU' ? 'te' : 'en',
        numberOfPages: magazine.pages.length,
        isPartOf: { '@type': 'Periodical', name: 'Samachara Yogi', publisher: { '@type': 'Organization', name: 'Samachara Yogi', url: siteUrl } },
    }

    const breadcrumbLd = generateBreadcrumbSchema([
        { name: 'Home', url: siteUrl },
        { name: 'Magazine', url: `${siteUrl}/magazine` },
        { name: magazine.title, url: `${siteUrl}/magazine/${magazine.id}` },
    ])

    return (
        <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(issueLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbLd) }} />
        <h1 className="sr-only">{magazine.title} - {dateLabel}</h1>
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
                    <div className="w-8 h-8 border-3 border-red-600 border-t-transparent rounded-full animate-spin" />
                </div>
            }
        >
            <GlobalViewer
                issue={{
                    id: magazine.id,
                    title: magazine.title,
                    dateLabel,
                    archiveValue: `${magazine.year}-${String(magazine.month).padStart(2, '0')}`,
                }}
                pages={pages}
                type="magazine"
                archiveIssues={archiveIssues.map((archiveIssue) => ({
                    id: archiveIssue.id,
                    value: `${archiveIssue.year}-${String(archiveIssue.month).padStart(2, '0')}`,
                }))}
                sections={[]}
            />
        </Suspense>
        </>
    )
}
