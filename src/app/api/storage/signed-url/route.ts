/**
 * Generate signed upload URLs for Supabase Storage
 * This bypasses RLS by using service role key on server
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase-storage'

export async function POST(request: NextRequest) {
  try {
    // Authentication
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Authorization - Admin only
    const hasAdminRole = user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('ADMIN')
    if (!hasAdminRole) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { files, folder = 'pages', bucketName = 'samachara-files' } = body

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json(
        { error: 'Missing files array' },
        { status: 400 }
      )
    }

    const adminClient = getSupabaseAdminClient()
    const uploadPaths: string[] = []

    // Generate file paths for each file
    for (const file of files) {
      const { name, type, size } = file

      // Validate file size (50MB max)
      const maxSize = 50 * 1024 * 1024
      if (size > maxSize) {
        return NextResponse.json(
          { error: `File ${name} is too large. Maximum size is 50MB` },
          { status: 400 }
        )
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
      if (!allowedTypes.includes(type)) {
        return NextResponse.json(
          { error: `Invalid file type for ${name}: ${type}` },
          { status: 400 }
        )
      }

      // Sanitize filename
      const sanitizedFileName = name
        .replace(/\.\./g, '')
        .replace(/[\/\\]/g, '_')
        .replace(/[^a-zA-Z0-9.-]/g, '_')
        .slice(0, 255)

      // Generate unique file path
      const timestamp = Date.now()
      const randomSuffix = Math.random().toString(36).substring(2, 9)
      const filePath = `${folder}/${timestamp}-${randomSuffix}-${sanitizedFileName}`
      
      uploadPaths.push(filePath)
    }

    // Return upload paths - client will upload directly using these paths
    // We'll use a workaround: upload server-side via API
    return NextResponse.json({
      success: true,
      paths: uploadPaths,
      message: 'Use /api/storage/upload-direct endpoint for actual uploads',
    })
  } catch (error: any) {
    console.error('Error generating upload paths:', error)
    return NextResponse.json(
      { error: 'Failed to generate upload paths', details: error.message },
      { status: 500 }
    )
  }
}

