import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { deleteManyFromSupabaseStorage, getSupabaseAdminClient } from '@/lib/supabase-storage'
import { getSupabaseCroppedBucket, getSupabasePagesBucket } from '@/lib/supabase-buckets'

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

    let deletedFromBucket = 0
    const errors: string[] = []
    const bucketName = getSupabasePagesBucket()
    const croppedBucket = getSupabaseCroppedBucket()
    const adminClient = getSupabaseAdminClient()

    const body = await request.json().catch(() => ({}))
    const deleteOrphans = body?.deleteOrphans === true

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

    const keys: string[] = []
    pages.forEach(page => {
      if (page.bucketKey) keys.push(page.bucketKey)
      if (page.thumbnailKey) keys.push(page.thumbnailKey)
    })
    magazines.forEach(magazine => {
      if (magazine.featuredImageKey) keys.push(magazine.featuredImageKey)
    })

    if (keys.length > 0) {
      const result = await deleteManyFromSupabaseStorage(keys, bucketName)
      deletedFromBucket += result.deleted.length
      if (result.failed.length > 0) {
        errors.push(`Failed to delete ${result.failed.length} referenced files`)
      }
    }

    // Best-effort: list and delete remaining files in the bucket
    const listAllFiles = async (bucket: string, prefix: string = ''): Promise<string[]> => {
      const { data, error } = await adminClient.storage
        .from(bucket)
        .list(prefix, { limit: 1000 })
      if (error) {
        errors.push(`Failed to list ${prefix || '/'}: ${error.message}`)
        return []
      }
      const files: string[] = []
      for (const item of data || []) {
        const path = prefix ? `${prefix}/${item.name}` : item.name
        if (item.metadata) {
          files.push(path)
        } else {
          const nested = await listAllFiles(bucket, path)
          files.push(...nested)
        }
      }
      return files
    }

    const remaining = await listAllFiles(bucketName)
    if (remaining.length > 0) {
      const result = await deleteManyFromSupabaseStorage(remaining, bucketName)
      deletedFromBucket += result.deleted.length
      if (result.failed.length > 0) {
        errors.push(`Failed to delete ${result.failed.length} remaining files`)
      }
    }

    if (croppedBucket !== bucketName) {
      const croppedFiles = await listAllFiles(croppedBucket)
      if (croppedFiles.length > 0) {
        const result = await deleteManyFromSupabaseStorage(croppedFiles, croppedBucket)
        deletedFromBucket += result.deleted.length
        if (result.failed.length > 0) {
          errors.push(`Failed to delete ${result.failed.length} cropped files`)
        }
      }
    }

    if (deleteOrphans) {
      await prisma.page.deleteMany({
        where: {
          issueId: null,
          magazineIssueId: null,
        },
      })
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

