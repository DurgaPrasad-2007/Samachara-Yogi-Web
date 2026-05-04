/**
 * clean-database-records.ts
 * -------------------------
 * Since Supabase has completely frozen your storage (even blocking deletions), 
 * we are going to abandon those frozen files and delete the database records 
 * (Magazines and Pages) that are pointing to those broken, frozen links.
 *
 * Your website is already completely wired up to Cloudflare R2 now, so once 
 * we wipe these old records out, your site will be 100% clean and working!
 */

import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!

function confirm(question: string): Promise<boolean> {
  return new Promise(resolve => {
    process.stdout.write(`\n${question} [Y/n] `)
    process.stdin.setEncoding('utf8')
    process.stdin.once('data', d => {
      resolve((d as string).trim().toLowerCase() !== 'n')
    })
  })
}

async function main() {
  console.log('\n🧹 Cleaning Database Records\n' + '─'.repeat(50))
  console.log('Finding records containing frozen Supabase URLs...\n')

  // 1. Find all Pages with Supabase URLs
  const pages = await prisma.page.findMany({
    where: {
      OR: [
        { imageUrl: { contains: SUPABASE_URL } },
        { thumbnailUrl: { contains: SUPABASE_URL } },
        { pdfUrl: { contains: SUPABASE_URL } }
      ]
    }
  })

  // 2. Find all Magazine Issues with Supabase URLs
  const magazines = await prisma.magazineIssue.findMany({
    where: {
      featuredImage: { contains: SUPABASE_URL }
    }
  })

  console.log(`Found ${pages.length} Pages with frozen links.`)
  console.log(`Found ${magazines.length} Magazine Issues with frozen links.`)

  if (pages.length === 0 && magazines.length === 0) {
    console.log('Database is already clean!')
    return
  }

  const proceed = await confirm(`\n⚠️  Delete all ${pages.length} pages and ${magazines.length} magazine issues from the database permanently?`)
  
  if (!proceed) {
    console.log('Aborted.')
    return
  }

  // Due to foreign key constraints, we should delete pages first, then magazines
  console.log('\nDeleting...')
  
  if (pages.length > 0) {
    const pageIds = pages.map(p => p.id)
    const result = await prisma.page.deleteMany({
      where: { id: { in: pageIds } }
    })
    console.log(`✅ Deleted ${result.count} Pages.`)
  }

  if (magazines.length > 0) {
    const magIds = magazines.map(m => m.id)
    const result = await prisma.magazineIssue.deleteMany({
      where: { id: { in: magIds } }
    })
    console.log(`✅ Deleted ${result.count} Magazine Issues.`)
  }

  console.log('\n🎉 Database is clean! You are fully running on Cloudflare R2 now.')
}

main().catch(console.error).finally(() => prisma.$disconnect())
