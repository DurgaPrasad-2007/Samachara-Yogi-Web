import { notFound } from 'next/navigation'
import { getNewspaperIssue } from '@/lib/queries'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { EpaperViewer } from '@/components/EpaperViewer'
import { Metadata } from 'next'
import { getImageWithFallback } from '@/lib/image-utils'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { SocialShare } from '@/components/SocialShare'
import { TextAd } from '@/components/TextAd'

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
    const issue = await getNewspaperIssue(resolvedParams.id)
    
    if (!issue || issue.status !== 'PUBLISHED') {
      return {
        title: 'E-paper Not Found | Samachara Yogi',
        description: 'The requested e-paper issue could not be found.',
      }
    }

    const formattedDate = new Date(issue.date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    const title = `${issue.title} - ${formattedDate} | Samachara Yogi`
    const description = `Read ${issue.title} e-paper from ${formattedDate}. ${issue.language === 'TELUGU' ? 'Telugu' : 'English'} newspaper online.`
    const imageUrl = issue.pages?.[0] ? getImageWithFallback(issue.pages[0].imageUrl, issue.pages[0].thumbnailUrl) : `${baseUrl}/Samachara Yogi Logo copy.png`
    const url = `${baseUrl}/epaper/${issue.id}`

    return {
      title,
      description,
      keywords: `Telugu news, e-paper, ${issue.title}, ${formattedDate}, Telugu newspaper, Samachara Yogi, online newspaper`,
      authors: [{ name: 'Samachara Yogi' }],
      publisher: 'Samachara Yogi',
      robots: 'index, follow',
      alternates: {
        canonical: url,
        languages: {
          'te-IN': issue.language === 'TELUGU' ? url : undefined,
          'en-US': issue.language === 'ENGLISH' ? url : undefined,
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
            alt: issue.title,
          },
        ],
        locale: issue.language === 'TELUGU' ? 'te_IN' : 'en_US',
        type: 'article',
        publishedTime: issue.date.toISOString(),
        modifiedTime: issue.updatedAt?.toISOString() || issue.date.toISOString(),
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
        'article:published_time': issue.date.toISOString(),
        'article:modified_time': issue.updatedAt?.toISOString() || issue.date.toISOString(),
        'article:section': 'News',
        'article:tag': issue.language === 'TELUGU' ? 'Telugu News' : 'English News',
      },
    }
  } catch (error) {
    console.error('Error generating metadata for epaper:', error)
    return {
      title: 'E-paper | Samachara Yogi',
      description: 'Read today\'s Telugu e-paper online',
    }
  }
}

export default async function EpaperPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const resolvedParams = await Promise.resolve(params)
  let issue = null
  
  try {
    issue = await getNewspaperIssue(resolvedParams.id)
  } catch (error: any) {
    // Log error and show not found
    console.error('Failed to fetch epaper issue:', error)
    notFound()
  }
  
  const lang = await getLanguage()

  if (!issue || issue.status !== 'PUBLISHED') {
    notFound()
  }

  // Generate NewsArticle structured data for SEO
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
  const imageUrl = issue.pages?.[0] ? getImageWithFallback(issue.pages[0].imageUrl, issue.pages[0].thumbnailUrl) : `${baseUrl}/Samachara Yogi Logo copy.png`
  
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: issue.title,
    datePublished: issue.date.toISOString(),
    dateModified: issue.updatedAt?.toISOString() || issue.date.toISOString(),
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
    inLanguage: issue.language === 'TELUGU' ? 'te' : 'en',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${baseUrl}/epaper/${issue.id}`,
    },
    description: `${issue.title} - Telugu newspaper e-paper`,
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
            { label: lang === LanguageType.TELUGU ? 'ఈ-పేపర్' : 'E-paper', href: '/epaper' },
            { label: issue.title, href: `/epaper/${issue.id}` },
          ]}
        />
        
        {/* Header Section */}
        <div className="card-warm p-5 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="badge badge-red">
                  {lang === LanguageType.TELUGU ? 'ఈ-పేపర్' : 'E-paper'}
                </span>
              </div>
              <h1 className={`text-2xl sm:text-3xl font-bold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                {issue.title}
              </h1>
              <p className="font-sans" style={{ color: 'var(--warm-500)' }}>
                {new Date(issue.date).toLocaleDateString(lang === LanguageType.TELUGU ? 'te-IN' : 'en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            <div className="flex-shrink-0">
              <SocialShare
                url={`${baseUrl}/epaper/${issue.id}`}
                title={issue.title}
                description={`Read ${issue.title} e-paper from ${new Date(issue.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`}
              />
            </div>
          </div>
        </div>
        
        {/* Text Ad */}
        <div className="mb-6">
          <TextAd />
        </div>
        
        <EpaperViewer issue={issue} pages={issue.pages} />
      </div>
    </>
  )
}
