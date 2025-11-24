/**
 * Input Validation and Sanitization (2025 Best Practices)
 * Using Zod for type-safe validation
 */

import { z } from 'zod'

/**
 * Common validation schemas
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  cursor: z.string().optional(),
})

export const searchSchema = z.object({
  q: z.string().max(200).optional().transform(val => val?.trim() || undefined),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), // YYYY-MM-DD format from HTML date input
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), // YYYY-MM-DD format from HTML date input
  language: z.enum(['TELUGU', 'ENGLISH']).optional(),
  type: z.enum(['newspaper', 'magazine']).optional(),
})

export const idSchema = z.object({
  id: z.string().min(1).max(100),
})

export const emailSchema = z.object({
  email: z.string().email().toLowerCase().trim().max(255),
})

export const passwordSchema = z.object({
  password: z.string().min(8).max(128),
})

/**
 * Sanitize string input
 */
export function sanitizeString(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .slice(0, 10000) // Max length
}

/**
 * Sanitize filename
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 255)
}

/**
 * Validate and parse pagination params
 */
export function validatePagination(params: unknown) {
  return paginationSchema.parse(params)
}

/**
 * Validate search params
 */
export function validateSearch(params: unknown) {
  return searchSchema.parse(params)
}

/**
 * Validate ID parameter
 */
export function validateId(id: unknown): string {
  return idSchema.shape.id.parse(id)
}

