/**
 * Server-side storage utilities
 * These functions can be used in API routes and server components
 */

export interface UploadResult {
  url: string
  key: string
  size: number
  mimeType: string
}

/**
 * Upload file to bucket (server-side)
 */
export async function uploadToBucketServer(
  buffer: Buffer,
  fileName: string,
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  mimeType: string = 'application/octet-stream'
): Promise<UploadResult> {
  const { uploadToSupabaseStorage } = await import('./supabase-storage')
  const upload = await uploadToSupabaseStorage(buffer, fileName, folder)
  return {
    url: upload.url,
    key: upload.key,
    size: upload.size,
    mimeType,
  }
}

