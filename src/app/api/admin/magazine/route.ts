import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Language, IssueStatus } from '@prisma/client'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { rateLimit, getClientIdentifier, RateLimitPresets } from '@/lib/rate-limit'

// Increase body size limit for file uploads
export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const clientId = getClientIdentifier(request)
    const rateLimitResult = rateLimit(clientId, {
      ...RateLimitPresets.upload,
      identifier: 'admin-magazine-upload',
    })

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many upload requests. Please try again later.' },
        { status: 429 }
      )
    }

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

    const body = await request.json()
    const month = parseInt(body.month)
    const year = parseInt(body.year)
    const title = body.title as string
    const issueNumber = body.issueNumber || null
    const volume = body.volume || null
    const language = body.language as Language
    const status = (body.status as IssueStatus) || 'DRAFT'
    const featuredImageData = body.featuredImage || null
    const pages: Array<{
      pageNumber: number
      imageUrl: string
      thumbnailUrl: string | null
      pdfUrl: string | null
      fileMimeType: string
      fileName: string
      bucketKey: string
      thumbnailKey: string | null
      width?: number
      height?: number
    }> = body.pages || []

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

    // A leftover empty DRAFT (crashed earlier upload) is reused instead of blocking a retry
    if (existingIssue && existingIssue.status === 'DRAFT' && (await prisma.page.count({ where: { magazineIssueId: existingIssue.id } })) === 0 && pages.length === 0) {
      return NextResponse.json({ success: true, resumed: true, issue: { id: existingIssue.id, title: existingIssue.title, month, year, pages: 0 } })
    }

    if (existingIssue) {
      return NextResponse.json(
        { error: 'An issue already exists for this month, year, and language' },
        { status: 400 }
      )
    }

    if (pages.length === 0 && status !== 'DRAFT') {
      return NextResponse.json(
        { error: 'At least one page is required' },
        { status: 400 }
      )
    }

    // Create the magazine issue
    // Only include fields that definitely exist in the schema
    const issue = await prisma.$transaction(async (tx) => {
      const created = await tx.magazineIssue.create({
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
        },
      })

      await tx.page.createMany({
        data: pages.map(page => ({
          magazineIssueId: created.id,
          pageNumber: page.pageNumber,
          imageUrl: page.imageUrl,
          thumbnailUrl: page.thumbnailUrl,
          pdfUrl: page.pdfUrl,
          width: page.width,
          height: page.height,
          fileMimeType: page.fileMimeType,
          fileName: page.fileName,
          bucketKey: page.bucketKey,
          thumbnailKey: page.thumbnailKey,
        })),
      })

      return created
    })

    // Calculate total file size
    const totalFileSize = 0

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

    // Invalidate all public-facing pages that list or display magazines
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
        pages: pages.length,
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
