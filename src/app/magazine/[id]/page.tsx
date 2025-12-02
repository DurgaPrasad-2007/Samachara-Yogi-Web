import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { MagazineViewer } from '@/components/MagazineViewer'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { Metadata } from 'next'
import { getImageWithFallback } from '@/lib/image-utils'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { SocialShare } from '@/components/SocialShare'
import { TextAd } from '@/components/TextAd'

async function getMagazine(id: string) {
  return await withPrismaRetry(() =>
    prisma.magazineIssue.findUnique({
      where: { id },
      include: {
        pages: {
          orderBy: { pageNumber: 'asc' },
        },
      },
    })
  )
}

// Force dynamic rendering for fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

/**
 * Generate dynamic metadata for SEO
 */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> | { id: string } }): Promise<Metadata> {
  const resolvedParams = await Promise.resolve(params)
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
  
  try {
    const magazine = await getMagazine(resolvedParams.id)
    
    if (!magazine || magazine.status !== 'PUBLISHED') {
      return {
        title: 'Magazine Not Found | Samachara Yogi',
        description: 'The requested magazine issue could not be found.',
      }
    }

    const formattedDate = new Date(magazine.year, magazine.month - 1).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
    })

    const title = `${magazine.title} - ${formattedDate} | Samachara Yogi`
    const description = `Read ${magazine.title} magazine from ${formattedDate}. ${magazine.language === 'TELUGU' ? 'Telugu' : 'English'} magazine online.`
    const imageUrl = magazine.featuredImage || (magazine.pages?.[0] ? getImageWithFallback(magazine.pages[0].imageUrl, magazine.pages[0].thumbnailUrl) : `${baseUrl}/Samachara Yogi Logo copy.png`)
    const url = `${baseUrl}/magazine/${magazine.id}`

    return {
      title,
      description,
      keywords: `Telugu magazine, ${magazine.title}, ${formattedDate}, Samachara Yogi, online magazine, monthly magazine`,
      authors: [{ name: 'Samachara Yogi' }],
      publisher: 'Samachara Yogi',
      robots: 'index, follow',
      alternates: {
        canonical: url,
        languages: {
          'te-IN': magazine.language === 'TELUGU' ? url : undefined,
          'en-US': magazine.language === 'ENGLISH' ? url : undefined,
        },
      },
      openGraph: {
        title,
        description,
        url,
        siteName: 'Samachara Yogi',
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: magazine.title,
          },
        ],
        locale: magazine.language === 'TELUGU' ? 'te_IN' : 'en_US',
        type: 'article',
        publishedTime: new Date(magazine.year, magazine.month - 1).toISOString(),
        modifiedTime: magazine.updatedAt?.toISOString() || new Date(magazine.year, magazine.month - 1).toISOString(),
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [imageUrl],
        site: '@SamacharaYogi',
        creator: '@SamacharaYogi',
      },
      other: {
        'article:published_time': new Date(magazine.year, magazine.month - 1).toISOString(),
        'article:modified_time': magazine.updatedAt?.toISOString() || new Date(magazine.year, magazine.month - 1).toISOString(),
        'article:section': 'Magazine',
        'article:tag': magazine.language === 'TELUGU' ? 'Telugu Magazine' : 'English Magazine',
      },
    }
  } catch (error) {
    console.error('Error generating metadata for magazine:', error)
    return {
      title: 'Magazine | Samachara Yogi',
      description: 'Read Telugu magazines online',
    }
  }
}

export default async function MagazinePage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const resolvedParams = await Promise.resolve(params)
  let magazine = null
  
  try {
    magazine = await getMagazine(resolvedParams.id)
  } catch (error: any) {
    // Log error and show not found
    console.error('Failed to fetch magazine issue:', error)
    notFound()
  }
  
  const lang = await getLanguage()

  if (!magazine || magazine.status !== 'PUBLISHED') {
    notFound()
  }

  const translations = {
    TELUGU: {
      issue: 'సంచిక',
    },
    ENGLISH: {
      issue: 'Issue',
    },
  }

  const t = translations[lang]

  // Generate Article structured data for SEO
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
  const imageUrl = magazine.featuredImage || (magazine.pages?.[0] ? getImageWithFallback(magazine.pages[0].imageUrl, magazine.pages[0].thumbnailUrl) : `${baseUrl}/Samachara Yogi Logo copy.png`)
  
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: magazine.title,
    datePublished: new Date(magazine.year, magazine.month - 1).toISOString(),
    dateModified: magazine.updatedAt?.toISOString() || new Date(magazine.year, magazine.month - 1).toISOString(),
    author: {
      '@type': 'Organization',
      name: 'Samachara Yogi',
      url: baseUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Samachara Yogi',
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/Samachara Yogi Logo copy.png`,
      },
    },
    image: {
      '@type': 'ImageObject',
      url: imageUrl,
      width: 1200,
      height: 630,
    },
    inLanguage: magazine.language === 'TELUGU' ? 'te' : 'en',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${baseUrl}/magazine/${magazine.id}`,
    },
    description: `${magazine.title} - Telugu magazine`,
    articleSection: 'Magazine',
  }

  return (
    <>
      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      
      <div className="max-w-7xl mx-auto">
        <Breadcrumbs
          items={[
            { label: lang === LanguageType.TELUGU ? 'మాగజైన్' : 'Magazine', href: '/magazine' },
            { label: magazine.title, href: `/magazine/${magazine.id}` },
          ]}
        />
        
        {/* Header Section */}
        <div className="card-warm p-5 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="badge badge-orange">
                  {lang === LanguageType.TELUGU ? 'మాగజైన్' : 'Magazine'}
                </span>
                {magazine.issueNumber && (
                  <span className="badge" style={{ background: 'var(--warm-100)', color: 'var(--warm-600)' }}>
                    {t.issue} {magazine.issueNumber}
                  </span>
                )}
              </div>
              <h1 className={`text-2xl sm:text-3xl font-bold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                {magazine.title}
              </h1>
              <p className="font-sans" style={{ color: 'var(--warm-500)' }}>
                {new Date(magazine.year, magazine.month - 1).toLocaleDateString(lang === LanguageType.TELUGU ? 'te-IN' : 'en-US', {
                  year: 'numeric',
                  month: 'long',
                })}
              </p>
            </div>
            <div className="flex-shrink-0">
              <SocialShare
                url={`${baseUrl}/magazine/${magazine.id}`}
                title={magazine.title}
                description={`Read ${magazine.title} magazine from ${new Date(magazine.year, magazine.month - 1).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}`}
              />
            </div>
          </div>
        </div>
        
        {/* Text Ad */}
        <div className="mb-6">
          <TextAd />
        </div>
        
        <MagazineViewer 
          issue={{
            id: magazine.id,
            title: magazine.title,
            date: new Date(magazine.year, magazine.month - 1),
          }} 
          pages={magazine.pages} 
        />
      </div>
    </>
  )
}

