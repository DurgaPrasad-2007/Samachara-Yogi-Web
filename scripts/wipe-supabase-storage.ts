/**
 * Wipe Supabase Storage buckets and delete orphan Page records
 * Run with: npx tsx scripts/wipe-supabase-storage.ts
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { PrismaClient } from '@prisma/client'

function loadEnv() {
  const envPath = join(process.cwd(), '.env')
  if (!existsSync(envPath)) return
  const envContent = readFileSync(envPath, 'utf-8')
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/)
    if (match) {
      const key = match[1].trim()
      const value = match[2].trim().replace(/^["']|["']$/g, '')
      process.env[key] = value
    }
  })
}

async function listAllFiles(
  supabase: ReturnType<typeof createClient>,
  bucket: string,
  prefix = ''
): Promise<string[]> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .list(prefix, { limit: 1000 })
  if (error) {
    throw new Error(`Failed to list ${bucket}/${prefix || ''}: ${error.message}`)
  }

  const files: string[] = []
  for (const item of data || []) {
    const path = prefix ? `${prefix}/${item.name}` : item.name
    if (item.metadata) {
      files.push(path)
    } else {
      const nested = await listAllFiles(supabase, bucket, path)
      files.push(...nested)
    }
  }
  return files
}

async function deleteFiles(
  supabase: ReturnType<typeof createClient>,
  bucket: string,
  keys: string[]
) {
  const batchSize = 1000
  let deleted = 0
  for (let i = 0; i < keys.length; i += batchSize) {
    const batch = keys.slice(i, i + batchSize)
    const { error } = await supabase.storage.from(bucket).remove(batch)
    if (error) {
      throw new Error(`Failed to delete batch in ${bucket}: ${error.message}`)
    }
    deleted += batch.length
  }
  return deleted
}

async function main() {
  loadEnv()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
  }

  const pagesBucket =
    process.env.NEXT_PUBLIC_SUPABASE_PAGES_BUCKET ||
    process.env.SUPABASE_PAGES_BUCKET ||
    'newspaper-pages'
  const croppedBucket =
    process.env.NEXT_PUBLIC_SUPABASE_CROPPED_BUCKET ||
    process.env.SUPABASE_CROPPED_BUCKET ||
    'cropped-sections'

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  console.log(`🧹 Wiping buckets: ${pagesBucket}${croppedBucket !== pagesBucket ? `, ${croppedBucket}` : ''}`)

  const pagesKeys = await listAllFiles(supabase, pagesBucket)
  const deletedPages = pagesKeys.length ? await deleteFiles(supabase, pagesBucket, pagesKeys) : 0

  let deletedCropped = 0
  if (croppedBucket !== pagesBucket) {
    const croppedKeys = await listAllFiles(supabase, croppedBucket)
    deletedCropped = croppedKeys.length ? await deleteFiles(supabase, croppedBucket, croppedKeys) : 0
  }

  console.log(`✅ Deleted ${deletedPages} files from ${pagesBucket}`)
  if (croppedBucket !== pagesBucket) {
    console.log(`✅ Deleted ${deletedCropped} files from ${croppedBucket}`)
  }

  const prisma = new PrismaClient()
  const orphanPages = await prisma.page.deleteMany({
    where: { issueId: null, magazineIssueId: null },
  })
  console.log(`✅ Deleted ${orphanPages.count} orphan page records`)

  await prisma.$disconnect()
}

main().catch((err) => {
  console.error('❌ Wipe failed:', err.message)
  process.exit(1)
})
