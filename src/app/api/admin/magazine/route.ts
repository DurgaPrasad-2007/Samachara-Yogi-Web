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

    // Support both FormData (legacy) and JSON (new direct upload method)
    const contentType = request.headers.get('content-type') || ''
    let month: number
    let year: number
    let title: string
    let issueNumber: string | null
    let volume: string | null
    let language: Language
    let status: IssueStatus
    let featuredImageData: { url: string; key: string; mimeType: string } | null = null
    let pages: Array<{
      pageNumber: number
      imageUrl: string
      thumbnailUrl: string | null
      pdfUrl: string | null
      fileMimeType: string
      fileName: string
      bucketKey: string
      thumbnailKey: string | null
    }> = []
    let featuredImageFile: File | null = null

    if (contentType.includes('application/json')) {
      // New method: JSON with pre-uploaded file metadata
      const body = await request.json()
      month = parseInt(body.month)
      year = parseInt(body.year)
      title = body.title
      issueNumber = body.issueNumber || null
      volume = body.volume || null
      language = body.language
      status = body.status || 'DRAFT'
      featuredImageData = body.featuredImage || null
      pages = body.pages || []
    } else {
      // Legacy method: FormData with files (for backward compatibility)
      const formData = await request.formData()
      month = parseInt(formData.get('month') as string)
      year = parseInt(formData.get('year') as string)
      title = formData.get('title') as string
      issueNumber = formData.get('issueNumber') as string | null
      volume = formData.get('volume') as string | null
      language = formData.get('language') as Language
      status = formData.get('status') as IssueStatus
      featuredImageFile = formData.get('featuredImage') as File | null
    }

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

    // Check if issue already exists for this month, year, and language
    const existingIssue = await prisma.magazineIssue.findUnique({
      where: {
        month_year_language: {
          month,
          year,
          language,
        },
      },
    })

    if (existingIssue) {
      return NextResponse.json(
        { error: 'An issue already exists for this month, year, and language' },
        { status: 400 }
      )
    }

    // Handle legacy FormData upload method
    if (pages.length === 0 && !contentType.includes('application/json')) {
      const formData = await request.formData()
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

      // Upload featured image if provided (legacy method)
      if (featuredImageFile && featuredImageFile.size > 0) {
        const featuredBytes = await featuredImageFile.arrayBuffer()
        const featuredBuffer = Buffer.from(featuredBytes)
        const featuredResult = await uploadToSupabaseStorage(
          featuredBuffer,
          featuredImageFile.name,
          'featured',
          'samachara-files'
        )
        featuredImageData = {
          url: featuredResult.url,
          key: featuredResult.key,
          mimeType: featuredResult.mimeType,
        }
      }

      // Upload page files to bucket (legacy method)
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
        
        // Upload thumbnail for images
        let thumbnailResult = null
        if (!isPdf) {
          try {
            thumbnailResult = await uploadToSupabaseStorage(
              buffer,
              `thumb-${file.name}`,
              'thumbnails',
              'samachara-files'
            )
          } catch (error) {
            // If thumbnail upload fails, continue without thumbnail
            // Silently continue - thumbnail is optional
          }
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
    }

    // Create the magazine issue
    // Only include fields that definitely exist in the schema
    const issue = await prisma.magazineIssue.create({
      data: {
        month,
        year,
        title,
        issueNumber: issueNumber || null,
        volume: volume || null,
        featuredImage: featuredImageData?.url || null,
        featuredImageKey: featuredImageData?.key || null,
        featuredImageMimeType: featuredImageData?.mimeType || null,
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

    // Calculate total file size
    const totalFileSize = pages.reduce((sum, page) => {
      // Estimate size from URL or use 0 if not available
      return sum + 0 // Size not available in new method, can be calculated from actual files if needed
    }, 0) + (featuredImageData ? 0 : (featuredImageFile?.size || 0))

    // Create upload batch record
    await prisma.uploadBatch.create({
      data: {
        magazineIssueId: issue.id,
        uploadedBy: user.userId,
        fileName: `${title}-${year}-${month}`,
        fileSize: totalFileSize,
        fileType: 'magazine',
        status: 'COMPLETED',
      },
    })

    // Audit log
    await withPrismaRetry(() =>
      prisma.auditLog.create({
        data: {
          userId: user.userId,
          action: 'MAGAZINE_UPLOADED',
          resource: 'magazine',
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
        month: issue.month,
        year: issue.year,
        pages: issue.pages.length,
      },
    })
  } catch (error: any) {
    // Magazine upload error
    return NextResponse.json(
      { 
        error: 'Failed to upload magazine',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    )
  }
}
