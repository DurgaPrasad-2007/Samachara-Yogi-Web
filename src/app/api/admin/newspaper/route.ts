import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Language, IssueStatus } from '@prisma/client'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'
import { withPrismaRetry } from '@/lib/prisma-helper'

// Increase body size limit for file uploads
export const runtime = 'nodejs'
export const maxDuration = 60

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

    const formData = await request.formData()

    const date = formData.get('date') as string
    const title = formData.get('title') as string
    const edition = formData.get('edition') as string | null
    const language = formData.get('language') as Language
    const status = formData.get('status') as IssueStatus

    if (!date || !title || !language) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if issue already exists for this date and language
    const existingIssue = await prisma.newspaperIssue.findUnique({
      where: {
        date_language: {
          date: new Date(date),
          language,
        },
      },
    })

    if (existingIssue) {
      return NextResponse.json(
        { error: 'An issue already exists for this date and language' },
        { status: 400 }
      )
    }

    // Get page files
    const pageFiles = formData.getAll('pages') as File[]

    if (pageFiles.length === 0) {
      return NextResponse.json(
        { error: 'At least one page is required' },
        { status: 400 }
      )
    }

    // Check Supabase storage configuration
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        {
          error: 'Storage bucket not configured',
          message: 'Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file.'
        },
        { status: 500 }
      )
    }

    // Upload files to bucket and create page records
    const pages = []

    for (let index = 0; index < pageFiles.length; index++) {
      const file = pageFiles[index]
      const isPdf = file.type === 'application/pdf'

      // Convert file to buffer
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)

      // Upload main file to Supabase Storage
      const uploadResult = await uploadToSupabaseStorage(
        buffer,
        file.name,
        'pages',
        'samachara-files'
      )

      // Generate a JPEG thumbnail for preview:
      //  - If the file is an image, use it directly as the thumbnail source
      //  - If it's a PDF, render page 1 to JPEG using pdfjs + canvas + sharp
      let thumbnailResult = null
      try {
        let thumbBuffer: Buffer
        let thumbFileName: string

        if (isPdf) {
          // Convert PDF page 1 → HIGH-QUALITY JPEG thumbnail
          // 1800px width ensures crisp rendering for newspaper first pages
          const { generatePdfThumbnail } = await import('@/lib/pdf-thumbnail')
          const result = await generatePdfThumbnail(buffer, 1800)
          thumbBuffer = result.buffer
          thumbFileName = file.name.replace(/\.pdf$/i, '.jpg')
        } else {
          // For images, upload the same file as thumbnail
          thumbBuffer = buffer
          thumbFileName = `thumb-${file.name}`
        }

        thumbnailResult = await uploadToSupabaseStorage(
          thumbBuffer,
          thumbFileName,
          'thumbnails',
          'samachara-files'
        )
      } catch (error) {
        // Thumbnail generation failed — continue without thumbnail
        // The viewer will still work via the main file; thumbnail is just for previews
        console.error('Thumbnail generation failed for', file.name, error)
      }


      pages.push({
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

    // Create the newspaper issue
    const issue = await prisma.newspaperIssue.create({
      data: {
        date: new Date(date),
        title,
        edition: edition || null,
        language,
        status: status || 'DRAFT',
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        publishedBy: status === 'PUBLISHED' ? user.userId : null,
        pages: {
          create: pages,
        },
      },
      include: {
        pages: true,
      },
    })

    // Create upload batch record
    await prisma.uploadBatch.create({
      data: {
        issueId: issue.id,
        uploadedBy: user.userId,
        fileName: `${title}-${date}`,
        fileSize: pageFiles.reduce((sum, file) => sum + file.size, 0),
        fileType: 'newspaper',
        status: 'COMPLETED',
      },
    })

    // Audit log
    await withPrismaRetry(() =>
      prisma.auditLog.create({
        data: {
          userId: user.userId,
          action: 'NEWSPAPER_UPLOADED',
          resource: 'newspaper',
          resourceId: issue.id,
          ipAddress: request.headers.get('x-forwarded-for') || request.ip || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
        },
      })
    )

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
    // Newspaper upload error
    return NextResponse.json(
      {
        error: 'Failed to upload newspaper',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    )
  }
}
