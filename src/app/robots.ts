import { MetadataRoute } from 'next'

/**
 * Robots.txt configuration for SEO (2025 Best Practices)
 * Controls search engine crawler access
 * Optimized for Google, Bing, Yandex, and other major search engines
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/dashboard/',
          '/login',
          '/register',
          '/settings',
          '/_next/',
          '/static/',
          '/forgot-password',
          '/reset-password',
        ],
      },
      // Google-specific rules
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/dashboard/',
          '/login',
          '/register',
          '/settings',
        ],
      },
      // Google News bot
      {
        userAgent: 'Googlebot-News',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/dashboard/',
        ],
      },
      // Bing bot
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/dashboard/',
          '/login',
          '/register',
          '/settings',
        ],
      },
      // AI search/answer crawlers: allowed so the site can be cited
      {
        userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended'],
        allow: '/',
        disallow: ['/admin/', '/api/', '/dashboard/', '/login', '/register', '/settings'],
      },
    ],
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/sitemap-news.xml`,
    ],
    // Add crawl delay for better server performance (optional)
    // host: baseUrl,
  }
}

