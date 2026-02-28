/**
 * Optimized database queries with caching and performance improvements
 */

import { prisma } from './prisma'
import { Language, IssueStatus } from '@/generated/prisma/client'
import { withPrismaRetry } from './prisma-helper'

/**
 * Get recent newspaper issues (optimized with pagination)
 * Shows PUBLISHED issues, or falls back to DRAFT if no PUBLISHED exists
 */
export async function getRecentNewspapers(limit: number = 10, language?: Language) {
  // First try to get PUBLISHED issues
  const published = await withPrismaRetry(() =>
    prisma.newspaperIssue.findMany({
      where: {
        status: 'PUBLISHED',
        ...(language && { language }),
        createdAt: {
          gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), // Last 1 year only
        },
      },
      orderBy: { date: 'desc' },
      take: limit,
      select: {
        id: true,
        title: true,
        date: true,
        language: true,
        status: true,
        pages: {
          take: 1,
          orderBy: { pageNumber: 'asc' },
          select: {
            thumbnailUrl: true,
            imageUrl: true,
          },
        },
      },
    })
  )

  // If we have PUBLISHED issues, return them
  if (published.length > 0) {
    return published
  }

  // Fallback: Get DRAFT issues if no PUBLISHED exists (for debugging/admin)
  return withPrismaRetry(() =>
    prisma.newspaperIssue.findMany({
      where: {
        status: 'DRAFT',
        ...(language && { language }),
        createdAt: {
          gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { date: 'desc' },
      take: limit,
      select: {
        id: true,
        title: true,
        date: true,
        language: true,
        status: true,
        pages: {
          take: 1,
          orderBy: { pageNumber: 'asc' },
          select: {
            thumbnailUrl: true,
            imageUrl: true,
          },
        },
      },
    })
  )
}

/**
 * Get recent magazine issues (optimized)
 */
export async function getRecentMagazines(limit: number = 10, language?: Language) {
  return withPrismaRetry(() =>
    prisma.magazineIssue.findMany({
      where: {
        status: 'PUBLISHED',
        ...(language && { language }),
        createdAt: {
          gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), // Last 1 year only
        },
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
      ],
      take: limit,
      select: {
        id: true,
        title: true,
        month: true,
        year: true,
        language: true,
        status: true,
        featuredImage: true,
        pages: {
          take: 1,
          orderBy: { pageNumber: 'asc' },
          select: {
            thumbnailUrl: true,
          },
        },
      },
    })
  )
}

/**
 * Get newspaper issue with pages (optimized)
 */
export async function getNewspaperIssue(id: string) {
  return withPrismaRetry(() =>
    prisma.newspaperIssue.findUnique({
      where: { id },
      select: {
        id: true,
        date: true,
        title: true,
        edition: true,
        language: true,
        status: true,
        publishedAt: true,
        updatedAt: true,
        pages: {
          orderBy: { pageNumber: 'asc' },
          select: {
            id: true,
            pageNumber: true,
            imageUrl: true,
            thumbnailUrl: true,
            pdfUrl: true,
            fileMimeType: true,
            fileName: true,
          },
        },
      },
    })
  )
}

/**
 * Get magazine issue with pages (optimized)
 */
export async function getMagazineIssue(id: string) {
  return withPrismaRetry(() =>
    prisma.magazineIssue.findUnique({
      where: { id },
      include: {
        pages: {
          orderBy: { pageNumber: 'asc' },
          select: {
            id: true,
            pageNumber: true,
            imageUrl: true,
            thumbnailUrl: true,
            pdfUrl: true,
            fileMimeType: true,
            fileName: true,
          },
        },
      },
    })
  )
}

/**
 * Get today's newspaper (optimized)
 * Falls back to most recent PUBLISHED issue if no exact match for today
 * Also falls back to any language if no match in current language
 */
export async function getTodaysNewspaper(language: Language) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

  // First try to get exact match for today with current language
  let todaysIssue = await withPrismaRetry(() =>
    prisma.newspaperIssue.findFirst({
      where: {
        date: {
          gte: today,
          lt: tomorrow,
        },
        language,
        status: 'PUBLISHED',
      },
      select: {
        id: true,
        title: true,
        date: true,
        language: true,
        status: true,
        pages: {
          orderBy: { pageNumber: 'asc' },
          take: 1,
          select: {
            id: true,
            pageNumber: true,
            thumbnailUrl: true,
            imageUrl: true,
          },
        },
      },
    })
  )

  // If no match for today with current language, try any language for today
  if (!todaysIssue) {
    todaysIssue = await withPrismaRetry(() =>
      prisma.newspaperIssue.findFirst({
        where: {
          date: {
            gte: today,
            lt: tomorrow,
          },
          status: 'PUBLISHED',
        },
        orderBy: { date: 'desc' },
        select: {
          id: true,
          title: true,
          date: true,
          language: true,
          status: true,
          pages: {
            orderBy: { pageNumber: 'asc' },
            take: 1,
            select: {
              id: true,
              pageNumber: true,
              thumbnailUrl: true,
              imageUrl: true,
            },
          },
        },
      })
    )
  }

  // If no exact match for today, get the most recent PUBLISHED issue (current language)
  if (!todaysIssue) {
    const recentPublished = await withPrismaRetry(() =>
      prisma.newspaperIssue.findFirst({
        where: {
          language,
          status: 'PUBLISHED',
        },
        orderBy: { date: 'desc' },
        select: {
          id: true,
          title: true,
          date: true,
          language: true,
          status: true,
          pages: {
            orderBy: { pageNumber: 'asc' },
            take: 1,
            select: {
              id: true,
              pageNumber: true,
              thumbnailUrl: true,
              imageUrl: true,
            },
          },
        },
      })
    )

    // If still no PUBLISHED in current language, try any language
    if (!recentPublished) {
      const anyLanguagePublished = await withPrismaRetry(() =>
        prisma.newspaperIssue.findFirst({
          where: {
            status: 'PUBLISHED',
          },
          orderBy: { date: 'desc' },
          select: {
            id: true,
            title: true,
            date: true,
            language: true,
            status: true,
            pages: {
              orderBy: { pageNumber: 'asc' },
              take: 1,
              select: {
                id: true,
                pageNumber: true,
                thumbnailUrl: true,
                imageUrl: true,
              },
            },
          },
        })
      )

      // If still no PUBLISHED, fallback to DRAFT (any language)
      if (!anyLanguagePublished) {
        return withPrismaRetry(() =>
          prisma.newspaperIssue.findFirst({
            where: {
              status: 'DRAFT',
            },
            orderBy: { date: 'desc' },
            select: {
              id: true,
              title: true,
              date: true,
              language: true,
              status: true,
              pages: {
                orderBy: { pageNumber: 'asc' },
                take: 1,
                select: {
                  id: true,
                  pageNumber: true,
                  thumbnailUrl: true,
                  imageUrl: true,
                },
              },
            },
          })
        )
      }

      return anyLanguagePublished
    }

    return recentPublished
  }

  return todaysIssue
}

/**
 * Get this month's magazine (optimized)
 * Falls back to most recent PUBLISHED magazine if no exact match for this month
 */
export async function getThisMonthsMagazine(language: Language) {
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  // First try to get exact match for this month
  const thisMonthsMagazine = await withPrismaRetry(() =>
    prisma.magazineIssue.findFirst({
      where: {
        month,
        year,
        language,
        status: 'PUBLISHED',
      },
      select: {
        id: true,
        title: true,
        month: true,
        year: true,
        language: true,
        status: true,
        featuredImage: true,
        pages: {
          orderBy: { pageNumber: 'asc' },
          take: 1,
          select: {
            id: true,
            pageNumber: true,
            thumbnailUrl: true,
            imageUrl: true,
          },
        },
      },
    })
  )

  // If no exact match, get the most recent PUBLISHED magazine (current language first)
  if (!thisMonthsMagazine) {
    let recentPublished = await withPrismaRetry(() =>
      prisma.magazineIssue.findFirst({
        where: {
          language,
          status: 'PUBLISHED',
        },
        orderBy: [
          { year: 'desc' },
          { month: 'desc' },
        ],
        select: {
          id: true,
          title: true,
          month: true,
          year: true,
          language: true,
          status: true,
          featuredImage: true,
          pages: {
            orderBy: { pageNumber: 'asc' },
            take: 1,
            select: {
              id: true,
              pageNumber: true,
              thumbnailUrl: true,
              imageUrl: true,
            },
          },
        },
      })
    )

    // If no PUBLISHED in current language, try any language PUBLISHED
    if (!recentPublished) {
      recentPublished = await withPrismaRetry(() =>
        prisma.magazineIssue.findFirst({
          where: {
            status: 'PUBLISHED',
          },
          orderBy: [
            { year: 'desc' },
            { month: 'desc' },
          ],
          select: {
            id: true,
            title: true,
            month: true,
            year: true,
            language: true,
            status: true,
            featuredImage: true,
            pages: {
              orderBy: { pageNumber: 'asc' },
              take: 1,
              select: {
                id: true,
                pageNumber: true,
                thumbnailUrl: true,
                imageUrl: true,
              },
            },
          },
        })
      )
    }

    // If still no PUBLISHED, fallback to DRAFT (current language first, then any language)
    if (!recentPublished) {
      let draftMagazine = await withPrismaRetry(() =>
        prisma.magazineIssue.findFirst({
          where: {
            language,
            status: 'DRAFT',
          },
          orderBy: [
            { year: 'desc' },
            { month: 'desc' },
          ],
          select: {
            id: true,
            title: true,
            month: true,
            year: true,
            language: true,
            status: true,
            featuredImage: true,
            pages: {
              orderBy: { pageNumber: 'asc' },
              take: 1,
              select: {
                id: true,
                pageNumber: true,
                thumbnailUrl: true,
                imageUrl: true,
              },
            },
          },
        })
      )

      // If no DRAFT in current language, try any language DRAFT
      if (!draftMagazine) {
        draftMagazine = await withPrismaRetry(() =>
          prisma.magazineIssue.findFirst({
            where: {
              status: 'DRAFT',
            },
            orderBy: [
              { year: 'desc' },
              { month: 'desc' },
            ],
            select: {
              id: true,
              title: true,
              month: true,
              year: true,
              language: true,
              status: true,
              featuredImage: true,
              pages: {
                orderBy: { pageNumber: 'asc' },
                take: 1,
                select: {
                  id: true,
                  pageNumber: true,
                  thumbnailUrl: true,
                  imageUrl: true,
                },
              },
            },
          })
        )
      }

      return draftMagazine
    }

    return recentPublished
  }

  return thisMonthsMagazine
}

