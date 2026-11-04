import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ClipPageView } from '@/components/reader/ClipPageView'
import { getMaskedMediaUrl } from '@/lib/media-url'
import { format } from 'date-fns'
import { jsonLd, generateNewsArticleSchema, generateBreadcrumbSchema } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface ClipPageProps {
  params: Promise<{ shareSlug: string }>
}

export async function generateMetadata({ params }: ClipPageProps): Promise<Metadata> {
  const { shareSlug } = await params

  const section = await prisma.croppedSection.findUnique({
    where: { shareSlug },
    select: {
      label: true,
      imageUrl: true,
      page: {
        select: {
          pageNumber: true,
          issue: {
            select: {
              title: true,
              date: true,
            },
          },
          magazineIssue: {
            select: {
              title: true,
              month: true,
              year: true,
            },
          },
        },
      },
    },
  })

  if (!section) {
    return {
      title: 'Clip not found | Samachara Yogi',
    }
  }

  const title = section.label || 'News Clip'
  const pubTitle = section.page.issue?.title || section.page.magazineIssue?.title || 'Samachara Yogi'
  const desc = `${title} • ${pubTitle} (Page ${section.page.pageNumber})`

  return {
    title: `${title} • ${pubTitle} | Samachara Yogi`,
    description: desc,
    alternates: { canonical: `/clip/${shareSlug}` },
    openGraph: {
      title: `${title} • ${pubTitle}`,
      description: desc,
      type: 'article',
      images: section.imageUrl ? [{ url: section.imageUrl }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} • ${pubTitle}`,
      description: desc,
      images: section.imageUrl ? [section.imageUrl] : [],
    },
  }
}

export default async function ClipPage({ params }: ClipPageProps) {
  const { shareSlug } = await params

  const section = await prisma.croppedSection.findUnique({
    where: { shareSlug },
    select: {
      id: true,
      x: true,
      y: true,
      width: true,
      height: true,
      label: true,
      shareSlug: true,
      imageUrl: true,
      createdAt: true,
      page: {
        select: {
          id: true,
          pageNumber: true,
          imageUrl: true,
          pdfUrl: true,
          issue: {
            select: {
              id: true,
              title: true,
              date: true,
              language: true,
            },
          },
          magazineIssue: {
            select: {
              id: true,
              title: true,
              month: true,
              year: true,
              language: true,
            },
          },
        },
      },
    },
  })

  if (!section || !section.page) {
    notFound()
  }

  const isMagazine = !!section.page.magazineIssue
  const publication = isMagazine ? section.page.magazineIssue : section.page.issue

  if (!publication) {
    notFound()
  }

  const publicationTitle = publication.title
  const dateLabel = isMagazine
    ? `${(publication as any).month}/${(publication as any).year}`
    : format(new Date((publication as any).date), 'dd MMM yyyy')

  // Direct link pointing back to the full reader on that page
  const sourcePageUrl = isMagazine
    ? `/magazine/${publication.id}?page=${section.page.pageNumber}`
    : `/epaper/${publication.id}?page=${section.page.pageNumber}`

  const rawImageUrl = section.page.imageUrl?.toLowerCase().endsWith('.pdf')
    ? section.imageUrl || section.page.imageUrl
    : section.page.imageUrl

  const maskedPageImageUrl = getMaskedMediaUrl(rawImageUrl) || ''
  const maskedClipImageUrl = section.imageUrl ? getMaskedMediaUrl(section.imageUrl) : null

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
  const finalShareUrl = `${baseUrl}/clip/${shareSlug}`

  const pub = publication as any
  const published = isMagazine ? new Date(pub.year, pub.month - 1, 1) : new Date(pub.date)
  const headline = section.label || publicationTitle
  const articleLd = generateNewsArticleSchema(
    headline,
    published,
    section.createdAt > published ? section.createdAt : published,
    finalShareUrl,
    new URL(maskedClipImageUrl || maskedPageImageUrl || '/', baseUrl).href,
    pub.language === 'TELUGU' ? 'te' : 'en',
    `${headline} • ${publicationTitle} (Page ${section.page.pageNumber})`
  )
  const breadcrumbLd = generateBreadcrumbSchema([
    { name: 'Home', url: baseUrl },
    { name: isMagazine ? 'Magazine' : 'E-paper', url: `${baseUrl}/${isMagazine ? 'magazine' : 'epaper'}` },
    { name: publicationTitle, url: `${baseUrl}${sourcePageUrl.split('?')[0]}` },
    { name: headline, url: finalShareUrl },
  ])

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleLd) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbLd) }} />
    <ClipPageView
      section={{
        id: section.id,
        x: section.x,
        y: section.y,
        width: section.width,
        height: section.height,
        label: section.label,
        shareSlug: section.shareSlug,
        imageUrl: maskedClipImageUrl,
      }}
      page={{
        id: section.page.id,
        pageNumber: section.page.pageNumber,
        imageUrl: maskedPageImageUrl,
      }}
      publicationTitle={publicationTitle}
      dateLabel={dateLabel}
      sourcePageUrl={sourcePageUrl}
      shareUrl={finalShareUrl}
    />
    </>
  )
}
