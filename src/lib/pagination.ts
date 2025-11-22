/**
 * Pagination utilities for 2025 best practices
 * Supports cursor-based and offset-based pagination
 */

export interface PaginationParams {
  page?: number
  limit?: number
  cursor?: string
}

export interface PaginationResult<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total?: number
    totalPages?: number
    hasMore: boolean
    nextCursor?: string
    prevCursor?: string
  }
}

export interface CursorPaginationResult<T> {
  data: T[]
  pagination: {
    cursor?: string
    hasMore: boolean
    limit: number
  }
}

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

/**
 * Validate and normalize pagination parameters
 */
export function normalizePagination(params: PaginationParams): {
  page: number
  limit: number
  skip: number
} {
  const page = Math.max(1, params.page || DEFAULT_PAGE)
  const limit = Math.min(MAX_LIMIT, Math.max(1, params.limit || DEFAULT_LIMIT))
  const skip = (page - 1) * limit

  return { page, limit, skip }
}

/**
 * Create pagination response
 */
export function createPaginationResponse<T>(
  data: T[],
  params: PaginationParams,
  total?: number
): PaginationResult<T> {
  const { page, limit } = normalizePagination(params)
  const totalPages = total ? Math.ceil(total / limit) : undefined

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: total ? page < (totalPages || 0) : data.length === limit,
    },
  }
}

/**
 * Create cursor-based pagination response
 */
export function createCursorPaginationResponse<T extends { id: string }>(
  data: T[],
  limit: number,
  cursor?: string
): CursorPaginationResult<T> {
  const normalizedLimit = Math.min(MAX_LIMIT, Math.max(1, limit))
  const hasMore = data.length > normalizedLimit
  const items = hasMore ? data.slice(0, normalizedLimit) : data
  const nextCursor = hasMore && items.length > 0 
    ? encodeCursor(items[items.length - 1]) 
    : undefined

  return {
    data: items,
    pagination: {
      cursor: nextCursor,
      hasMore,
      limit: normalizedLimit,
    },
  }
}

/**
 * Encode cursor from item (using ID as cursor)
 */
export function encodeCursor<T extends { id: string }>(item: T): string {
  return Buffer.from(item.id).toString('base64')
}

/**
 * Decode cursor to ID
 */
export function decodeCursor(cursor: string): string {
  try {
    return Buffer.from(cursor, 'base64').toString('utf-8')
  } catch {
    throw new Error('Invalid cursor')
  }
}

/**
 * Parse cursor from request
 */
export function parseCursor(cursor?: string): string | undefined {
  if (!cursor) return undefined
  try {
    return decodeCursor(cursor)
  } catch {
    return undefined
  }
}

