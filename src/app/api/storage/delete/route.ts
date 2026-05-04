import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { deleteFromSupabaseStorage } from '@/lib/supabase-storage'

/**
 * Delete file from Cloudflare R2 (Admin only)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })

    const { key } = await request.json()
    if (!key) return NextResponse.json({ error: 'Missing key' }, { status: 400 })

    // deleteFromSupabaseStorage is now wired to R2
    await deleteFromSupabaseStorage(key, 'samachara-yogi-media')

    return NextResponse.json({ success: true, message: 'File deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete file' }, { status: 500 })
  }
}
