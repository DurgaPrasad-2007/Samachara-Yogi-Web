/**
 * Cloud Storage Service
 * Supports S3, Cloudflare R2, and other S3-compatible storage
 */

export interface UploadResult {
  url: string
  key: string
  size: number
  mimeType: string
}

/**
 * Upload file to cloud storage bucket
 * This is a client-side helper that calls the server API
 */
export async function uploadToBucket(
  file: File | Buffer,
  fileName: string,
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages'
): Promise<UploadResult> {
  // Convert file to FormData
  const formData = new FormData()
  
  if (file instanceof File) {
    formData.append('file', file)
  } else {
    // Convert Buffer to Blob
    const blob = new Blob([new Uint8Array(file)])
    formData.append('file', blob, fileName)
  }
  
  formData.append('folder', folder)

  const response = await fetch('/api/storage/upload', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to upload to bucket')
  }

  return await response.json()
}

/**
 * Delete file from bucket
 */
export async function deleteFromBucket(key: string): Promise<void> {
  const response = await fetch('/api/storage/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  })

  if (!response.ok) {
    throw new Error('Failed to delete file from bucket')
  }
}
