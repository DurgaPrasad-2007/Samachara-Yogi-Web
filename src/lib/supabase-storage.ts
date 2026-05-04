/**
 * Cloudflare R2 Storage Client Integration
 * Handles all file storage via S3-compatible R2.
 * Supabase is used only for database operations.
 */

import { S3Client, PutObjectCommand, DeleteObjectCommand, DeleteObjectsCommand, ListObjectsV2Command } from '@aws-sdk/client-s3'

// --- Cloudflare R2 Client ---
let s3Client: S3Client | null = null
function getS3Client(): S3Client {
  if (s3Client) return s3Client
  const accountId = process.env.R2_ACCOUNT_ID
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('Missing R2 configuration. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in .env')
  }
  s3Client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  })
  return s3Client
}

export interface UploadResult {
  url: string
  key: string
  size: number
  mimeType: string
}

const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable'

/**
 * Upload file to Cloudflare R2
 */
export async function uploadToSupabaseStorage(
  buffer: Buffer,
  fileName: string,
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  bucketName: string = 'samachara-yogi-media', // default R2 bucket
  filePathOverride?: string,
  options?: { upsert?: boolean; contentType?: string }
): Promise<UploadResult> {
  const client = getS3Client()

  const maxSize = 50 * 1024 * 1024
  if (buffer.length > maxSize) {
    throw new Error('File size exceeds maximum limit of 50MB')
  }

  const sanitizedFileName = fileName
    .replace(/\.\./g, '')
    .replace(/[\/\\]/g, '_')
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .slice(0, 255)

  const timestamp = Date.now()
  const randomSuffix = Math.random().toString(36).substring(2, 9)
  const filePath = filePathOverride
    ? sanitizeStoragePath(filePathOverride)
    : `${folder}/${timestamp}-${randomSuffix}-${sanitizedFileName}`

  const mimeType = options?.contentType || getMimeType(fileName)
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
  if (!allowedTypes.includes(mimeType)) {
    throw new Error(`Invalid file type: ${mimeType}. Allowed types: ${allowedTypes.join(', ')}`)
  }

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: filePath,
    Body: buffer,
    ContentType: mimeType,
    CacheControl: IMMUTABLE_CACHE_CONTROL,
  })

  await client.send(command)

  const r2PublicUrl = process.env.NEXT_PUBLIC_R2_URL
  if (!r2PublicUrl) throw new Error('NEXT_PUBLIC_R2_URL not configured')

  return {
    url: `${r2PublicUrl}/${filePath}`,
    key: filePath,
    size: buffer.length,
    mimeType,
  }
}

/**
 * Delete file from Cloudflare R2
 */
export async function deleteFromSupabaseStorage(
  filePath: string,
  bucketName: string = 'samachara-yogi-media'
): Promise<void> {
  const client = getS3Client()
  if (filePath.includes('..') || filePath.startsWith('/') || filePath.includes('\\')) {
    throw new Error('Invalid file path: path traversal detected')
  }
  const command = new DeleteObjectCommand({ Bucket: bucketName, Key: filePath })
  await client.send(command)
}

/**
 * Delete multiple files from Cloudflare R2
 */
export async function deleteManyFromSupabaseStorage(
  filePaths: string[],
  bucketName: string = 'samachara-yogi-media'
): Promise<{ deleted: string[]; failed: string[] }> {
  if (filePaths.length === 0) return { deleted: [], failed: [] }
  const client = getS3Client()
  
  const validPaths = filePaths.filter(p => !(p.includes('..') || p.startsWith('/') || p.includes('\\')))
  if (validPaths.length !== filePaths.length) {
    throw new Error('Invalid file paths detected')
  }

  const batchSize = 1000 // S3 allows up to 1000 in DeleteObjects
  const deleted: string[] = []
  const failed: string[] = []

  for (let i = 0; i < validPaths.length; i += batchSize) {
    const batch = validPaths.slice(i, i + batchSize)
    try {
      const command = new DeleteObjectsCommand({
        Bucket: bucketName,
        Delete: { Objects: batch.map(Key => ({ Key })) }
      })
      const result = await client.send(command)
      if (result.Deleted) {
        deleted.push(...result.Deleted.map(d => d.Key!).filter(Boolean))
      }
      if (result.Errors) {
        failed.push(...result.Errors.map(e => e.Key!).filter(Boolean))
      }
    } catch (e) {
      failed.push(...batch)
    }
  }

  return { deleted, failed }
}

/**
 * Get public URL for a file
 */
export function getSupabaseStorageUrl(
  filePath: string,
  bucketName: string = 'samachara-yogi-media'
): string {
  const r2PublicUrl = process.env.NEXT_PUBLIC_R2_URL
  if (!r2PublicUrl) return ''
  return `${r2PublicUrl}/${filePath}`
}

/**
 * List files in a folder
 */
export async function listSupabaseStorageFiles(
  folder: string,
  bucketName: string = 'samachara-yogi-media',
  limit: number = 100
): Promise<Array<{ name: string; size: number; updated_at: string }>> {
  const client = getS3Client()
  const command = new ListObjectsV2Command({
    Bucket: bucketName,
    Prefix: folder,
    MaxKeys: limit,
  })
  const response = await client.send(command)
  
  return (response.Contents || []).map(file => ({
    name: file.Key!.split('/').pop() || '',
    size: file.Size || 0,
    updated_at: file.LastModified?.toISOString() || new Date().toISOString(),
  }))
}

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
