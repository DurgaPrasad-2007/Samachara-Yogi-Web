/**
 * Client-side Supabase Storage Upload
 * Uploads files directly from browser to Supabase Storage
 * Bypasses Vercel's 4.5MB body size limit
 */

import { createClient } from '@supabase/supabase-js'

let supabaseClient: ReturnType<typeof createClient> | null = null

function getClient() {
  if (supabaseClient) return supabaseClient

  // Get from window or process.env (for client-side)
  const supabaseUrl = typeof window !== 'undefined' 
    ? (window as any).__NEXT_PUBLIC_SUPABASE_URL__ || process.env.NEXT_PUBLIC_SUPABASE_URL
    : process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = typeof window !== 'undefined'
    ? (window as any).__NEXT_PUBLIC_SUPABASE_ANON_KEY__ || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY')
  }

  supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
  return supabaseClient
}

export interface ClientUploadResult {
  url: string
  key: string
  size: number
  mimeType: string
}

/**
 * Upload file directly from browser to Supabase Storage
 * Bypasses Vercel's 4.5MB body size limit by uploading directly to Supabase
 * Uses anon key - requires proper RLS policies on Supabase bucket
 * Supports files up to 50MB (Supabase limit)
 */
export async function uploadFileToSupabase(
  file: File,
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  bucketName: string = 'samachara-files'
): Promise<ClientUploadResult> {
  const client = getClient()

  // Validate file size (50MB max - Supabase limit)
  const maxSize = 50 * 1024 * 1024
  if (file.size > maxSize) {
    throw new Error(`File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds maximum limit of 50MB`)
  }

  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
  if (!allowedTypes.includes(file.type)) {
    throw new Error(`Invalid file type: ${file.type}. Allowed types: ${allowedTypes.join(', ')}`)
  }

  // Sanitize filename
  const sanitizedFileName = file.name
    .replace(/\.\./g, '') // Remove path traversal
    .replace(/[\/\\]/g, '_') // Replace slashes
    .replace(/[^a-zA-Z0-9.-]/g, '_') // Only allow safe characters
    .slice(0, 255) // Max length

  // Generate unique file path
  const timestamp = Date.now()
  const randomSuffix = Math.random().toString(36).substring(2, 9)
  const filePath = `${folder}/${timestamp}-${randomSuffix}-${sanitizedFileName}`

  // Upload file directly to Supabase Storage (bypasses Vercel's 4.5MB limit)
  const { data, error } = await client.storage
    .from(bucketName)
    .upload(filePath, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    // If RLS error, provide helpful message
    if (error.message?.includes('row-level security') || error.message?.includes('RLS')) {
      throw new Error('Upload failed: Storage bucket RLS policy is blocking uploads. Please configure Supabase bucket to allow authenticated uploads.')
    }
    throw new Error(`Failed to upload file: ${error.message}`)
  }

  // Get public URL
  const { data: urlData } = client.storage
    .from(bucketName)
    .getPublicUrl(filePath)

  return {
    url: urlData.publicUrl,
    key: filePath,
    size: file.size,
    mimeType: file.type,
  }
}

/**
 * Upload multiple files in parallel
 */
export async function uploadFilesToSupabase(
  files: File[],
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  bucketName: string = 'samachara-files',
  onProgress?: (uploaded: number, total: number) => void
): Promise<ClientUploadResult[]> {
  const results: ClientUploadResult[] = []
  let uploaded = 0

  // Upload files sequentially to avoid overwhelming the browser
  for (const file of files) {
    try {
      const result = await uploadFileToSupabase(file, folder, bucketName)
      results.push(result)
      uploaded++
      onProgress?.(uploaded, files.length)
    } catch (error: any) {
      // Continue with other files even if one fails
      console.error(`Failed to upload ${file.name}:`, error.message)
      throw error // Re-throw to let caller handle
    }
  }

  return results
}

