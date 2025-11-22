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
  const storageProvider = process.env.STORAGE_PROVIDER || 'supabase'
  
  if (storageProvider === 'supabase') {
    const { deleteFromSupabaseStorage } = await import('./supabase-storage')
    await deleteFromSupabaseStorage(fileKey, bucketName)
  } else {
    // For S3/R2, use AWS SDK
    const { S3Client, DeleteObjectCommand } = await import('@aws-sdk/client-s3')
    
    const bucketUrl = process.env.BUCKET_URL
    const actualBucketName = bucketName || process.env.BUCKET_NAME
    const accessKeyId = process.env.BUCKET_ACCESS_KEY_ID
    const secretAccessKey = process.env.BUCKET_SECRET_ACCESS_KEY

    if (!actualBucketName || !accessKeyId || !secretAccessKey) {
      throw new Error('Bucket credentials not configured')
    }

    const s3Client = new S3Client({
      region: 'auto',
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      ...(bucketUrl && !bucketUrl.includes('amazonaws.com') && { endpoint: bucketUrl }),
    })

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: actualBucketName,
        Key: fileKey,
      })
    )
  }
}

/**
 * Delete multiple files from bucket (server-side)
 */
export async function deleteManyFromBucketServer(
  fileKeys: string[],
  bucketName?: string
): Promise<DeleteResult> {
  const storageProvider = process.env.STORAGE_PROVIDER || 'supabase'
  
  if (storageProvider === 'supabase') {
    const { deleteManyFromSupabaseStorage } = await import('./supabase-storage')
    return await deleteManyFromSupabaseStorage(fileKeys, bucketName)
  } else {
    // For S3/R2, delete individually
    const deleted: string[] = []
    const failed: string[] = []
    
    for (const key of fileKeys) {
      try {
        await deleteFromBucketServer(key, bucketName)
        deleted.push(key)
      } catch (error) {
        failed.push(key)
      }
    }
    
    return { deleted, failed }
  }
}
