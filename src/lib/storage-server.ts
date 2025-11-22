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
  const bucketProvider = process.env.STORAGE_PROVIDER || 'r2'
  const bucketUrl = process.env.BUCKET_URL
  const bucketName = process.env.BUCKET_NAME
  const accessKeyId = process.env.BUCKET_ACCESS_KEY_ID
  const secretAccessKey = process.env.BUCKET_SECRET_ACCESS_KEY

  if (!bucketUrl || !bucketName) {
    throw new Error('Bucket not configured. Set BUCKET_URL and BUCKET_NAME in .env')
  }

  // Generate unique file key
  const timestamp = Date.now()
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_')
  const key = `${folder}/${timestamp}-${sanitizedFileName}`

  // Validate credentials
  if (!accessKeyId || !secretAccessKey) {
    throw new Error('Missing bucket credentials. Set BUCKET_ACCESS_KEY_ID and BUCKET_SECRET_ACCESS_KEY in .env')
  }

  // Configure S3 client based on provider
  let endpoint: string
  let region: string
  let forcePathStyle: boolean = false

  if (bucketProvider === 'r2' || bucketProvider === 'cloudflare') {
    // For R2, the API endpoint format is: https://<account-id>.r2.cloudflarestorage.com
    // If BUCKET_URL is a public URL (r2.dev), we need to convert it to the API endpoint
    if (bucketUrl.includes('r2.dev')) {
      // Try to use CLOUDFLARE_ACCOUNT_ID if available
      const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
      if (accountId) {
        endpoint = `https://${accountId}.r2.cloudflarestorage.com`
      } else {
        // Fallback: try to construct from bucket name (may not work)
        // This is a best-effort approach - CLOUDFLARE_ACCOUNT_ID should be set
        endpoint = `https://${bucketName}.r2.cloudflarestorage.com`
      }
    } else {
      // BUCKET_URL should already be the API endpoint
      endpoint = bucketUrl
    }
    region = 'auto'
    // R2 typically doesn't need forcePathStyle, but set it for custom endpoints
    forcePathStyle = !bucketUrl.includes('cloudflarestorage.com') && !bucketUrl.includes('r2.dev')
  } else if (bucketProvider === 's3') {
    endpoint = bucketUrl
    region = process.env.AWS_REGION || 'us-east-1'
    forcePathStyle = false
  } else {
    // Generic S3-compatible storage
    endpoint = bucketUrl
    region = 'auto'
    forcePathStyle = true
  }

  const s3ClientConfig: any = {
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  }

  // Set endpoint for non-standard S3 (R2, S3-compatible)
  if (bucketProvider !== 's3' || !bucketUrl.includes('amazonaws.com')) {
    s3ClientConfig.endpoint = endpoint
  }

  // Set forcePathStyle for S3-compatible services that need it
  if (forcePathStyle) {
    s3ClientConfig.forcePathStyle = true
  }

  // Dynamically import AWS SDK to avoid module resolution issues
  let S3Client: any
  let PutObjectCommand: any
  
  try {
    const sdk = await import('@aws-sdk/client-s3')
    S3Client = sdk.S3Client
    PutObjectCommand = sdk.PutObjectCommand
    
    if (!S3Client || !PutObjectCommand) {
      throw new Error('AWS SDK modules not available. Please run: npm install @aws-sdk/client-s3')
    }
  } catch (error: any) {
    if (error.code === 'MODULE_NOT_FOUND' || error.message.includes('Cannot find module')) {
      throw new Error('@aws-sdk/client-s3 is not installed. Please run: npm install @aws-sdk/client-s3')
    }
    throw error
  }
  
  const s3Client = new S3Client(s3ClientConfig)

  // Upload to bucket
  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  // Return public URL
  const url = getBucketUrl(key, bucketUrl, bucketName)

  return {
    url,
    key,
    size: buffer.length,
    mimeType,
  }
}

function getBucketUrl(key: string, bucketUrl: string, bucketName: string): string {
  if (bucketUrl?.includes('r2.dev')) {
    return `https://${bucketName}.r2.dev/${key}`
  } else if (bucketUrl?.includes('cloudflare')) {
    return `${bucketUrl}/${key}`
  } else if (bucketUrl?.includes('s3.') || bucketUrl?.includes('amazonaws.com')) {
    const region = process.env.AWS_REGION || 'us-east-1'
    return `https://${bucketName}.s3.${region}.amazonaws.com/${key}`
  } else {
    return `${bucketUrl}/${key}`
  }
}

