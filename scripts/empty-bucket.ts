/**
 * Script to empty/wipe out the storage bucket
 * Run with: npx tsx scripts/empty-bucket.ts
 * 
 * WARNING: This will permanently delete ALL files in the bucket!
 */

import { readFileSync } from 'fs'
import { resolve } from 'path'

// Load environment variables from .env file
function loadEnv() {
  try {
    const envPath = resolve(process.cwd(), '.env')
    const envFile = readFileSync(envPath, 'utf-8')
    const envLines = envFile.split('\n')
    
    for (const line of envLines) {
      const trimmed = line.trim()
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=')
        if (key && valueParts.length > 0) {
          const value = valueParts.join('=').replace(/^["']|["']$/g, '')
          process.env[key.trim()] = value.trim()
        }
      }
    }
  } catch (error) {
    console.warn('⚠️  Could not load .env file, using system environment variables')
  }
}

loadEnv()

async function emptyBucket() {
  console.log('🚨 WARNING: This will delete ALL files in the bucket!')
  console.log('Starting bucket cleanup...\n')

  const bucketProvider = process.env.STORAGE_PROVIDER || 'r2'
  const bucketUrl = process.env.BUCKET_URL
  const bucketName = process.env.BUCKET_NAME
  const accessKeyId = process.env.BUCKET_ACCESS_KEY_ID
  const secretAccessKey = process.env.BUCKET_SECRET_ACCESS_KEY

  if (!bucketUrl || !bucketName) {
    console.error('❌ Error: Bucket not configured. Set BUCKET_URL and BUCKET_NAME in .env')
    process.exit(1)
  }

  if (!accessKeyId || !secretAccessKey) {
    console.error('❌ Error: Missing credentials. Set BUCKET_ACCESS_KEY_ID and BUCKET_SECRET_ACCESS_KEY in .env')
    process.exit(1)
  }

  // Configure S3 client based on provider
  let endpoint: string
  let region: string

  if (bucketProvider === 'r2' || bucketProvider === 'cloudflare') {
    endpoint = bucketUrl.includes('r2.dev')
      ? `https://${bucketName}.r2.cloudflarestorage.com`
      : bucketUrl
    region = 'auto'
  } else if (bucketProvider === 's3') {
    endpoint = bucketUrl
    region = process.env.AWS_REGION || 'us-east-1'
  } else {
    endpoint = bucketUrl
    region = 'auto'
  }

  // Dynamically import AWS SDK
  const { S3Client, ListObjectsV2Command, DeleteObjectsCommand } = await import('@aws-sdk/client-s3')

  const s3Client = new S3Client({
    region,
    endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  })

  try {
    let continuationToken: string | undefined
    let totalDeleted = 0
    let totalSize = 0

    console.log(`📦 Bucket: ${bucketName}`)
    console.log(`🔗 Endpoint: ${endpoint}`)
    console.log(`📋 Provider: ${bucketProvider}\n`)

    // List and delete all objects
    do {
      // List objects
      const listCommand = new ListObjectsV2Command({
        Bucket: bucketName,
        ContinuationToken: continuationToken,
      })

      const listResponse = await s3Client.send(listCommand)

      if (!listResponse.Contents || listResponse.Contents.length === 0) {
        if (totalDeleted === 0) {
          console.log('✅ Bucket is already empty!')
        }
        break
      }

      // Prepare objects for deletion
      const objectsToDelete = listResponse.Contents.map(obj => ({
        Key: obj.Key!,
      }))

      // Calculate total size
      const batchSize = listResponse.Contents.reduce((sum, obj) => sum + (obj.Size || 0), 0)
      totalSize += batchSize

      console.log(`📄 Found ${objectsToDelete.length} objects (${formatBytes(batchSize)})`)

      // Delete objects in batches (max 1000 per request)
      for (let i = 0; i < objectsToDelete.length; i += 1000) {
        const batch = objectsToDelete.slice(i, i + 1000)
        
        const deleteCommand = new DeleteObjectsCommand({
          Bucket: bucketName,
          Delete: {
            Objects: batch,
            Quiet: false,
          },
        })

        const deleteResponse = await s3Client.send(deleteCommand)
        
        if (deleteResponse.Deleted) {
          totalDeleted += deleteResponse.Deleted.length
          console.log(`  ✓ Deleted ${deleteResponse.Deleted.length} objects`)
        }

        if (deleteResponse.Errors && deleteResponse.Errors.length > 0) {
          console.error('  ❌ Errors during deletion:')
          deleteResponse.Errors.forEach(error => {
            console.error(`    - ${error.Key}: ${error.Message}`)
          })
        }
      }

      continuationToken = listResponse.NextContinuationToken
    } while (continuationToken)

    console.log('\n' + '='.repeat(50))
    console.log(`✅ Successfully emptied bucket!`)
    console.log(`📊 Total objects deleted: ${totalDeleted}`)
    console.log(`💾 Total size freed: ${formatBytes(totalSize)}`)
    console.log('='.repeat(50))

  } catch (error: any) {
    console.error('\n❌ Error emptying bucket:', error.message)
    if (error.$metadata) {
      console.error('   Request ID:', error.$metadata.requestId)
    }
    process.exit(1)
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

// Run the script
emptyBucket()
  .then(() => {
    console.log('\n✨ Done!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Fatal error:', error)
    process.exit(1)
  })

