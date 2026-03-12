/**
 * Server-side storage deletion utilities
 * These functions can be used in API routes and server components
 */

export interface DeleteResult {
  deleted: string[]
  failed: string[]
}

/**
 * Delete file from bucket (server-side)
 */
export async function deleteFromBucketServer(
  fileKey: string,
  bucketName?: string
): Promise<void> {
  const { deleteFromSupabaseStorage } = await import('./supabase-storage')
  await deleteFromSupabaseStorage(fileKey, bucketName)
}

/**
 * Delete multiple files from bucket (server-side)
 */
export async function deleteManyFromBucketServer(
  fileKeys: string[],
  bucketName?: string
): Promise<DeleteResult> {
  const { deleteManyFromSupabaseStorage } = await import('./supabase-storage')
  return await deleteManyFromSupabaseStorage(fileKeys, bucketName)
}
