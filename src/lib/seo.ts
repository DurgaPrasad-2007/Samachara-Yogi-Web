/**
 * SEO Utilities for 2025 Best Practices
 * Includes structured data, meta tags, and SEO helpers
 */

export interface StructuredDataOptions {
  type: 'NewsArticle' | 'Article' | 'Organization' | 'NewsMediaOrganization' | 'WebSite' | 'BreadcrumbList' | 'CollectionPage'
  data: Record<string, any>
}

/**
 * Generate JSON-LD structured data
 */
export function generateStructuredData(options: StructuredDataOptions): object {
  const base = {
    '@context': 'https://schema.org',
    '@type': options.type,
    ...options.data,
  }

  return base
}

/** Serialize JSON-LD safely for <script>; `<` escaped to prevent </script> injection (XSS) */
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

/**
 * Generate NewsMediaOrganization structured data
 */
export function generateOrganizationSchema(baseUrl: string) {
  return generateStructuredData({
    type: 'NewsMediaOrganization',
    data: {
      name: 'Samachara Yogi',
      alternateName: 'సమాచార యోగి',
      url: baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/Samachara%20Yogi%20Logo%20copy.png`,
        width: 512,
        height: 512,
      },
      description: 'Your trusted source for Telugu news and magazines. Read today\'s Telugu e-paper and monthly magazines online.',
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
        email: 'samacharayogi@gmail.com',
        availableLanguage: ['Telugu', 'English'],
        areaServed: {
          '@type': 'Country',
          name: 'India',
        },
      },
      areaServed: {
        '@type': 'Country',
        name: 'India',
      },
      publishingPrinciples: `${baseUrl}/about`,
      knowsAbout: ['Telugu News', 'E-paper', 'Magazine', 'Online Newspaper'],
      genre: 'News',
    },
  })
}

/**
 * Generate NewsArticle structured data with enhanced E-A-T signals
 * Updated for 2025 SEO best practices including Speakable schema
 */
export function generateNewsArticleSchema(
  headline: string,
  datePublished: Date,
  dateModified: Date,
  url: string,
  imageUrl: string,
  language: 'te' | 'en',
  description?: string
) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

  return generateStructuredData({
    type: 'NewsArticle',
    data: {
      headline,
      datePublished: datePublished.toISOString(),
      dateModified: dateModified.toISOString(),
      author: {
        '@type': 'Organization',
        name: 'Samachara Yogi',
        url: baseUrl,
        sameAs: baseUrl,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Samachara Yogi',
        logo: {
          '@type': 'ImageObject',
          url: `${baseUrl}/Samachara%20Yogi%20Logo%20copy.png`,
          width: 512,
          height: 512,
        },
      },
      image: {
        '@type': 'ImageObject',
        url: imageUrl,
        width: 1200,
        height: 630,
      },
      inLanguage: language,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': url,
      },
      description: description || `${headline} - Telugu newspaper e-paper`,
      articleSection: 'News',
      keywords: 'Telugu news, e-paper, newspaper, Samachara Yogi',
      // 2025 SEO: Accessibility and monetization signals
      isAccessibleForFree: true,
      // 2025 SEO: Speakable schema for voice search (Google beta feature)
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '.article-headline', '.article-summary'],
      },
      // 2025 SEO: Copyright information for E-A-T
      copyrightYear: datePublished.getFullYear(),
      copyrightHolder: {
        '@type': 'Organization',
        name: 'Samachara Yogi',
      },
      // E-A-T signals
      about: {
        '@type': 'Thing',
        name: 'Telugu News',
      },
      mentions: {
        '@type': 'Thing',
        name: 'India',
      },
    },
  })
}

/**
 * Generate BreadcrumbList structured data
 */
export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return generateStructuredData({
    type: 'BreadcrumbList',
    data: {
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.url,
      })),
    },
  })
}

/**
 * Generate WebSite structured data with SearchAction
 */
export function generateWebSiteSchema(baseUrl: string) {
  return generateStructuredData({
    type: 'WebSite',
    data: {
      name: 'Samachara Yogi',
      url: baseUrl,
      alternateName: 'సమాచార యోగి',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${baseUrl}/search?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
      inLanguage: ['te', 'en'],
    },
  })
}

/**
 * Generate CollectionPage structured data for listing pages
 */
export function generateCollectionPageSchema(
  name: string,
  url: string,
  description: string,
  items: Array<{ name: string; url: string }>
) {
  return generateStructuredData({
    type: 'CollectionPage',
    data: {
      name,
      url,
      description,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          url: item.url,
        })),
      },
    },
  })
}

