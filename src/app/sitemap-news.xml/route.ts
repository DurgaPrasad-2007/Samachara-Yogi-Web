import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'

/**
 * Google News Sitemap
 * Only includes last 2 days of PUBLISHED newspaper issues
 * Required for Google News inclusion
 */
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

  try {
    // Get newspapers from last 2 days only (Google News requirement)
    const twoDaysAgo = new Date()
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)

    const recentNewspapers = await withPrismaRetry(() =>
      prisma.newspaperIssue.findMany({
        where: {
          status: 'PUBLISHED',
          date: {
            gte: twoDaysAgo,
          },
        },
        select: {
          id: true,
          title: true,
          date: true,
          language: true,
          updatedAt: true,
        },
        orderBy: { date: 'desc' },
      })
    )

    // Generate Google News sitemap XML
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${recentNewspapers
  .map(
    (issue) => `  <url>
    <loc>${baseUrl}/epaper/${issue.id}</loc>
    <news:news>
      <news:publication>
        <news:name>Samachara Yogi</news:name>
        <news:language>${issue.language === 'TELUGU' ? 'te' : 'en'}</news:language>
      </news:publication>
      <news:publication_date>${issue.date.toISOString()}</news:publication_date>
      <news:title>${escapeXml(issue.title)}</news:title>
    </news:news>
    <lastmod>${issue.updatedAt.toISOString()}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>`

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600', // Cache for 1 hour
      },
    })
  } catch (error) {
    console.error('Error generating Google News sitemap:', error)

    // Return empty but valid sitemap on error
    const emptyXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
</urlset>`

    return new NextResponse(emptyXml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=600, s-maxage=600', // Shorter cache on error
      },
    })
  }
}

/**
 * Escape XML special characters
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

