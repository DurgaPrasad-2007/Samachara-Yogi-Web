import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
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
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message })
  }
}
