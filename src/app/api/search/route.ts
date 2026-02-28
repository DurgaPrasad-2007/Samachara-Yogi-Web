import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Language } from '@/generated/prisma/client'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'
import { validateSearch, validatePagination } from '@/lib/validation'
import { createPaginationResponse, normalizePagination } from '@/lib/pagination'
import { withPrismaRetry } from '@/lib/prisma-helper'

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.api,
      identifier: 'search',
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { 
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfter?.toString() || '3600',
            'X-RateLimit-Limit': '1000',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
          },
        }
      )
    }

    // Validate and parse query parameters
    const searchParams = request.nextUrl.searchParams
    const qParam = searchParams.get('q')
    
    const searchData = validateSearch({
      q: qParam || undefined, // Don't pass empty string
      dateFrom: searchParams.get('dateFrom') || undefined,
      dateTo: searchParams.get('dateTo') || undefined,
      language: (searchParams.get('language') as Language) || undefined,
      type: (searchParams.get('type') as 'newspaper' | 'magazine') || undefined,
    })

    const paginationParams = validatePagination({
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
    })
    
    // Normalize pagination to ensure skip is always a number
    const pagination = normalizePagination(paginationParams)

    const where: any = {
      status: 'PUBLISHED',
    }

    // Only add search query if provided
    // Note: NewspaperIssue and MagazineIssue only have 'title' field, not 'description'
    if (searchData.q && searchData.q.trim().length > 0) {
      where.title = {
        contains: searchData.q,
        mode: 'insensitive',
      }
    }

    if (searchData.language) {
      where.language = searchData.language
    }

    // Date filtering for newspapers (they have a date field)
    if (searchData.dateFrom || searchData.dateTo) {
      where.date = {}
      if (searchData.dateFrom) {
        const fromDate = new Date(searchData.dateFrom)
        fromDate.setHours(0, 0, 0, 0) // Start of day
        where.date.gte = fromDate
      }
      if (searchData.dateTo) {
        const toDate = new Date(searchData.dateTo)
        toDate.setHours(23, 59, 59, 999) // End of day
        where.date.lte = toDate
      }
    }

    const results: any[] = []

    // Create separate where clause for magazines (they use year/month instead of date)
    const magazineWhere: any = {
      status: 'PUBLISHED',
    }
    if (searchData.language) {
      magazineWhere.language = searchData.language
    }
    if (searchData.q && searchData.q.trim().length > 0) {
      magazineWhere.title = {
        contains: searchData.q,
        mode: 'insensitive',
      }
    }
    
    // Date filtering for magazines (convert date range to year/month range)
    if (searchData.dateFrom || searchData.dateTo) {
      const andConditions: any[] = []
      
      if (searchData.dateFrom) {
        const fromDate = new Date(searchData.dateFrom)
        fromDate.setHours(0, 0, 0, 0)
        const fromYear = fromDate.getFullYear()
        const fromMonth = fromDate.getMonth() + 1
        
        andConditions.push({
          OR: [
            { year: { gt: fromYear } },
            {
              AND: [
                { year: fromYear },
                { month: { gte: fromMonth } },
              ],
            },
          ],
        })
      }
      
      if (searchData.dateTo) {
        const toDate = new Date(searchData.dateTo)
        toDate.setHours(23, 59, 59, 999)
        const toYear = toDate.getFullYear()
        const toMonth = toDate.getMonth() + 1
        
        andConditions.push({
          OR: [
            { year: { lt: toYear } },
            {
              AND: [
                { year: toYear },
                { month: { lte: toMonth } },
              ],
            },
          ],
        })
      }
      
      if (andConditions.length > 0) {
        if (magazineWhere.AND) {
          magazineWhere.AND = [...magazineWhere.AND, ...andConditions]
        } else {
          magazineWhere.AND = andConditions
        }
      }
    }

    if (!searchData.type || searchData.type === 'newspaper') {
      const newspapers = await withPrismaRetry(() =>
        prisma.newspaperIssue.findMany({
          where,
          select: {
            id: true,
            title: true,
            date: true,
            language: true,
            pages: {
              take: 1,
              orderBy: { pageNumber: 'asc' },
              select: {
                thumbnailUrl: true,
              },
            },
          },
          orderBy: { date: 'desc' },
          skip: pagination.skip,
          take: pagination.limit,
        })
      )

      results.push(
        ...newspapers.map(n => ({
          id: n.id,
          title: n.title,
          date: n.date,
          type: 'newspaper',
          language: n.language,
          thumbnailUrl: n.pages[0]?.thumbnailUrl || null,
        }))
      )
    }

    if (!searchData.type || searchData.type === 'magazine') {
      const magazines = await withPrismaRetry(() =>
        prisma.magazineIssue.findMany({
          where: magazineWhere,
          select: {
            id: true,
            title: true,
            year: true,
            month: true,
            language: true,
            featuredImage: true,
            pages: {
              take: 1,
              orderBy: { pageNumber: 'asc' },
              select: {
                thumbnailUrl: true,
              },
            },
          },
          orderBy: [{ year: 'desc' }, { month: 'desc' }],
          skip: pagination.skip,
          take: pagination.limit,
        })
      )

      results.push(
        ...magazines.map(m => ({
          id: m.id,
          title: m.title,
          date: new Date(m.year, m.month - 1, 1),
          month: m.month,
          year: m.year,
          type: 'magazine',
          language: m.language,
          thumbnailUrl: m.featuredImage || m.pages[0]?.thumbnailUrl || null,
        }))
      )
    }

    // Sort by date (handle both Date objects and strings)
    results.sort((a, b) => {
      const dateA = a.date instanceof Date ? a.date : new Date(a.date)
      const dateB = b.date instanceof Date ? b.date : new Date(b.date)
      return dateB.getTime() - dateA.getTime()
    })

    // Get total count for pagination (handle errors gracefully)
    let total = 0
    try {
      const totalNewspapers = !searchData.type || searchData.type === 'newspaper'
        ? await withPrismaRetry(() => prisma.newspaperIssue.count({ where }))
        : 0
      const totalMagazines = !searchData.type || searchData.type === 'magazine'
        ? await withPrismaRetry(() => prisma.magazineIssue.count({ where: magazineWhere }))
        : 0
      total = totalNewspapers + totalMagazines
    } catch (error: any) {
      // If count fails, continue without total
      // Failed to get total count
    }

    const paginatedResponse = createPaginationResponse(results, { page: pagination.page, limit: pagination.limit }, total)

    return NextResponse.json(paginatedResponse, {
      headers: {
        'X-RateLimit-Limit': '1000',
        'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
        'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
      },
    })
  } catch (error: any) {
    // Log error for debugging
    console.error('Search API error:', error)
    
    // Return error response with rate limit headers
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.api,
      identifier: 'search',
    })
    
    return NextResponse.json(
      { 
        error: error.message || 'Search failed', 
        data: [], 
        pagination: null 
      },
      { 
        status: 500,
        headers: {
          'X-RateLimit-Limit': '1000',
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
        },
      }
    )
  }
}

