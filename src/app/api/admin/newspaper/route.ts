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
      identifier: 'admin-newspaper-upload',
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
    const date = body.date as string
    const title = body.title as string
    const edition = (body.edition as string | null) || null
    const language = body.language as Language
    const status = body.status as IssueStatus
    const pages = (body.pages || []) as Array<{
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
    }>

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

    // A leftover empty DRAFT (crashed earlier upload) is reused instead of blocking a retry
    if (existingIssue && existingIssue.status === 'DRAFT' && (await prisma.page.count({ where: { issueId: existingIssue.id } })) === 0 && pages.length === 0) {
      return NextResponse.json({ success: true, resumed: true, issue: { id: existingIssue.id, title: existingIssue.title, date, pages: 0 } })
    }

    if (existingIssue) {
      return NextResponse.json(
        { error: 'An issue already exists for this date and language' },
        { status: 400 }
      )
    }

    if (pages.length === 0 && (status || 'DRAFT') !== 'DRAFT') {
      return NextResponse.json(
        { error: 'At least one page is required' },
        { status: 400 }
      )
    }

    const issue = await prisma.$transaction(async (tx) => {
      const created = await tx.newspaperIssue.create({
        data: {
          date: new Date(date),
          title,
          edition: edition || null,
          language,
          status: status || 'DRAFT',
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
          publishedBy: status === 'PUBLISHED' ? user.userId : null,
        },
      })

      await tx.page.createMany({
        data: pages.map(page => ({
          issueId: created.id,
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

    // Create upload batch record
    await prisma.uploadBatch.create({
      data: {
        issueId: issue.id,
        uploadedBy: user.userId,
        fileName: `${title}-${date}`,
        fileSize: 0,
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

    // Invalidate all public-facing pages that list or display newspapers
    revalidatePath('/', 'layout')
    revalidatePath('/epaper', 'page')
    revalidatePath(`/epaper/${issue.id}`, 'page')

    return NextResponse.json({
      success: true,
      issue: {
        id: issue.id,
        title: issue.title,
        date: issue.date,
        pages: pages.length,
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
