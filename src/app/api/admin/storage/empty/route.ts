import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { deleteFromBucket } from '@/lib/storage'

/**
 * Empty/wipe out the storage bucket
 * WARNING: This will permanently delete ALL files in the bucket!
 * 
 * This endpoint deletes all files that are referenced in the database,
 * then uses the S3 API to list and delete any remaining files.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user has admin role
    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    let deletedFromDb = 0
    let deletedFromBucket = 0
    const errors: string[] = []

    // Get all pages with bucket keys
    const pages = await prisma.page.findMany({
      select: {
        bucketKey: true,
        thumbnailKey: true,
      },
    })

    // Get all magazine issues with featured image keys
    const magazines = await prisma.magazineIssue.findMany({
      select: {
        featuredImageKey: true,
      },
    })

    // Delete all files referenced in database
    for (const page of pages) {
      try {
        if (page.bucketKey) {
          await deleteFromBucket(page.bucketKey)
          deletedFromBucket++
        }
        if (page.thumbnailKey) {
          await deleteFromBucket(page.thumbnailKey)
          deletedFromBucket++
        }
      } catch (error: any) {
        errors.push(`Failed to delete ${page.bucketKey || page.thumbnailKey}: ${error.message}`)
      }
    }

    for (const magazine of magazines) {
      try {
        if (magazine.featuredImageKey) {
          await deleteFromBucket(magazine.featuredImageKey)
          deletedFromBucket++
        }
      } catch (error: any) {
        errors.push(`Failed to delete ${magazine.featuredImageKey}: ${error.message}`)
      }
    }

    // Now use S3 API to list and delete any remaining files
    const bucketProvider = process.env.STORAGE_PROVIDER || 'r2'
    const bucketUrl = process.env.BUCKET_URL
    const bucketName = process.env.BUCKET_NAME
    const accessKeyId = process.env.BUCKET_ACCESS_KEY_ID
    const secretAccessKey = process.env.BUCKET_SECRET_ACCESS_KEY

    if (bucketUrl && bucketName && accessKeyId && secretAccessKey) {
      try {
        // Use the exact same pattern as delete route
        const { S3Client, ListObjectsV2Command, DeleteObjectsCommand } = await import('@aws-sdk/client-s3')
        
        const endpoint = bucketProvider === 'r2' || bucketProvider === 'cloudflare'
          ? `https://${bucketName}.r2.cloudflarestorage.com`
          : bucketUrl

        const s3Client = new S3Client({
          region: 'auto',
          endpoint,
          credentials: {
            accessKeyId,
            secretAccessKey,
          },
        })

        let continuationToken: string | undefined
        let totalListed = 0

        // List and delete all remaining objects
        do {
          const listCommand = new ListObjectsV2Command({
            Bucket: bucketName,
            ContinuationToken: continuationToken,
          })

          const listResponse = await s3Client.send(listCommand)

          if (!listResponse.Contents || listResponse.Contents.length === 0) {
            break
          }

          totalListed += listResponse.Contents.length

          // Delete in batches
          for (let i = 0; i < listResponse.Contents.length; i += 1000) {
            const batch = listResponse.Contents.slice(i, i + 1000).map(obj => ({
              Key: obj.Key!,
            }))
            
            const deleteCommand = new DeleteObjectsCommand({
              Bucket: bucketName,
              Delete: {
                Objects: batch,
                Quiet: false,
              },
            })

            const deleteResponse = await s3Client.send(deleteCommand)
            
            if (deleteResponse.Deleted) {
              deletedFromBucket += deleteResponse.Deleted.length
            }

            if (deleteResponse.Errors && deleteResponse.Errors.length > 0) {
              deleteResponse.Errors.forEach(error => {
                errors.push(`${error.Key}: ${error.Message}`)
              })
            }
          }

          continuationToken = listResponse.NextContinuationToken
        } while (continuationToken)
      } catch (error: any) {
        errors.push(`S3 list/delete failed: ${error.message}`)
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Bucket emptied successfully',
      stats: {
        deletedFromBucket,
        errors: errors.length > 0 ? errors : undefined,
      },
    })
  } catch (error: any) {
    // Error emptying bucket
    return NextResponse.json(
      { error: error.message || 'Failed to empty bucket' },
      { status: 500 }
    )
  }
}

