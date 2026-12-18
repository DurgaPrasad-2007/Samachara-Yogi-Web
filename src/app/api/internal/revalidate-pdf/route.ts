import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

export const runtime = 'nodejs'

const requestSchema = z.object({
  type: z.enum(['newspaper', 'magazine']),
  issueId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
})

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const parsed = requestSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const { type, issueId } = parsed.data
    revalidatePath('/')
    revalidatePath('/epaper')
    revalidatePath('/magazine')
    revalidatePath(type === 'newspaper' ? `/epaper/${issueId}` : `/magazine/${issueId}`)

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Revalidation failed' }, { status: 500 })
  }
}
