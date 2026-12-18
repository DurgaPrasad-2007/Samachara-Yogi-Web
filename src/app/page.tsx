import type { Metadata } from 'next'
import { format } from 'date-fns'
import { Language as PrismaLanguage } from '@prisma/client'
import { getTodaysNewspaper, getThisMonthsMagazine, getRecentNewspapers } from '@/lib/queries'
import { Language as LanguageType } from '@/types/language'
import { getLanguage } from '@/lib/get-language'
import { jsonLd } from '@/lib/seo'
import { logger } from '@/lib/logger'
import { getMaskedMediaUrl } from '@/lib/media-url'
import {
  HomeEditorialShowcase,
  type SerializableEpaperItem,
  type SerializableMagazineItem,
} from '@/components/HomeEditorialShowcase'

export const metadata: Metadata = {
  title: 'Samachara Yogi - Telugu E-paper & Magazine | Daily News Online',
  alternates: { canonical: '/' },
}

function toPrismaLanguage(lang: LanguageType): PrismaLanguage {
  return lang === LanguageType.TELUGU ? PrismaLanguage.TELUGU : PrismaLanguage.ENGLISH
}

// Force dynamic rendering to ensure fresh data from database
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function HomePage() {
  const lang = await getLanguage()
  const prismaLang = toPrismaLanguage(lang)

  let todaysEpaper: any = null
  let monthlyMagazine: any = null
  let recentIssues: any[] = []
  let todaysEpaperIsFallback = false

  try {
    const results = await Promise.allSettled([
      getTodaysNewspaper(prismaLang),
      getThisMonthsMagazine(prismaLang),
      getRecentNewspapers(5, prismaLang),
    ])

    if (results[0].status === 'fulfilled' && results[0].value) {
      todaysEpaper = results[0].value
    }

    if (results[1].status === 'fulfilled' && results[1].value) {
      monthlyMagazine = results[1].value
      if (monthlyMagazine.status === 'DRAFT') {
        logger.warn('Showing DRAFT magazine on homepage - should be PUBLISHED', {
          id: monthlyMagazine.id,
          title: monthlyMagazine.title,
        })
      }
    } else if (results[1].status === 'rejected') {
      logger.error('Failed to fetch monthly magazine', {
        error: results[1].reason,
        language: prismaLang,
      })
    }

    if (results[2].status === 'fulfilled' && Array.isArray(results[2].value)) {
      recentIssues = results[2].value || []
    }

    if (!todaysEpaper) {
      const anyLanguageIssue = await getTodaysNewspaper()
      if (anyLanguageIssue) {
        todaysEpaper = anyLanguageIssue
        todaysEpaperIsFallback = true
      }
    }

    if (recentIssues.length === 0) {
      const anyLanguageRecent = await getRecentNewspapers(5)
      if (anyLanguageRecent?.length) {
        recentIssues = anyLanguageRecent
      }
    }

    if (!todaysEpaper && recentIssues.length > 0) {
      todaysEpaper = recentIssues[0]
      todaysEpaperIsFallback = true
    }
  } catch {
    // Database connection error on homepage — continue with empty data
  }

  // Server-preformatted dates & masked media URLs to prevent SSR hydration mismatches
  const formattedTodayDate = format(new Date(), 'MMMM dd, yyyy')

  const serializedTodaysEpaper: SerializableEpaperItem | null = todaysEpaper
    ? (() => {
        const page = todaysEpaper.pages?.[0]
        const rawSrc =
          page?.thumbnailUrl ||
          (page?.imageUrl && !page.imageUrl.toLowerCase().endsWith('.pdf')
            ? page.imageUrl
            : null)
        return {
          id: todaysEpaper.id,
          title: todaysEpaper.title,
          formattedDate: format(new Date(todaysEpaper.date), 'MMMM dd, yyyy'),
          coverSrc: rawSrc ? getMaskedMediaUrl(rawSrc) : null,
          isFallback: todaysEpaperIsFallback,
        }
      })()
    : null

  const serializedMonthlyMagazine: SerializableMagazineItem | null = monthlyMagazine
    ? (() => {
        const page = monthlyMagazine.pages?.[0]
        const rawSrc =
          monthlyMagazine.featuredImage ||
          page?.thumbnailUrl ||
          (page?.imageUrl && !page.imageUrl.toLowerCase().endsWith('.pdf')
            ? page.imageUrl
            : null)
        return {
          id: monthlyMagazine.id,
          title: monthlyMagazine.title,
          formattedDate: format(
            new Date(monthlyMagazine.year, monthlyMagazine.month - 1),
            'MMMM yyyy'
          ),
          coverSrc: rawSrc ? getMaskedMediaUrl(rawSrc) : null,
        }
      })()
    : null

  const serializedRecentIssues: SerializableEpaperItem[] = (recentIssues || []).map((issue) => {
    const page = issue.pages?.[0]
    const rawSrc =
      page?.thumbnailUrl ||
      (page?.imageUrl && !page.imageUrl.toLowerCase().endsWith('.pdf') ? page.imageUrl : null)
    return {
      id: issue.id,
      title: issue.title,
      formattedDate: format(new Date(issue.date), 'MMM dd, yyyy'),
      coverSrc: rawSrc ? getMaskedMediaUrl(rawSrc) : null,
    }
  })

  // Generate Organization & WebSite structured data for SEO
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: 'Samachara Yogi',
    alternateName: 'సమాచార యోగి',
    url: baseUrl,
    logo: `${baseUrl}/Samachara Yogi Logo copy.png`,
    description:
      "Your trusted source for Telugu news and magazines. Read today's Telugu e-paper and monthly magazines online.",
    foundingDate: '2024',
    sameAs: [
      'https://www.facebook.com/share/1Xkm8g4gLq/',
      'https://x.com/DRPKRISHNAMACH1',
      'https://www.instagram.com/samacharayogi',
      'https://www.youtube.com/@samacharayogi',
      'https://www.linkedin.com/in/samachara-yogi',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      availableLanguage: ['Telugu', 'English'],
    },
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
    publishingPrinciples: `${baseUrl}/about`,
  }

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Samachara Yogi',
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
    inLanguage: ['te', 'en'],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(websiteSchema) }}
      />

      <HomeEditorialShowcase
        initialLang={lang}
        formattedTodayDate={formattedTodayDate}
        todaysEpaper={serializedTodaysEpaper}
        monthlyMagazine={serializedMonthlyMagazine}
        recentIssues={serializedRecentIssues}
      />
    </>
  )
}
