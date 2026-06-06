import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
// revalidates /, /epaper listing, and the specific epaper detail page
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Language, IssueStatus } from '@prisma/client'
import { uploadToSupabaseStorage, deleteFromSupabaseStorage, deleteManyFromSupabaseStorage } from '@/lib/supabase-storage'
import { withPrismaRetry } from '@/lib/prisma-helper'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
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

    const issue = await prisma.newspaperIssue.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        date: true,
        title: true,
        edition: true,
        language: true,
        status: true,
        publishedAt: true,
        publishedBy: true,
        createdAt: true,
        updatedAt: true,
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

    if (!issue) {
      return NextResponse.json(
        { error: 'Issue not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ issue })
  } catch (error: any) {
    // Get newspaper issue error
    return NextResponse.json(
      { error: 'Failed to fetch issue' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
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

    const formData = await request.formData()
    
    const date = formData.get('date') as string
    const title = formData.get('title') as string
    const edition = formData.get('edition') as string | null
    const language = formData.get('language') as Language
    const status = formData.get('status') as IssueStatus
    const replacePages = formData.get('replacePages') === 'true'
    // const previewImageFile = formData.get('previewImage') as File | null // Will be enabled after migration

    if (!date || !title || !language) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if issue exists
    const existingIssue = await prisma.newspaperIssue.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        date: true,
        title: true,
        edition: true,
        language: true,
        status: true,
        publishedAt: true,
        publishedBy: true,
        pages: {
          select: {
            id: true,
            bucketKey: true,
            thumbnailKey: true,
          },
        },
      },
    })

    if (!existingIssue) {
      return NextResponse.json(
        { error: 'Issue not found' },
        { status: 404 }
      )
    }

    // Check for unique constraint violation (date + language) excluding current issue
    const conflictingIssue = await prisma.newspaperIssue.findFirst({
      where: {
        date: new Date(date),
        language,
        id: { not: params.id },
      },
    })

    if (conflictingIssue) {
      return NextResponse.json(
        { error: 'An issue already exists for this date and language' },
        { status: 400 }
      )
    }

    // Handle page replacement if requested
    // Note: Preview image upload will be enabled after database migration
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
          // Some files failed to delete from bucket
        }
      }

      // Delete old page records
      await prisma.page.deleteMany({
        where: { issueId: params.id },
      })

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
      date: new Date(date),
      title,
      edition: edition || null,
      language,
      status: status || 'DRAFT',
      publishedAt: status === 'PUBLISHED' && existingIssue.status !== 'PUBLISHED' ? new Date() : existingIssue.publishedAt,
      publishedBy: status === 'PUBLISHED' && existingIssue.status !== 'PUBLISHED' ? user.userId : existingIssue.publishedBy,
    }

    if (replacePages && newPages.length > 0) {
      updateData.pages = {
        create: newPages,
      }
    }

    const issue = await prisma.newspaperIssue.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        date: true,
        title: true,
        edition: true,
        language: true,
        status: true,
        pages: {
          select: {
            id: true,
            pageNumber: true,
            imageUrl: true,
            thumbnailUrl: true,
          },
        },
      },
    })

    // Update upload batch record
    if (replacePages) {
      await prisma.uploadBatch.upsert({
        where: { issueId: params.id },
        update: {
          fileName: `${title}-${date}`,
          fileSize: newPages.reduce((sum, p) => sum + (p.fileSize || 0), 0),
          status: 'COMPLETED',
          updatedAt: new Date(),
        },
        create: {
          issueId: issue.id,
          uploadedBy: user.userId,
          fileName: `${title}-${date}`,
          fileSize: newPages.reduce((sum, p) => sum + (p.fileSize || 0), 0),
          fileType: 'newspaper',
          status: 'COMPLETED',
        },
      })
    }

    // Audit log
    await withPrismaRetry(() =>
      prisma.auditLog.create({
        data: {
          userId: user.userId,
          action: 'NEWSPAPER_UPDATED',
          resource: 'newspaper',
          resourceId: issue.id,
          ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          metadata: {
            replacedPages: replacePages,
            pageCount: newPages.length || existingIssue.pages.length,
          },
        },
      })
    )

    // Invalidate caches
    revalidatePath('/', 'layout')
    revalidatePath('/epaper', 'page')
    revalidatePath(`/epaper/${issue.id}`, 'page')

    return NextResponse.json({
      success: true,
      issue: {
        id: issue.id,
        title: issue.title,
        date: issue.date,
        pages: issue.pages.length,
      },
    })
  } catch (error: any) {
    // Newspaper update error
    return NextResponse.json(
      { 
        error: 'Failed to update newspaper',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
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

    const body = await request.json()
    const mode = body.mode as 'archive' | 'hardDelete'

    if (!mode || !['archive', 'hardDelete'].includes(mode)) {
      return NextResponse.json(
        { error: 'Invalid mode. Must be "archive" or "hardDelete"' },
        { status: 400 }
      )
    }

    const issue = await prisma.newspaperIssue.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        title: true,
        pages: {
          select: {
            id: true,
            bucketKey: true,
            thumbnailKey: true,
          },
        },
      },
    })

    if (!issue) {
      return NextResponse.json(
        { error: 'Issue not found' },
        { status: 404 }
      )
    }

    if (mode === 'archive') {
      // Archive: just update status
      await withPrismaRetry(() =>
        prisma.newspaperIssue.update({
          where: { id: params.id },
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
            action: 'NEWSPAPER_ARCHIVED',
            resource: 'newspaper',
            resourceId: issue.id,
            ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
          },
        })
      )

      // Invalidate home page cache so it shows updated newspaper list
      revalidatePath('/', 'layout')
      revalidatePath('/epaper', 'page')
      revalidatePath(`/epaper/${issue.id}`, 'page')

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

      // Delete files from bucket
      if (keysToDelete.length > 0) {
        const { deleted, failed } = await deleteManyFromSupabaseStorage(keysToDelete, 'samachara-yogi-media')
        // Files deleted
      }

      // Delete from database (cascade will handle pages, bookmarks, etc.)
      // Using deleteMany to avoid schema validation issues with previewImage
      await withPrismaRetry(() =>
        prisma.newspaperIssue.deleteMany({
          where: { id: params.id },
        })
      )

      await withPrismaRetry(() =>
        prisma.auditLog.create({
          data: {
            userId: user.userId,
            action: 'NEWSPAPER_DELETED',
            resource: 'newspaper',
            resourceId: issue.id,
            ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
            metadata: {
              filesDeleted: keysToDelete.length,
            },
          },
        })
      )

      // Invalidate home page cache so it shows updated newspaper list
      revalidatePath('/', 'layout')
      revalidatePath('/epaper', 'page')
      revalidatePath(`/epaper/${issue.id}`, 'page')

      return NextResponse.json({
        success: true,
        message: 'Issue deleted permanently',
      })
    }
  } catch (error: any) {
    // Newspaper delete error
    return NextResponse.json(
      { 
        error: 'Failed to delete newspaper',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    )
  }
}



