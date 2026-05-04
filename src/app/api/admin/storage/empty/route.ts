import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { deleteManyFromSupabaseStorage, listSupabaseStorageFiles } from '@/lib/supabase-storage'

const R2_BUCKET = 'samachara-yogi-media'

/**
 * Empty R2 bucket — deletes all files referenced in DB then any orphans
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })

    let deletedFromBucket = 0
    const errors: string[] = []

    const body = await request.json().catch(() => ({}))
    const deleteOrphans = body?.deleteOrphans === true

    // Collect all known keys from DB
    const pages = await prisma.page.findMany({ select: { bucketKey: true, thumbnailKey: true } })
    const magazines = await prisma.magazineIssue.findMany({ select: { featuredImageKey: true } })

    const keys: string[] = []
    pages.forEach(p => {
      if (p.bucketKey) keys.push(p.bucketKey)
      if (p.thumbnailKey) keys.push(p.thumbnailKey)
    })
    magazines.forEach(m => { if (m.featuredImageKey) keys.push(m.featuredImageKey) })

    if (keys.length > 0) {
      const result = await deleteManyFromSupabaseStorage(keys, R2_BUCKET)
      deletedFromBucket += result.deleted.length
      if (result.failed.length > 0) errors.push(`Failed to delete ${result.failed.length} referenced files`)
    }

    // List & delete any orphaned files in R2
    for (const folder of ['pages', 'thumbnails', 'featured']) {
      try {
        const files = await listSupabaseStorageFiles(folder, R2_BUCKET, 1000)
        const orphanKeys = files.map(f => `${folder}/${f.name}`)
        if (orphanKeys.length > 0) {
          const result = await deleteManyFromSupabaseStorage(orphanKeys, R2_BUCKET)
          deletedFromBucket += result.deleted.length
        }
      } catch (e: any) {
        errors.push(`Failed to list ${folder}: ${e.message}`)
      }
    }

    if (deleteOrphans) {
      await prisma.page.deleteMany({ where: { issueId: null, magazineIssueId: null } })
    }

    return NextResponse.json({
      success: true,
      message: 'Bucket emptied successfully',
      stats: { deletedFromBucket, errors: errors.length > 0 ? errors : undefined },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to empty bucket' }, { status: 500 })
  }
}
