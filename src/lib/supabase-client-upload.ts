/**
 * Client-side Supabase Storage Upload
 * Uploads files directly from browser to Supabase Storage using signed URLs
 * Bypasses Vercel's 4.5MB body size limit and RLS restrictions
 */

import { createClient } from '@supabase/supabase-js'
import { getSupabasePagesBucket } from './supabase-buckets'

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

export interface BatchUploadItem {
  file: File
  path?: string
  contentType?: string
  upsert?: boolean
  folder?: 'pages' | 'thumbnails' | 'featured'
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
const MAX_FILE_SIZE = 50 * 1024 * 1024
const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable'

/**
 * Upload file directly from browser to Supabase Storage
 * Uses signed upload URLs created by the server (service role)
 * Supports files up to 50MB (Supabase limit)
 */
export async function uploadFileToSupabase(
  file: File,
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  bucketName: string = getSupabasePagesBucket(),
  filePathOverride?: string,
  options?: { upsert?: boolean; contentType?: string }
): Promise<ClientUploadResult> {
  const client = getClient()

  // Validate file size (50MB max - Supabase limit)
  const resolvedType = validateFileUpload(file, options?.contentType)
  const filePath = buildUploadPath(file, folder, filePathOverride)

  const signed = await requestSignedUploadUrl(
    file,
    bucketName,
    filePath,
    resolvedType,
    options?.upsert ?? false
  )

  try {
    await uploadSignedFile(client, bucketName, signed, file, resolvedType, options?.upsert ?? false)
  } catch (error: any) {
    if (!isExpiredSignedUploadError(error?.message)) {
      throw error
    }

    const refreshedSigned = await requestSignedUploadUrl(
      file,
      bucketName,
      filePath,
      resolvedType,
      options?.upsert ?? false,
      true
    )
    await uploadSignedFile(client, bucketName, refreshedSigned, file, resolvedType, options?.upsert ?? false)
  }

  // Get public URL
  const { data: urlData } = client.storage
    .from(bucketName)
    .getPublicUrl(filePath)

  return {
    url: urlData.publicUrl,
    key: filePath,
    size: file.size,
    mimeType: resolvedType,
  }
}

/**
 * Upload multiple files in parallel
 */
export async function uploadFilesToSupabase(
  files: File[],
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  bucketName: string = getSupabasePagesBucket(),
  onProgress?: (uploaded: number, total: number) => void
): Promise<ClientUploadResult[]> {
  const items: BatchUploadItem[] = files.map(file => ({
    file,
    folder,
    contentType: file.type,
    upsert: false,
  }))

  return uploadFilesToSupabaseBatch(items, bucketName, onProgress)
}

function sanitizeStoragePath(path: string): string {
  if (path.includes('..') || path.startsWith('/') || path.includes('\\')) {
    throw new Error('Invalid file path: path traversal detected')
  }
  return path.replace(/^\//, '')
}

export async function uploadFilesToSupabaseBatch(
  items: BatchUploadItem[],
  bucketName: string,
  onProgress?: (uploaded: number, total: number) => void,
  options?: { concurrency?: number; batchSize?: number }
): Promise<ClientUploadResult[]> {
  if (!items.length) return []

  const client = getClient()
  const concurrency = Math.max(1, options?.concurrency ?? 3)
  const batchSize = Math.max(1, options?.batchSize ?? 25)

  const prepared = items.map(item => {
    const resolvedType = validateFileUpload(item.file, item.contentType)
    const folder = item.folder ?? 'pages'
    const filePath = buildUploadPath(item.file, folder, item.path)
    return {
      ...item,
      filePath,
      resolvedType,
      upsert: item.upsert ?? false,
    }
  })

  const signedMap = new Map<string, { path: string; token: string; signedUrl?: string }>()

  for (let i = 0; i < prepared.length; i += batchSize) {
    const slice = prepared.slice(i, i + batchSize)
    const signedBatch = await requestSignedUploadUrls(slice, bucketName)
    signedBatch.forEach(signed => signedMap.set(signed.path, signed))
  }

  let nextIndex = 0
  let completed = 0
  const results: ClientUploadResult[] = new Array(prepared.length)

  const runWorker = async () => {
    while (true) {
      const index = nextIndex
      if (index >= prepared.length) return
      nextIndex += 1

      const item = prepared[index]
      const signed = signedMap.get(item.filePath)
      if (!signed) {
        throw new Error(`Missing signed upload URL for ${item.file.name}`)
      }

      try {
        await uploadSignedFile(
          client,
          bucketName,
          signed,
          item.file,
          item.resolvedType,
          item.upsert ?? false
        )
      } catch (error: any) {
        if (!isExpiredSignedUploadError(error?.message)) {
          throw error
        }

        const refreshedSigned = await requestSignedUploadUrl(
          item.file,
          bucketName,
          item.filePath,
          item.resolvedType,
          item.upsert ?? false,
          true
        )

        await uploadSignedFile(
          client,
          bucketName,
          refreshedSigned,
          item.file,
          item.resolvedType,
          item.upsert ?? false
        )
      }

      const { data: urlData } = client.storage.from(bucketName).getPublicUrl(item.filePath)
      results[index] = {
        url: urlData.publicUrl,
        key: item.filePath,
        size: item.file.size,
        mimeType: item.resolvedType,
      }
      completed += 1
      onProgress?.(completed, prepared.length)
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, prepared.length) }, () => runWorker())
  await Promise.all(workers)

  return results
}

async function requestSignedUploadUrl(
  file: File,
  bucketName: string,
  filePath: string,
  mimeType: string,
  upsert: boolean,
  retried = false
): Promise<{ path: string; token: string; signedUrl?: string }> {
  const signedBatch = await requestSignedUploadUrls(
    [
      {
        file,
        filePath,
        resolvedType: mimeType,
        upsert,
      },
    ],
    bucketName,
    retried
  )
  return signedBatch[0]
}

async function requestSignedUploadUrls(
  items: Array<{ file: File; filePath: string; resolvedType: string; upsert: boolean }>,
  bucketName: string,
  retried = false
): Promise<Array<{ path: string; token: string; signedUrl?: string }>> {
  const signedResponse = await fetch('/api/storage/signed-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      files: items.map(item => ({
        name: item.file.name,
        type: item.resolvedType,
        size: item.file.size,
        path: item.filePath,
        upsert: item.upsert,
        bucket: bucketName,
      })),
    }),
  })

  if (signedResponse.status === 401 && !retried) {
    const refreshResponse = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    })
    if (refreshResponse.ok) {
      return requestSignedUploadUrls(items, bucketName, true)
    }
  }

  if (!signedResponse.ok) {
    const errData = await signedResponse.json().catch(() => ({}))
    throw new Error(errData.error || 'Upload failed: unable to create signed upload URL')
  }

  const signedData = await signedResponse.json()
  const signed = signedData?.signed
  if (!Array.isArray(signed) || signed.length !== items.length) {
    throw new Error('Upload failed: invalid signed upload response')
  }

  return signed
}

function validateFileUpload(file: File, contentType?: string): string {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds maximum limit of 50MB`)
  }

  const resolvedType = contentType || file.type
  if (!ALLOWED_TYPES.includes(resolvedType)) {
    throw new Error(`Invalid file type: ${resolvedType}. Allowed types: ${ALLOWED_TYPES.join(', ')}`)
  }
  return resolvedType
}

function buildUploadPath(
  file: File,
  folder: 'pages' | 'thumbnails' | 'featured',
  filePathOverride?: string
): string {
  if (filePathOverride) {
    return sanitizeStoragePath(filePathOverride)
  }

  const sanitizedFileName = file.name
    .replace(/\.\./g, '')
    .replace(/[\/\\]/g, '_')
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .slice(0, 255)

  const timestamp = Date.now()
  const randomSuffix = Math.random().toString(36).substring(2, 9)
  return `${folder}/${timestamp}-${randomSuffix}-${sanitizedFileName}`
}

async function uploadSignedFile(
  client: ReturnType<typeof createClient>,
  bucketName: string,
  signed: { path: string; token: string; signedUrl?: string },
  file: File,
  mimeType: string,
  upsert: boolean
): Promise<void> {
  const storageBucket: any = client.storage.from(bucketName)
  if (typeof storageBucket.uploadToSignedUrl === 'function') {
    const { error: signedError } = await storageBucket.uploadToSignedUrl(
      signed.path,
      signed.token,
      file,
      {
        contentType: mimeType,
        upsert,
      }
    )
    if (signedError) {
      throw new Error(`Failed to upload file: ${signedError.message}`)
    }
    return
  }

  if (!signed.signedUrl) {
    throw new Error('Upload failed: signed upload not supported')
  }

  const uploadResponse = await fetch(signed.signedUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': mimeType,
      'x-upsert': upsert ? 'true' : 'false',
      'cache-control': IMMUTABLE_CACHE_CONTROL,
    },
    body: file,
  })
  if (!uploadResponse.ok) {
    const responseText = await uploadResponse.text().catch(() => '')
    throw new Error(responseText || `Failed to upload file via signed URL (HTTP ${uploadResponse.status})`)
  }
}

function isExpiredSignedUploadError(message: string | undefined): boolean {
  if (!message) return false
  return /InvalidJWT|"exp" claim timestamp check failed|expired/i.test(message)
}

