/**
 * Client-side R2 Storage Upload (Server-side passthrough)
 * Uploads files to server, which then uploads to R2.
 * Avoids CORS issues and is more secure.
 */

const R2_BUCKET = 'samachara-yogi-media'
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
const MAX_FILE_SIZE = 50 * 1024 * 1024
const CACHE_CONTROL = 'public, max-age=31536000, immutable'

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

// ─── Upload a single file via server ──────────────────────────────────────
async function uploadFileViaServer(
  file: File,
  folder: 'pages' | 'thumbnails' | 'featured'
): Promise<ClientUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)

  const res = await fetch('/api/storage/upload', {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(error.error || error.message || `Upload failed (HTTP ${res.status})`)
  }

  return await res.json()
}

// ─── Public API: Upload a single file ────────────────────────────────────────
export async function uploadFileToSupabase(
  file: File,
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  _bucketName?: string, // Ignored — always uses R2
  filePathOverride?: string,
  options?: { upsert?: boolean; contentType?: string }
): Promise<ClientUploadResult> {
  return uploadFileViaServer(file, folder)
}

// ─── Public API: Upload multiple files ───────────────────────────────────────
export async function uploadFilesToSupabase(
  files: File[],
  folder: 'pages' | 'thumbnails' | 'featured' = 'pages',
  _bucketName?: string,
  onProgress?: (uploaded: number, total: number) => void
): Promise<ClientUploadResult[]> {
  return uploadFilesToSupabaseBatch(
    files.map(file => ({ file, folder, contentType: file.type, upsert: false })),
    R2_BUCKET,
    onProgress
  )
}

export async function uploadFilesToSupabaseBatch(
  items: BatchUploadItem[],
  _bucketName: string, // Ignored — always uses R2
  onProgress?: (uploaded: number, total: number) => void,
  options?: { concurrency?: number; batchSize?: number },
  onItemDone?: (index: number, result: ClientUploadResult) => void | Promise<void>
): Promise<ClientUploadResult[]> {
  if (!items.length) return []

  const concurrency = Math.max(1, options?.concurrency ?? 6)
  let completed = 0
  const results: ClientUploadResult[] = new Array(items.length)

  // Upload concurrently
  let nextIndex = 0
  const runWorker = async () => {
    while (true) {
      const index = nextIndex
      if (index >= items.length) return
      nextIndex++

      const item = items[index]
      const folder = item.folder ?? 'pages'

      try {
        results[index] = await uploadFileViaServer(item.file, folder)
        await onItemDone?.(index, results[index])
        completed++
        onProgress?.(completed, items.length)
      } catch (error) {
        completed++
        onProgress?.(completed, items.length)
        throw error
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker())
  )

  return results
}
