import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const issueId = 'cmpz4uwk30005bcb7ywu2jxij'
    const issue = await prisma.magazineIssue.findUnique({
      where: { id: issueId },
      include: {
        pages: {
          select: {
            id: true,
            pageNumber: true,
            imageUrl: true,
            thumbnailUrl: true,
            pdfUrl: true,
            bucketKey: true,
            thumbnailKey: true,
          }
        }
      }
    })
    return NextResponse.json({ success: true, issue })
  } catch {
    return NextResponse.json({ success: false, error: 'Failed to inspect issue' }, { status: 500 })
  }
}
