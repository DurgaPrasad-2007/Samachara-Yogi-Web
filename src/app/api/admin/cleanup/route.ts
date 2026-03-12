import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { deleteFromSupabaseStorage } from '@/lib/supabase-storage'

/**
 * Cleanup old records (older than 1 year)
 * This should be run periodically (e.g., via cron job)
 * POST /api/admin/cleanup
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

    const oneYearAgo = new Date()
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)

    // Find old newspaper issues
    const oldNewspapers = await prisma.newspaperIssue.findMany({
      where: {
        createdAt: {
          lt: oneYearAgo,
        },
        archivedAt: null, // Only archive non-archived issues
      },
      include: {
        pages: true,
      },
    })

    // Find old magazine issues
    const oldMagazines = await prisma.magazineIssue.findMany({
      where: {
        createdAt: {
          lt: oneYearAgo,
        },
        archivedAt: null,
      },
      include: {
        pages: true,
      },
    })

    let deletedPages = 0
    let deletedFiles = 0
    let archivedIssues = 0

    // Archive and delete old newspaper issues
    for (const issue of oldNewspapers) {
      // Archive the issue
      await prisma.newspaperIssue.update({
        where: { id: issue.id },
        data: {
          archivedAt: new Date(),
          archivedBy: user.userId,
          status: 'ARCHIVED',
        },
      })

      archivedIssues++

      // Delete files from bucket
      for (const page of issue.pages) {
        try {
          if (page.bucketKey) {
            await deleteFromSupabaseStorage(page.bucketKey)
            deletedFiles++
          }
          if (page.thumbnailKey) {
            await deleteFromSupabaseStorage(page.thumbnailKey)
            deletedFiles++
          }
        } catch (error) {
          // Continue even if file deletion fails
        }
        deletedPages++
      }

      // Delete pages from database (cascade will handle related records)
      await prisma.page.deleteMany({
        where: { issueId: issue.id },
      })
    }

    // Archive and delete old magazine issues
    for (const issue of oldMagazines) {
      // Archive the issue
      await prisma.magazineIssue.update({
        where: { id: issue.id },
        data: {
          archivedAt: new Date(),
          archivedBy: user.userId,
          status: 'ARCHIVED',
        },
      })

      archivedIssues++

      // Delete featured image if exists
      if (issue.featuredImageKey) {
        try {
          await deleteFromSupabaseStorage(issue.featuredImageKey)
          deletedFiles++
        } catch (error) {
          // Continue even if file deletion fails
        }
      }

      // Delete files from bucket
      for (const page of issue.pages) {
        try {
          if (page.bucketKey) {
            await deleteFromSupabaseStorage(page.bucketKey)
            deletedFiles++
          }
          if (page.thumbnailKey) {
            await deleteFromSupabaseStorage(page.thumbnailKey)
            deletedFiles++
          }
        } catch (error) {
          // Continue even if file deletion fails
        }
        deletedPages++
      }

      // Delete pages from database
      await prisma.page.deleteMany({
        where: { magazineIssueId: issue.id },
      })
    }

    // Clean up old sessions (older than 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const deletedSessions = await prisma.session.deleteMany({
      where: {
        expiresAt: {
          lt: thirtyDaysAgo,
        },
      },
    })

    // Clean up old audit logs (older than 1 year)
    const deletedAuditLogs = await prisma.auditLog.deleteMany({
      where: {
        createdAt: {
          lt: oneYearAgo,
        },
      },
    })

    return NextResponse.json({
      success: true,
      summary: {
        archivedIssues,
        deletedPages,
        deletedFiles,
        deletedSessions: deletedSessions.count,
        deletedAuditLogs: deletedAuditLogs.count,
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to cleanup old records' },
      { status: 500 }
    )
  }
}

