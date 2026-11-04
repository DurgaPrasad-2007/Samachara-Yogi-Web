import { NextRequest } from 'next/server'
import { savePages, finalizeIssue } from '@/lib/admin-issue-pages'

export const runtime = 'nodejs'
export const maxDuration = 60

type Ctx = { params: { id: string } | Promise<{ id: string }> }

export async function POST(request: NextRequest, { params }: Ctx) {
  return savePages(request, 'magazine', (await params).id)
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  return finalizeIssue(request, 'magazine', (await params).id)
}
