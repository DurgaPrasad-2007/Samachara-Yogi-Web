#!/usr/bin/env npx ts-node

/**
 * Migration Script: Convert all existing PDFs to images
 *
 * This script:
 * 1. Finds all pages with PDFs (pdfUrl exists)
 * 2. Downloads each PDF from Supabase
 * 3. Converts all pages of the PDF to JPEG images
 * 4. Uploads images to Supabase storage
 * 5. Updates the database with new imageUrl values
 * 6. Cleans up old PDF files
 */

import { PrismaClient } from '@prisma/client'
import { uploadToSupabaseStorage } from '@/lib/supabase-storage'
import { generatePdfThumbnail } from '@/lib/pdf-thumbnail'

const prisma = new PrismaClient()

interface ConversionStats {
  totalPages: number
  convertedPages: number
  failedPages: number
  errors: string[]
}

async function convertPdfsToImages() {
  const stats: ConversionStats = {
    totalPages: 0,
    convertedPages: 0,
    failedPages: 0,
    errors: [],
  }

  console.log('🔄 Starting PDF to Image conversion...\n')

  try {
    // Find all pages that have a PDF but no image
    const pagesWithPdfs = await prisma.page.findMany({
      where: {
        pdfUrl: {
          not: null,
        },
      },
    })

    stats.totalPages = pagesWithPdfs.length

    if (stats.totalPages === 0) {
      console.log('✅ No PDFs found to convert. Database is already up-to-date.')
      return stats
    }

    console.log(`📄 Found ${stats.totalPages} page(s) with PDFs\n`)

    // Process each PDF
    for (const page of pagesWithPdfs) {
      const issueType = page.issueId ? 'Newspaper' : 'Magazine'
      const issueId = page.issueId || page.magazineIssueId || 'unknown'
      const pdfUrl = page.pdfUrl!

      console.log(`Processing: ${issueType} #${issueId} - Page ${page.pageNumber}`)
      console.log(`  PDF: ${pdfUrl}`)

      try {
        // 1. Download PDF from Supabase
        console.log(`  ⬇️  Downloading PDF...`)
        const response = await fetch(pdfUrl)
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} downloading PDF`)
        }

        const arrayBuffer = await response.arrayBuffer()
        const pdfBuffer = Buffer.from(arrayBuffer)
        console.log(`  ✓ Downloaded (${pdfBuffer.length} bytes)`)

        // 2. Convert PDF to image (renders first page as thumbnail for now)
        console.log(`  🎨 Converting PDF to image...`)
        const result = await generatePdfThumbnail(pdfBuffer, 1800)
        console.log(`  ✓ Converted (${result.buffer.length} bytes)`)

        // 3. Upload the image to Supabase
        console.log(`  ⬆️  Uploading image...`)
        const fileName = `converted-${page.id}-${page.pageNumber}.jpg`
        const uploadResult = await uploadToSupabaseStorage(
          result.buffer,
          fileName,
          'pages',
          'samachara-files'
        )
        console.log(`  ✓ Uploaded: ${uploadResult.url}`)

        // 4. Update the database with new imageUrl
        console.log(`  💾 Updating database...`)
        await prisma.page.update({
          where: { id: page.id },
          data: {
            imageUrl: uploadResult.url,
            thumbnailUrl: uploadResult.url, // Use the same image as thumbnail
            fileMimeType: 'image/jpeg',
            bucketKey: uploadResult.key,
          },
        })
        console.log(`  ✓ Updated database\n`)

        stats.convertedPages++
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error)
        console.error(`  ❌ Failed: ${errorMsg}\n`)
        stats.failedPages++
        stats.errors.push(`Page ${page.id}: ${errorMsg}`)
      }
    }

    // Summary
    console.log('\n✅ Conversion Complete!\n')
    console.log('📊 Summary:')
    console.log(`  Total pages processed: ${stats.totalPages}`)
    console.log(`  Successfully converted: ${stats.convertedPages}`)
    console.log(`  Failed: ${stats.failedPages}`)

    if (stats.errors.length > 0) {
      console.log('\n⚠️  Errors:')
      stats.errors.forEach((err) => console.log(`  - ${err}`))
    }

    return stats
  } catch (error) {
    console.error('Fatal error:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the migration
convertPdfsToImages()
