import { MetadataRoute } from 'next'

/**
 * Robots.txt configuration for SEO
 * Controls search engine crawler access
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/*',
          '/api/*',
          '/dashboard/*',
          '/login',
          '/register',
          '/settings',
          '/_next/*',
          '/static/*',
        ],
      },
      // Allow specific public API endpoints for search engines
      {
        userAgent: '*',
        allow: ['/api/search', '/api/files/*'],
      },
    ],
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/sitemap-news.xml`,
    ],
  }
}

