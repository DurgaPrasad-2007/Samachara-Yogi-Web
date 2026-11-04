import { MetadataRoute } from 'next'

// /admin is NOT disallowed: it must be crawlable so the noindex in admin/layout.tsx is seen.
// /api/media/ must stay crawlable: page images are served through it.
const BLOCKED = ['/api/', '/dashboard/', '/login', '/register', '/settings', '/forgot-password', '/reset-password']
const ALLOWED = ['/api/media/']

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
  const common = { allow: ['/', ...ALLOWED], disallow: BLOCKED }

  return {
    rules: [
      { userAgent: '*', ...common },
      // Search/retrieval bots: allowed so the site can be cited in AI answers
      // Google-Extended is deliberately ALLOWED: blocking it also removes the site from Gemini Apps grounding
      // (AI Overviews run on Googlebot and are unaffected either way).
      { userAgent: ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'PerplexityBot', 'Applebot', 'Google-Extended'], ...common },
      // Training bots: blocked (Bytespider/Meta-ExternalAgent compliance is disputed: enforce at the edge)
      { userAgent: ['GPTBot', 'ClaudeBot', 'CCBot', 'Bytespider', 'Meta-ExternalAgent', 'Applebot-Extended'], disallow: '/' },
    ],
    sitemap: [`${baseUrl}/sitemap.xml`, `${baseUrl}/sitemap-news.xml`],
  }
}
