/**
 * Direct upload to Cloudflare R2 via server-side S3 SDK (Admin only)
 * Used when uploading from server context (not browser)
 */
import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'
import { checkStorageLimit } from '@/lib/storage-limit'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const folder = ((formData.get('folder') as string) || 'pages') as 'pages' | 'thumbnails' | 'featured'

    if (!file) return NextResponse.json({ error: 'Missing file' }, { status: 400 })

    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: 'File too large. Maximum size is 50MB' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const isUnderLimit = await checkStorageLimit(buffer.length)
    if (!isUnderLimit) {
      return NextResponse.json(
        { error: 'STORAGE_LIMIT_REACHED', message: 'Storage limit reached.' },
        { status: 403 }
      )
    }

    // Upload to R2 (uploadToSupabaseStorage is now wired to R2)
    const uploadResult = await uploadToSupabaseStorage(buffer, file.name, folder)

    return NextResponse.json({
      success: true,
      url: uploadResult.url,
      key: uploadResult.key,
      size: uploadResult.size,
      mimeType: uploadResult.mimeType,
    })
  } catch (error: any) {
    console.error('Upload error:', error)
    return NextResponse.json({ error: 'Failed to upload file', details: error.message }, { status: 500 })
  }
}
