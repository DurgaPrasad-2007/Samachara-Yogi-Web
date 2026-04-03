/**
 * Supabase Storage Client Integration
 * Handles file uploads, downloads, and deletions using Supabase Storage API
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { getSupabasePagesBucket } from './supabase-buckets'

// Lazy initialization to avoid throwing errors at module load time
let supabaseClient: SupabaseClient | null = null
let supabaseAdminClient: SupabaseClient | null = null

function getSupabaseClient(): SupabaseClient {
  if (supabaseClient) return supabaseClient

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env')
  }

  supabaseClient = createClient(supabaseUrl, supabaseAnonKey)
  return supabaseClient
}

export function getSupabaseAdminClient(): SupabaseClient {
  if (supabaseAdminClient) return supabaseAdminClient

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env')
  }

  supabaseAdminClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
  return supabaseAdminClient
}

// Export clients with proxy for backward compatibility
// These will only initialize when actually used
export const supabase = new Proxy({} as SupabaseClient, {
  get(target, prop) {
    const client = getSupabaseClient()
    const value = (client as any)[prop]
    return typeof value === 'function' ? value.bind(client) : value
  },
})

export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(target, prop) {
    const client = getSupabaseAdminClient()
    const value = (client as any)[prop]
    return typeof value === 'function' ? value.bind(client) : value
  },
})

export interface UploadResult {
  url: string
  key: string
  size: number
  mimeType: string
}

const IMMUTABLE_CACHE_CONTROL = '31536000'

/**
 * Upload file to Supabase Storage
 * Security: Validates file type, size, and sanitizes filename
 */
export async function uploadToSupabaseStorage(
  buffer: Buffer,
  fileName: string,
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  bucketName: string = getSupabasePagesBucket(),
  filePathOverride?: string,
  options?: { upsert?: boolean; contentType?: string }
): Promise<UploadResult> {
  const adminClient = getSupabaseAdminClient()

  // Security: Validate file size (50MB max)
  const maxSize = 50 * 1024 * 1024
  if (buffer.length > maxSize) {
    throw new Error('File size exceeds maximum limit of 50MB')
  }

  // Security: Sanitize filename to prevent path traversal and injection
  const sanitizedFileName = fileName
    .replace(/\.\./g, '') // Remove path traversal
    .replace(/[\/\\]/g, '_') // Replace slashes
    .replace(/[^a-zA-Z0-9.-]/g, '_') // Only allow safe characters
    .slice(0, 255) // Max length

  // Generate unique file key with timestamp and UUID-like suffix (unless overridden)
  const timestamp = Date.now()
  const randomSuffix = Math.random().toString(36).substring(2, 9)
  const filePath = filePathOverride
    ? sanitizeStoragePath(filePathOverride)
    : `${folder}/${timestamp}-${randomSuffix}-${sanitizedFileName}`

  // Security: Determine and validate content type
  const mimeType = options?.contentType || getMimeType(fileName)
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
  if (!allowedTypes.includes(mimeType)) {
    throw new Error(`Invalid file type: ${mimeType}. Allowed types: ${allowedTypes.join(', ')}`)
  }

  // Upload file
  const { data, error } = await adminClient.storage
    .from(bucketName)
    .upload(filePath, buffer, {
      contentType: mimeType,
      cacheControl: IMMUTABLE_CACHE_CONTROL,
      upsert: options?.upsert ?? false,
    })

  if (error) {
    throw new Error(`Failed to upload file: ${error.message}`)
  }

  // Get public URL
  const { data: urlData } = adminClient.storage
    .from(bucketName)
    .getPublicUrl(filePath)

  return {
    url: urlData.publicUrl,
    key: filePath,
    size: buffer.length,
    mimeType,
  }
}

/**
 * Delete file from Supabase Storage
 * Security: Validates file path to prevent directory traversal
 */
export async function deleteFromSupabaseStorage(
  filePath: string,
  bucketName: string = getSupabasePagesBucket()
): Promise<void> {
  const adminClient = getSupabaseAdminClient()

  // Security: Sanitize file path to prevent directory traversal
  if (filePath.includes('..') || filePath.startsWith('/') || filePath.includes('\\')) {
    throw new Error('Invalid file path: path traversal detected')
  }

  const { error } = await adminClient.storage
    .from(bucketName)
    .remove([filePath])

  if (error) {
    throw new Error(`Failed to delete file: ${error.message}`)
  }
}

/**
 * Delete multiple files from Supabase Storage
 * Security: Validates all file paths before deletion
 */
export async function deleteManyFromSupabaseStorage(
  filePaths: string[],
  bucketName: string = getSupabasePagesBucket()
): Promise<{ deleted: string[]; failed: string[] }> {
  const adminClient = getSupabaseAdminClient()

  if (filePaths.length === 0) {
    return { deleted: [], failed: [] }
  }

  // Security: Validate all paths before processing
  const validPaths: string[] = []
  const invalidPaths: string[] = []
  
  for (const path of filePaths) {
    if (path.includes('..') || path.startsWith('/') || path.includes('\\')) {
      invalidPaths.push(path)
    } else {
      validPaths.push(path)
    }
  }

  if (invalidPaths.length > 0) {
    throw new Error(`Invalid file paths detected: ${invalidPaths.join(', ')}`)
  }

  // Limit batch size to prevent abuse
  const batchSize = 100
  const deleted: string[] = []
  const failed: string[] = []

  for (let i = 0; i < validPaths.length; i += batchSize) {
    const batch = validPaths.slice(i, i + batchSize)
    
    const { error } = await adminClient.storage
      .from(bucketName)
      .remove(batch)

    if (error) {
      // If batch delete fails, try individual deletes
      for (const path of batch) {
        try {
          await deleteFromSupabaseStorage(path, bucketName)
          deleted.push(path)
        } catch {
          failed.push(path)
        }
      }
    } else {
      deleted.push(...batch)
    }
  }

  return { deleted, failed }
}

/**
 * Get public URL for a file
 */
export function getSupabaseStorageUrl(
  filePath: string,
  bucketName: string = getSupabasePagesBucket()
): string {
  const client = getSupabaseClient()
  const { data } = client.storage
    .from(bucketName)
    .getPublicUrl(filePath)

  return data.publicUrl
}

/**
 * List files in a folder
 */
export async function listSupabaseStorageFiles(
  folder: string,
  bucketName: string = getSupabasePagesBucket(),
  limit: number = 100
): Promise<Array<{ name: string; size: number; updated_at: string }>> {
  const adminClient = getSupabaseAdminClient()

  const { data, error } = await adminClient.storage
    .from(bucketName)
    .list(folder, {
      limit,
      sortBy: { column: 'created_at', order: 'desc' },
    })

  if (error) {
    throw new Error(`Failed to list files: ${error.message}`)
  }

  // Map FileObject to our expected format
  return (data || []).map(file => ({
    name: file.name,
    size: file.metadata?.size || 0,
    updated_at: file.updated_at || file.created_at || new Date().toISOString(),
  }))
}

/**
 * Get MIME type from file name
 */
function getMimeType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase()
  const mimeTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    pdf: 'application/pdf',
    svg: 'image/svg+xml',
  }
  return mimeTypes[ext || ''] || 'application/octet-stream'
}

function sanitizeStoragePath(path: string): string {
  if (path.includes('..') || path.startsWith('/') || path.includes('\\')) {
    throw new Error('Invalid file path: path traversal detected')
  }
  return path.replace(/^\//, '')
}

