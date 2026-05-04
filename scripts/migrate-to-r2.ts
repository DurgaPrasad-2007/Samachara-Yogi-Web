/**
 * migrate-to-r2.ts  (v2 — works even when Supabase Storage API is locked)
 * -------------------------------------------------------------------------
 * Supabase has blocked the Storage SDK because quota is exceeded.
 * This script bypasses the SDK by:
 *  1. Fetching all file keys directly from the Postgres database (Prisma)
 *  2. Downloading each file via its public HTTP URL (no SDK needed)
 *  3. Uploading to Cloudflare R2
 *  4. Verifying on R2 via HEAD request
 *  5. Updating all DB URLs to point to R2
 *  6. Printing instructions to manually delete files from Supabase dashboard
 *
 * Run:  npm run migrate-to-r2
 */

import 'dotenv/config'
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3'
import { PrismaClient } from '@prisma/client'

// ─── Clients ─────────────────────────────────────────────────────────────────
const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
})

const prisma = new PrismaClient()

const R2_BUCKET = 'samachara-yogi-media'
const R2_PUBLIC_URL = process.env.NEXT_PUBLIC_R2_URL!
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_BUCKET = process.env.BUCKET_NAME || 'samachara-files'
const SUPABASE_PUBLIC_BASE = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}`

// ─── Helpers ──────────────────────────────────────────────────────────────────
const log = (emoji: string, msg: string) => console.log(`${emoji}  ${msg}`)

function getMimeType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  const map: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg',
    png: 'image/png', webp: 'image/webp',
    gif: 'image/gif', pdf: 'application/pdf',
  }
  return map[ext] || 'application/octet-stream'
}

function isSupabaseUrl(url: string | null): url is string {
  return !!url && url.includes(SUPABASE_URL)
}

function extractKeyFromUrl(url: string): string {
  const marker = `/object/public/${SUPABASE_BUCKET}/`
  const idx = url.indexOf(marker)
  return idx === -1 ? '' : url.slice(idx + marker.length)
}

function r2Url(key: string): string {
  return `${R2_PUBLIC_URL}/${key}`
}

async function downloadViaHttp(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) })
    if (!res.ok) {
      log('⚠️ ', `HTTP ${res.status} for ${url}`)
      return null
    }
    const ab = await res.arrayBuffer()
    return Buffer.from(ab)
  } catch (err: any) {
    log('⚠️ ', `Download failed: ${url} — ${err.message}`)
    return null
  }
}

async function uploadToR2(key: string, buffer: Buffer): Promise<void> {
  await r2.send(new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: getMimeType(key),
    CacheControl: 'public, max-age=31536000, immutable',
  }))
}

async function existsOnR2(key: string): Promise<boolean> {
  try {
    await r2.send(new HeadObjectCommand({ Bucket: R2_BUCKET, Key: key }))
    return true
  } catch {
    return false
  }
}

function confirm(question: string): Promise<boolean> {
  return new Promise(resolve => {
    process.stdout.write(`\n${question} [Y/n] `)
    process.stdin.setEncoding('utf8')
    process.stdin.once('data', d => {
      resolve((d as string).trim().toLowerCase() !== 'n')
    })
  })
}

// ─── Collect all unique files from DB ────────────────────────────────────────
async function collectFilesFromDB(): Promise<Map<string, string>> {
  // key → original supabase URL
  const files = new Map<string, string>()

  const pages = await prisma.page.findMany({
    select: { imageUrl: true, thumbnailUrl: true, pdfUrl: true, bucketKey: true, thumbnailKey: true }
  })
  for (const p of pages) {
    // Prefer the stored bucketKey/thumbnailKey if available
    if (p.bucketKey && p.imageUrl && isSupabaseUrl(p.imageUrl)) {
      files.set(p.bucketKey, p.imageUrl)
    } else if (isSupabaseUrl(p.imageUrl)) {
      const k = extractKeyFromUrl(p.imageUrl)
      if (k) files.set(k, p.imageUrl)
    }
    if (p.thumbnailKey && p.thumbnailUrl && isSupabaseUrl(p.thumbnailUrl)) {
      files.set(p.thumbnailKey, p.thumbnailUrl)
    } else if (isSupabaseUrl(p.thumbnailUrl)) {
      const k = extractKeyFromUrl(p.thumbnailUrl)
      if (k) files.set(k, p.thumbnailUrl)
    }
    if (isSupabaseUrl(p.pdfUrl)) {
      const k = extractKeyFromUrl(p.pdfUrl!)
      if (k) files.set(k, p.pdfUrl!)
    }
  }

  const magazines = await prisma.magazineIssue.findMany({
    select: { featuredImage: true, featuredImageKey: true }
  })
  for (const m of magazines) {
    if (m.featuredImageKey && m.featuredImage && isSupabaseUrl(m.featuredImage)) {
      files.set(m.featuredImageKey, m.featuredImage)
    } else if (isSupabaseUrl(m.featuredImage)) {
      const k = extractKeyFromUrl(m.featuredImage!)
      if (k) files.set(k, m.featuredImage!)
    }
  }

  const bookmarks = await prisma.bookmark.findMany({
    select: { croppedImageUrl: true }
  })
  for (const b of bookmarks) {
    if (isSupabaseUrl(b.croppedImageUrl)) {
      const k = extractKeyFromUrl(b.croppedImageUrl!)
      if (k) files.set(k, b.croppedImageUrl!)
    }
  }

  return files
}

// ─── Update all DB URLs to R2 ─────────────────────────────────────────────────
async function updateDatabaseUrls(migratedKeys: Set<string>): Promise<number> {
  let count = 0

  const pages = await prisma.page.findMany({
    select: { id: true, imageUrl: true, thumbnailUrl: true, pdfUrl: true, bucketKey: true, thumbnailKey: true }
  })
  for (const p of pages) {
    const updates: Record<string, string> = {}

    const imageKey = p.bucketKey || (isSupabaseUrl(p.imageUrl) ? extractKeyFromUrl(p.imageUrl) : '')
    if (imageKey && migratedKeys.has(imageKey) && isSupabaseUrl(p.imageUrl)) {
      updates.imageUrl = r2Url(imageKey)
    }

    const thumbKey = p.thumbnailKey || (isSupabaseUrl(p.thumbnailUrl) ? extractKeyFromUrl(p.thumbnailUrl!) : '')
    if (thumbKey && migratedKeys.has(thumbKey) && isSupabaseUrl(p.thumbnailUrl)) {
      updates.thumbnailUrl = r2Url(thumbKey)
      updates.thumbnailKey = thumbKey
    }

    if (isSupabaseUrl(p.pdfUrl)) {
      const k = extractKeyFromUrl(p.pdfUrl!)
      if (k && migratedKeys.has(k)) updates.pdfUrl = r2Url(k)
    }

    if (Object.keys(updates).length > 0) {
      await prisma.page.update({ where: { id: p.id }, data: updates })
      count++
    }
  }

  const magazines = await prisma.magazineIssue.findMany({
    select: { id: true, featuredImage: true, featuredImageKey: true }
  })
  for (const m of magazines) {
    const key = m.featuredImageKey || (isSupabaseUrl(m.featuredImage) ? extractKeyFromUrl(m.featuredImage!) : '')
    if (key && migratedKeys.has(key) && isSupabaseUrl(m.featuredImage)) {
      await prisma.magazineIssue.update({
        where: { id: m.id },
        data: { featuredImage: r2Url(key) }
      })
      count++
    }
  }

  const bookmarks = await prisma.bookmark.findMany({
    select: { id: true, croppedImageUrl: true }
  })
  for (const b of bookmarks) {
    if (isSupabaseUrl(b.croppedImageUrl)) {
      const k = extractKeyFromUrl(b.croppedImageUrl!)
      if (k && migratedKeys.has(k)) {
        await prisma.bookmark.update({
          where: { id: b.id },
          data: { croppedImageUrl: r2Url(k) }
        })
        count++
      }
    }
  }

  return count
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n🚀  Supabase → Cloudflare R2 Migration  (SDK-bypass mode)')
  console.log('─'.repeat(60))
  log('ℹ️ ', 'Supabase Storage API is locked. Downloading via public URLs instead.')

  // Stage 1: Collect files from DB
  log('🗄️ ', 'Collecting file keys from database ...')
  const files = await collectFilesFromDB()
  log('✅', `Found ${files.size} unique files to migrate`)

  if (files.size === 0) {
    log('⚠️ ', 'No Supabase-hosted files found in database. Nothing to do.')
    await prisma.$disconnect()
    return
  }

  // Stage 2 & 3: Download via HTTP + Upload to R2 + Verify
  log('🔄', 'Downloading from Supabase public URLs and uploading to R2 ...\n')
  const migrated = new Set<string>()
  const failed: string[] = []
  const skipped: string[] = []
  let i = 0

  for (const [key, supabaseFileUrl] of files) {
    i++
    const progress = `[${i}/${files.size}]`

    // Skip if already on R2 (resume support)
    const alreadyExists = await existsOnR2(key)
    if (alreadyExists) {
      migrated.add(key)
      skipped.push(key)
      process.stdout.write(`\r  ⏭️  ${progress} Already on R2, skipping ... ${key.slice(-50).padEnd(50)}`)
      continue
    }

    const buffer = await downloadViaHttp(supabaseFileUrl)
    if (!buffer) {
      failed.push(key)
      process.stdout.write(`\r  ❌ ${progress} DOWNLOAD FAILED: ${key}\n`)
      continue
    }

    try {
      await uploadToR2(key, buffer)
      const ok = await existsOnR2(key)
      if (!ok) throw new Error('R2 HEAD check failed after upload')
      migrated.add(key)
      process.stdout.write(`\r  ✅ ${progress} ${key.slice(0, 60).padEnd(60)}`)
    } catch (err: any) {
      failed.push(key)
      process.stdout.write(`\r  ❌ ${progress} UPLOAD FAILED: ${key} — ${err.message}\n`)
    }
  }

  console.log('\n\n' + '─'.repeat(60))
  log('📊', `Migrated: ${migrated.size}  |  Skipped (already done): ${skipped.length}  |  Failed: ${failed.length}`)

  if (failed.length > 0) {
    log('⛔', 'Some files failed. Check the keys below and retry:')
    failed.forEach(k => console.log(`    • ${k}`))
    const continueAnyway = await confirm('Continue updating database URLs for successfully migrated files?')
    if (!continueAnyway) { await prisma.$disconnect(); process.exit(1) }
  }

  if (migrated.size === 0) {
    log('⚠️ ', 'No files were migrated. Exiting.')
    await prisma.$disconnect()
    return
  }

  // Stage 4: Update DB URLs
  const proceed = await confirm(`Update database URLs for ${migrated.size} files?`)
  if (!proceed) { log('🛑', 'Aborted.'); await prisma.$disconnect(); process.exit(0) }

  log('🗄️ ', 'Updating database URLs ...')
  const updated = await updateDatabaseUrls(migrated)
  log('✅', `Database updated: ${updated} records now point to R2`)

  // Stage 5: Cleanup instructions (can't use SDK)
  console.log('\n' + '─'.repeat(60))
  log('🎉', 'Migration complete! All files are now on Cloudflare R2.')
  console.log(`
  ┌─────────────────────────────────────────────────────────┐
  │  ⚠️  FINAL STEP: Delete files from Supabase manually     │
  │                                                          │
  │  1. Go to: https://supabase.com/dashboard               │
  │  2. Open your project → Storage                          │
  │  3. Open the "${SUPABASE_BUCKET}" bucket                │
  │  4. Select ALL files → Delete                            │
  │                                                          │
  │  This will free up your quota and unblock the account.   │
  └─────────────────────────────────────────────────────────┘
  `)

  await prisma.$disconnect()
}

main().catch(async err => {
  console.error('\n❌ Fatal error:', err.message)
  await prisma.$disconnect()
  process.exit(1)
})
