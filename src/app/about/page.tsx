import type { Metadata } from 'next'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { generateStructuredData, generateBreadcrumbSchema } from '@/lib/seo'
import AboutContent from './AboutContent'

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

/**
 * Generate SEO metadata for About page
 */
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLanguage()
  const isTelugu = lang === LanguageType.TELUGU

  const title = isTelugu 
    ? 'మా గురించి | సమాచార యోగి' 
    : 'About Us | Samachara Yogi - Telugu News Portal'
  
  const description = isTelugu
    ? 'సమాచార యోగి గురించి తెలుసుకోండి. మా స్థాపకులు, బృందం, లక్ష్యం మరియు విలువలను అన్వేషించండి. తెలుగు వార్తా పత్రికల యొక్క విశ్వసనీయ మూలం.'
    : 'Learn about Samachara Yogi - a leading Telugu digital news platform. Meet our founders, team, mission, and values. Your trusted source for Telugu news, e-papers, and magazines.'

  const url = `${baseUrl}/about`

  // Generate AboutPage structured data
  const aboutPageSchema = generateStructuredData({
    type: 'CollectionPage',
    data: {
      name: isTelugu ? 'మా గురించి' : 'About Us',
      url,
      description,
      mainEntity: {
        '@type': 'Organization',
        name: 'Samachara Yogi',
        alternateName: 'సమాచార యోగి',
        url: baseUrl,
        founder: [
          {
            '@type': 'Person',
            name: 'Dr. P. Krishnamachary',
            jobTitle: 'Founder, Chief Publisher and Editor',
          },
          {
            '@type': 'Person',
            name: 'Poloju Durga Prasad Chary',
            jobTitle: 'CEO and CTO',
          },
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'Customer Service',
          email: 'samacharayogi@gmail.com',
          telephone: '+91 94402 27802',
          areaServed: 'IN',
          availableLanguage: ['Telugu', 'English'],
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Hyderabad',
          addressRegion: 'Telangana',
          addressCountry: 'IN',
        },
      },
    },
  })

  return {
    title,
    description,
    keywords: isTelugu
      ? 'సమాచార యోగి, మా గురించి, తెలుగు వార్తా పత్రిక, స్థాపకులు, బృందం, లక్ష్యం, విలువలు'
      : [
          'About Samachara Yogi',
          'Telugu news portal',
          'Telugu newspaper about',
          'Samachara Yogi founders',
          'Telugu e-paper team',
          'Telugu news organization',
          'Hyderabad news portal',
          'Telugu digital media',
        ],
    authors: [{ name: 'Samachara Yogi' }],
    publisher: 'Samachara Yogi',
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: {
      canonical: url,
      languages: {
        'te-IN': url,
        'en-US': url,
        'x-default': url,
      },
    },
    openGraph: {
      type: 'website',
      locale: isTelugu ? 'te_IN' : 'en_US',
      alternateLocale: ['te_IN', 'en_US'],
      url,
      siteName: 'Samachara Yogi',
      title,
      description,
      images: [
        {
          url: `${baseUrl}/Samachara%20Yogi%20Logo%20copy.png`,
          width: 1200,
          height: 630,
          alt: 'Samachara Yogi - About Us',
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@SamacharaYogi',
      creator: '@SamacharaYogi',
      title,
      description,
      images: [`${baseUrl}/Samachara%20Yogi%20Logo%20copy.png`],
    },
    other: {
      'article:section': 'About',
      'article:tag': isTelugu ? 'మా గురించి' : 'About Us',
    },
  }
}

export default async function AboutPage() {
  // Generate structured data for About page
  const lang = await getLanguage()
  const isTelugu = lang === LanguageType.TELUGU

  const aboutPageSchema = generateStructuredData({
    type: 'CollectionPage',
    data: {
      '@id': `${baseUrl}/about`,
      name: isTelugu ? 'మా గురించి' : 'About Us',
      url: `${baseUrl}/about`,
      description: isTelugu
        ? 'సమాచార యోగి గురించి తెలుసుకోండి'
        : 'Learn about Samachara Yogi',
      mainEntity: {
        '@type': 'Organization',
        name: 'Samachara Yogi',
        alternateName: 'సమాచార యోగి',
        url: baseUrl,
        founder: [
          {
            '@type': 'Person',
            name: 'Dr. P. Krishnamachary',
            jobTitle: 'Founder, Chief Publisher and Editor',
          },
          {
            '@type': 'Person',
            name: 'Poloju Durga Prasad Chary',
            jobTitle: 'CEO and CTO',
          },
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'Customer Service',
          email: 'samacharayogi@gmail.com',
          telephone: '+91 94402 27802',
          areaServed: 'IN',
          availableLanguage: ['Telugu', 'English'],
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Hyderabad',
          addressRegion: 'Telangana',
          addressCountry: 'IN',
        },
      },
    },
  })

  // Generate breadcrumb structured data
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: isTelugu ? 'హోమ్' : 'Home', url: baseUrl },
    { name: isTelugu ? 'మా గురించి' : 'About Us', url: `${baseUrl}/about` },
  ])

  return (
    <>
      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <AboutContent />
    </>
  )
}
