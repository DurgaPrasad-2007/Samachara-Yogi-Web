/**
 * Script to add missing columns to the database
 * Run with: npx tsx scripts/add-missing-columns.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Adding missing columns to database...')
  
  try {
    // Add missing columns to Page table
    const pageColumns = await prisma.$queryRawUnsafe<Array<{column_name: string}>>(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'Page'
    `)
    
    const existingPageColumns = pageColumns.map(c => c.column_name)
    const requiredPageColumns = ['fileMimeType', 'fileName', 'bucketKey', 'thumbnailKey']
    
    for (const col of requiredPageColumns) {
      if (!existingPageColumns.includes(col)) {
        if (col === 'fileMimeType') {
          await prisma.$executeRawUnsafe(`ALTER TABLE "Page" ADD COLUMN "fileMimeType" TEXT NOT NULL DEFAULT 'image/jpeg'`)
          await prisma.$executeRawUnsafe(`UPDATE "Page" SET "fileMimeType" = 'image/jpeg' WHERE "fileMimeType" IS NULL`)
        } else if (col === 'fileName') {
          await prisma.$executeRawUnsafe(`ALTER TABLE "Page" ADD COLUMN "fileName" TEXT NOT NULL DEFAULT ''`)
          await prisma.$executeRawUnsafe(`UPDATE "Page" SET "fileName" = 'unknown' WHERE "fileName" IS NULL OR "fileName" = ''`)
        } else if (col === 'bucketKey') {
          await prisma.$executeRawUnsafe(`ALTER TABLE "Page" ADD COLUMN "bucketKey" TEXT NOT NULL DEFAULT ''`)
          await prisma.$executeRawUnsafe(`UPDATE "Page" SET "bucketKey" = '' WHERE "bucketKey" IS NULL`)
        } else if (col === 'thumbnailKey') {
          await prisma.$executeRawUnsafe(`ALTER TABLE "Page" ADD COLUMN "thumbnailKey" TEXT`)
        }
        console.log(`✓ Added ${col} column to Page table`)
      } else {
        console.log(`✓ Column ${col} already exists in Page table`)
      }
    }
    
    // Check for any other missing columns from MagazineIssue
    const magazineColumns = await prisma.$queryRawUnsafe<Array<{column_name: string}>>(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'MagazineIssue'
    `)
    
    const existingColumns = magazineColumns.map(c => c.column_name)
    const requiredColumns = ['featuredImage', 'featuredImageKey', 'featuredImageMimeType']
    
    for (const col of requiredColumns) {
      if (!existingColumns.includes(col)) {
        // All featured image columns are nullable
        await prisma.$executeRawUnsafe(`
          ALTER TABLE "MagazineIssue" 
          ADD COLUMN "${col}" TEXT
        `)
        console.log(`✓ Added ${col} column to MagazineIssue table`)
      } else {
        console.log(`✓ Column ${col} already exists in MagazineIssue table`)
      }
    }
    
    console.log('✓ Database schema updated successfully!')
    console.log('Please restart your dev server.')
    
  } catch (error) {
    console.error('Error updating database:', error)
    throw error
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

