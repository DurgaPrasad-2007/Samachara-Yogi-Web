import { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'

/**
 * Dynamic XML Sitemap for SEO
 * Includes all PUBLISHED newspaper and magazine issues, plus static pages
 * Auto-updates when new content is published
 */
/**
 * Enhanced Sitemap with 2025 SEO Best Practices
 * - Includes priority and changeFrequency for better indexing
 * - Optimized for Google News and general search
 * - Auto-updates when new content is published
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

  try {
    // Fetch all PUBLISHED newspaper issues
    const newspapers = await withPrismaRetry(() =>
      prisma.newspaperIssue.findMany({
        where: { status: 'PUBLISHED' },
        select: {
          id: true,
          date: true,
          updatedAt: true,
        },
        orderBy: { date: 'desc' },
        take: 500, // Limit to prevent sitemap from being too large
      })
    )

    // Fetch all PUBLISHED magazine issues
    const magazines = await withPrismaRetry(() =>
      prisma.magazineIssue.findMany({
        where: { status: 'PUBLISHED' },
        select: {
          id: true,
          year: true,
          month: true,
          updatedAt: true,
        },
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        take: 500, // Limit to prevent sitemap from being too large
      })
    )

    // Static pages with their priorities and change frequencies
    const staticPages: MetadataRoute.Sitemap = [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
      },
      {
        url: `${baseUrl}/epaper`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.9,
      },
      {
        url: `${baseUrl}/magazine`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.9,
      },
      {
        url: `${baseUrl}/search`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
      },
      {
        url: `${baseUrl}/about`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${baseUrl}/contact`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${baseUrl}/privacy`,
        lastModified: new Date(),
        changeFrequency: 'yearly',
        priority: 0.3,
      },
      {
        url: `${baseUrl}/terms`,
        lastModified: new Date(),
        changeFrequency: 'yearly',
        priority: 0.3,
      },
    ]

    // Newspaper issue pages
    const newspaperPages: MetadataRoute.Sitemap = newspapers.map((issue) => ({
      url: `${baseUrl}/epaper/${issue.id}`,
      lastModified: issue.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))

    // Magazine issue pages
    const magazinePages: MetadataRoute.Sitemap = magazines.map((issue) => ({
      url: `${baseUrl}/magazine/${issue.id}`,
      lastModified: issue.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    }))

    // Combine all pages
    return [...staticPages, ...newspaperPages, ...magazinePages]
  } catch (error) {
    console.error('Error generating sitemap:', error)
    
    // Return at least static pages if database fails
    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
      },
      {
        url: `${baseUrl}/epaper`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.9,
      },
      {
        url: `${baseUrl}/magazine`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.9,
      },
    ]
  }
}

