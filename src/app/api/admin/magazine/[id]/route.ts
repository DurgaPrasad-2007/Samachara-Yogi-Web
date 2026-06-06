import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
// revalidates /, /magazine listing, and the specific magazine detail page
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Language, IssueStatus } from '@prisma/client'
import { uploadToSupabaseStorage, deleteFromSupabaseStorage, deleteManyFromSupabaseStorage } from '@/lib/supabase-storage'
import { withPrismaRetry } from '@/lib/prisma-helper'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const resolvedParams = await Promise.resolve(params)
    const issue = await withPrismaRetry(() =>
      prisma.magazineIssue.findUnique({
        where: { id: resolvedParams.id },
        include: {
          pages: {
            orderBy: { pageNumber: 'asc' },
            select: {
              id: true,
              pageNumber: true,
              imageUrl: true,
              thumbnailUrl: true,
              fileName: true,
              bucketKey: true,
              thumbnailKey: true,
            },
          },
        },
      })
    )

    if (!issue) {
      return NextResponse.json(
        { error: 'Issue not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ issue })
  } catch (error: any) {
    console.error('Error fetching magazine issue:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch issue',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const resolvedParams = await Promise.resolve(params)
    const formData = await request.formData()
    
    const month = parseInt(formData.get('month') as string)
    const year = parseInt(formData.get('year') as string)
    const title = formData.get('title') as string
    const issueNumber = formData.get('issueNumber') as string | null
    const volume = formData.get('volume') as string | null
    const language = formData.get('language') as Language
    const status = formData.get('status') as IssueStatus
    const featuredImageFile = formData.get('featuredImage') as File | null
    const replacePages = formData.get('replacePages') === 'true'

    if (!month || !year || !title || !language) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (month < 1 || month > 12) {
      return NextResponse.json(
        { error: 'Invalid month' },
        { status: 400 }
      )
    }

    // Check if issue exists
    const existingIssue = await withPrismaRetry(() =>
      prisma.magazineIssue.findUnique({
        where: { id: resolvedParams.id },
      include: {
        pages: true,
      },
      })
    )

    if (!existingIssue) {
      return NextResponse.json(
        { error: 'Issue not found' },
        { status: 404 }
      )
    }

    // Check for unique constraint violation (month + year + language) excluding current issue
    const conflictingIssue = await withPrismaRetry(() =>
      prisma.magazineIssue.findFirst({
        where: {
          month,
          year,
          language,
          id: { not: resolvedParams.id },
        },
      })
    )

    if (conflictingIssue) {
      return NextResponse.json(
        { error: 'An issue already exists for this month, year, and language' },
        { status: 400 }
      )
    }

    // Handle featured image replacement
    let featuredImageUrl = existingIssue.featuredImage
    let featuredImageKey = existingIssue.featuredImageKey
    let featuredImageMimeType = existingIssue.featuredImageMimeType
    
    if (featuredImageFile && featuredImageFile.size > 0) {
      // Delete old featured image from Supabase Storage
      if (existingIssue.featuredImageKey) {
        try {
          await deleteFromSupabaseStorage(existingIssue.featuredImageKey, 'samachara-yogi-media')
        } catch (error: any) {
          // Failed to delete old featured image
        }
      }

      // Upload new featured image
      const featuredBytes = await featuredImageFile.arrayBuffer()
      const featuredBuffer = Buffer.from(featuredBytes)
      const featuredResult = await uploadToSupabaseStorage(
        featuredBuffer,
        featuredImageFile.name,
        'featured',
        'samachara-yogi-media'
      )
      featuredImageUrl = featuredResult.url
      featuredImageKey = featuredResult.key
      featuredImageMimeType = featuredResult.mimeType
    }

    // Handle page replacement if requested
    let newPages: any[] = []
    if (replacePages) {
      const pageFiles = formData.getAll('pages') as File[]
      
      if (pageFiles.length === 0) {
        return NextResponse.json(
          { error: 'At least one page is required when replacing pages' },
          { status: 400 }
        )
      }

      // Delete old pages from bucket
      const keysToDelete: string[] = []
      existingIssue.pages.forEach(page => {
        if (page.bucketKey) keysToDelete.push(page.bucketKey)
        if (page.thumbnailKey) keysToDelete.push(page.thumbnailKey)
      })

      if (keysToDelete.length > 0) {
        const { failed } = await deleteManyFromSupabaseStorage(keysToDelete, 'samachara-yogi-media')
        if (failed.length > 0) {
          // Some files failed to delete from storage
        }
      }

      // Delete old page records
      await withPrismaRetry(() =>
        prisma.page.deleteMany({
          where: { magazineIssueId: resolvedParams.id },
        })
      )

      // Upload new page files
      for (let index = 0; index < pageFiles.length; index++) {
        const file = pageFiles[index]
        const isPdf = file.type === 'application/pdf'
        
        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)
        
        const uploadResult = await uploadToSupabaseStorage(
          buffer,
          file.name,
          'pages',
          'samachara-yogi-media'
        )
        
        let thumbnailResult = null
        if (!isPdf) {
          try {
            thumbnailResult = await uploadToSupabaseStorage(
              buffer,
              `thumb-${file.name}`,
              'thumbnails',
              'samachara-yogi-media'
            )
          } catch (error) {
            // Thumbnail upload failed - continue without thumbnail
          }
        }
        
        newPages.push({
          pageNumber: index + 1,
          imageUrl: uploadResult.url,
          thumbnailUrl: thumbnailResult?.url || null,
          pdfUrl: isPdf ? uploadResult.url : null,
          fileMimeType: uploadResult.mimeType,
          fileName: file.name,
          bucketKey: uploadResult.key,
          thumbnailKey: thumbnailResult?.key || null,
        })
      }
    }

    // Update the issue
    const updateData: any = {
      month,
      year,
      title,
      issueNumber: issueNumber || null,
      volume: volume || null,
      featuredImage: featuredImageUrl,
      featuredImageKey,
      featuredImageMimeType,
      language,
      status: status || 'DRAFT',
      publishedAt: status === 'PUBLISHED' && existingIssue.status !== 'PUBLISHED' ? new Date() : existingIssue.publishedAt,
      publishedBy: status === 'PUBLISHED' && existingIssue.status !== 'PUBLISHED' ? user.userId : existingIssue.publishedBy,
    }

    const issue = await withPrismaRetry(() =>
      prisma.magazineIssue.update({
        where: { id: resolvedParams.id },
        data: updateData,
        include: {
          pages: true,
        },
      })
    )

    // Create new pages separately if replacing pages
    if (replacePages && newPages.length > 0) {
      await withPrismaRetry(() =>
        prisma.page.createMany({
          data: newPages.map(page => ({
            ...page,
            magazineIssueId: resolvedParams.id,
          })),
        })
      )
    }

    // Update upload batch record
    if (replacePages) {
      await withPrismaRetry(() =>
        prisma.uploadBatch.upsert({
          where: { magazineIssueId: resolvedParams.id },
          update: {
            fileName: `${title}-${year}-${month}`,
            fileSize: newPages.reduce((sum, p) => sum + (p.fileSize || 0), 0) + (featuredImageFile?.size || 0),
            status: 'COMPLETED',
            updatedAt: new Date(),
          },
          create: {
            magazineIssueId: issue.id,
            uploadedBy: user.userId,
            fileName: `${title}-${year}-${month}`,
            fileSize: newPages.reduce((sum, p) => sum + (p.fileSize || 0), 0) + (featuredImageFile?.size || 0),
            fileType: 'magazine',
            status: 'COMPLETED',
          },
        })
      )
    }

    // Audit log
    await withPrismaRetry(() =>
      prisma.auditLog.create({
        data: {
          userId: user.userId,
          action: 'MAGAZINE_UPDATED',
          resource: 'magazine',
          resourceId: issue.id,
          ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          metadata: {
            replacedPages: replacePages,
            replacedFeaturedImage: !!featuredImageFile,
            pageCount: newPages.length || existingIssue.pages.length,
          },
        },
      })
    )

    // Invalidate caches
    revalidatePath('/', 'layout')
    revalidatePath('/magazine', 'page')
    revalidatePath(`/magazine/${issue.id}`, 'page')

    return NextResponse.json({
      success: true,
      issue: {
        id: issue.id,
        title: issue.title,
        month: issue.month,
        year: issue.year,
        pages: issue.pages.length,
      },
    })
  } catch (error: any) {
    // Magazine update error
    return NextResponse.json(
      { 
        error: 'Failed to update magazine',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const resolvedParams = await Promise.resolve(params)
    const body = await request.json()
    const mode = body.mode as 'archive' | 'hardDelete'

    if (!mode || !['archive', 'hardDelete'].includes(mode)) {
      return NextResponse.json(
        { error: 'Invalid mode. Must be "archive" or "hardDelete"' },
        { status: 400 }
      )
    }

    const issue = await withPrismaRetry(() =>
      prisma.magazineIssue.findUnique({
        where: { id: resolvedParams.id },
      include: {
        pages: true,
      },
      })
    )

    if (!issue) {
      return NextResponse.json(
        { error: 'Issue not found' },
        { status: 404 }
      )
    }

    if (mode === 'archive') {
      // Archive: just update status
      await withPrismaRetry(() =>
        prisma.magazineIssue.update({
          where: { id: resolvedParams.id },
        data: {
          status: 'ARCHIVED',
          archivedAt: new Date(),
          archivedBy: user.userId,
        },
        })
      )

      await withPrismaRetry(() =>
        prisma.auditLog.create({
          data: {
            userId: user.userId,
            action: 'MAGAZINE_ARCHIVED',
            resource: 'magazine',
            resourceId: issue.id,
            ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
          },
        })
      )

      // Invalidate home page cache so it shows updated magazine list
      revalidatePath('/', 'layout')
      revalidatePath('/magazine', 'page')
      revalidatePath(`/magazine/${issue.id}`, 'page')

      return NextResponse.json({
        success: true,
        message: 'Issue archived successfully',
      })
    } else {
      // Hard delete: delete from bucket and database
      const keysToDelete: string[] = []
      issue.pages.forEach(page => {
        if (page.bucketKey) keysToDelete.push(page.bucketKey)
        if (page.thumbnailKey) keysToDelete.push(page.thumbnailKey)
      })
      
      // Add featured image key
      if (issue.featuredImageKey) {
        keysToDelete.push(issue.featuredImageKey)
      }

      // Delete files from bucket
      if (keysToDelete.length > 0) {
        const { deleted, failed } = await deleteManyFromSupabaseStorage(keysToDelete, 'samachara-yogi-media')
        // Files deleted
      }

      // Delete from database (cascade will handle pages, bookmarks, etc.)
      await withPrismaRetry(() =>
        prisma.magazineIssue.delete({
          where: { id: resolvedParams.id },
        })
      )

      await withPrismaRetry(() =>
        prisma.auditLog.create({
          data: {
            userId: user.userId,
            action: 'MAGAZINE_DELETED',
            resource: 'magazine',
            resourceId: issue.id,
            ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
            metadata: {
              filesDeleted: keysToDelete.length,
            },
          },
        })
      )

      // Invalidate home page cache so it shows updated magazine list
      revalidatePath('/', 'layout')
      revalidatePath('/magazine', 'page')
      revalidatePath(`/magazine/${issue.id}`, 'page')

      return NextResponse.json({
        success: true,
        message: 'Issue deleted permanently',
      })
    }
  } catch (error: any) {
    // Magazine delete error
    return NextResponse.json(
      { 
        error: 'Failed to delete magazine',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    )
  }
}


