/**
 * delete-supabase-files.ts
 * -------------------------
 * Tries to delete files from Supabase to free up space.
 * We pull keys from the database since the storage 'list' API is blocked.
 */

import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import { PrismaClient } from '@prisma/client'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

const prisma = new PrismaClient()
const SUPABASE_BUCKET = process.env.BUCKET_NAME || 'samachara-files'
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!

function extractKeyFromUrl(url: string): string {
  const marker = `/object/public/${SUPABASE_BUCKET}/`
  const idx = url.indexOf(marker)
  return idx === -1 ? '' : url.slice(idx + marker.length)
}

function isSupabaseUrl(url: string | null): url is string {
  return !!url && url.includes(SUPABASE_URL)
}

async function main() {
  console.log('🗑️ Fetching file keys from database...')

  const keysToDelete = new Set<string>()

  // Get from Pages
  const pages = await prisma.page.findMany({ select: { imageUrl: true, thumbnailUrl: true, pdfUrl: true, bucketKey: true, thumbnailKey: true } })
  for (const p of pages) {
    if (p.bucketKey) keysToDelete.add(p.bucketKey)
    else if (isSupabaseUrl(p.imageUrl)) keysToDelete.add(extractKeyFromUrl(p.imageUrl))

    if (p.thumbnailKey) keysToDelete.add(p.thumbnailKey)
    else if (isSupabaseUrl(p.thumbnailUrl)) keysToDelete.add(extractKeyFromUrl(p.thumbnailUrl!))

    if (isSupabaseUrl(p.pdfUrl)) keysToDelete.add(extractKeyFromUrl(p.pdfUrl!))
  }

  // Get from Magazines
  const magazines = await prisma.magazineIssue.findMany({ select: { featuredImage: true, featuredImageKey: true } })
  for (const m of magazines) {
    if (m.featuredImageKey) keysToDelete.add(m.featuredImageKey)
    else if (isSupabaseUrl(m.featuredImage)) keysToDelete.add(extractKeyFromUrl(m.featuredImage!))
  }

  const allKeys = Array.from(keysToDelete).filter(Boolean)
  console.log(`✅ Found ${allKeys.length} files to delete.`)

  if (allKeys.length === 0) {
    console.log('No files found.')
    return
  }

  console.log(`\nLet's test if Supabase allows us to delete 10 files first (to see if it unblocks)...`)
  const testBatch = allKeys.slice(0, 10)
  
  const { data, error } = await supabase.storage.from(SUPABASE_BUCKET).remove(testBatch)
  
  if (error) {
    console.log(`\n❌ ERROR: Supabase refused the delete request: ${error.message}`)
    console.log(`\nYou MUST delete the files manually via the Supabase Dashboard:`)
    console.log(`1. Go to https://supabase.com/dashboard`)
    console.log(`2. Storage -> ${SUPABASE_BUCKET}`)
    console.log(`3. Select All -> Delete`)
  } else {
    console.log(`\n✅ SUCCESS! Supabase allowed the deletion.`)
    console.log(`Successfully deleted:`, data)
    console.log(`\nIf you want to delete ALL of them using code now, let me know!`)
  }
}

main().catch(console.error).finally(() => prisma.$disconnect())
