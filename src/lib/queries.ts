/**
 * Optimized database queries with caching and performance improvements
 */

import { prisma } from './prisma'
import { Language, IssueStatus } from '@prisma/client'
import { withPrismaRetry } from './prisma-helper'

/**
 * Get recent newspaper issues (optimized with pagination)
 * Shows PUBLISHED issues only (no fallback)
 */
export async function getRecentNewspapers(limit: number = 10, language?: Language) {
  // First try with the specified language if provided
  if (language) {
    const newspapers = await withPrismaRetry(() =>
      prisma.newspaperIssue.findMany({
        where: {
          status: 'PUBLISHED',
          language,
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
    
    // If found, return them
    if (newspapers.length > 0) {
      return newspapers
    }
  }

  // Fallback: get recent newspapers in any language
  return withPrismaRetry(() =>
    prisma.newspaperIssue.findMany({
      where: {
        status: 'PUBLISHED',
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
}

/**
 * Get recent magazine issues (optimized)
 */
export async function getRecentMagazines(limit: number = 10, language?: Language) {
  // First try with the specified language if provided
  if (language) {
    const magazines = await withPrismaRetry(() =>
      prisma.magazineIssue.findMany({
        where: {
          status: 'PUBLISHED',
          language,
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
    
    // If found, return them
    if (magazines.length > 0) {
      return magazines
    }
  }

  // Fallback: get recent magazines in any language
  return withPrismaRetry(() =>
    prisma.magazineIssue.findMany({
      where: {
        status: 'PUBLISHED',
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
 * Exact match for today only (no fallback)
 */
export async function getTodaysNewspaper(language?: Language) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

  // First try with the specified language if provided
  if (language) {
    const newspaper = await withPrismaRetry(() =>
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
    
    // If found, return it
    if (newspaper) {
      return newspaper
    }
  }

  // Fallback: get today's newspaper in any language
  return withPrismaRetry(() =>
    prisma.newspaperIssue.findFirst({
      where: {
        date: {
          gte: today,
          lt: tomorrow,
        },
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
}

/**
 * Get this month's magazine (optimized)
 * Exact match for this month only (no fallback)
 */
export async function getThisMonthsMagazine(language: Language) {
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  // First try to find magazine for this month in the requested language
  let magazine = await withPrismaRetry(() =>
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

  // If not found in requested language, fallback to any available language for this month
  if (!magazine) {
    magazine = await withPrismaRetry(() =>
      prisma.magazineIssue.findFirst({
        where: {
          month,
          year,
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
  }

  return magazine
}

