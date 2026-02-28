/**
 * Clear all newspaper and magazine issues from the database
 * This script deletes all issues, pages, and related data but preserves user accounts
 */

import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import dotenv from 'dotenv'
dotenv.config()

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function clearIssues() {
  try {
    console.log('Starting to clear newspaper and magazine issues...')

    // Get counts before deletion
    const [newspaperCount, magazineCount, pageCount] = await Promise.all([
      prisma.newspaperIssue.count(),
      prisma.magazineIssue.count(),
      prisma.page.count(),
    ])

    console.log(`Found ${newspaperCount} newspaper issues, ${magazineCount} magazine issues, and ${pageCount} pages`)

    // Delete in order to respect foreign key constraints
    // Pages will be deleted via cascade, but we can also delete explicitly
    
    // Delete all pages first (they reference issues)
    const deletedPages = await prisma.page.deleteMany({})
    console.log(`Deleted ${deletedPages.count} pages`)

    // Delete all newspaper issues (cascade will handle related data)
    const deletedNewspapers = await prisma.newspaperIssue.deleteMany({})
    console.log(`Deleted ${deletedNewspapers.count} newspaper issues`)

    // Delete all magazine issues (cascade will handle related data)
    const deletedMagazines = await prisma.magazineIssue.deleteMany({})
    console.log(`Deleted ${deletedMagazines.count} magazine issues`)

    // Delete upload batches (they reference issues)
    const deletedBatches = await prisma.uploadBatch.deleteMany({})
    console.log(`Deleted ${deletedBatches.count} upload batches`)

    // Delete bookmarks (they reference issues and pages)
    const deletedBookmarks = await prisma.bookmark.deleteMany({})
    console.log(`Deleted ${deletedBookmarks.count} bookmarks`)

    // Delete view history (they reference issues and pages)
    const deletedViewHistory = await prisma.viewHistory.deleteMany({})
    console.log(`Deleted ${deletedViewHistory.count} view history records`)

    // Verify user accounts are still intact
    const userCount = await prisma.user.count()
    console.log(`\n✓ User accounts preserved: ${userCount} users still in database`)

    console.log('\n✅ Successfully cleared all newspaper and magazine issues!')
    console.log('   User accounts, roles, sessions, and audit logs are preserved.')
  } catch (error) {
    console.error('Error clearing issues:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
clearIssues()
  .then(() => {
    console.log('\nScript completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\nScript failed:', error)
    process.exit(1)
  })



