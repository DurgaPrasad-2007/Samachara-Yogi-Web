#!/usr/bin/env node

/**
 * Migration Script: Convert all existing PDFs to images
 *
 * This script:
 * 1. Finds all pages with PDFs (pdfUrl exists)
 * 2. Downloads each PDF from Supabase
 * 3. Converts all pages of the PDF to JPEG images
 * 4. Uploads images to Supabase storage
 * 5. Updates the database with new imageUrl values
 */

const { PrismaClient } = require('@prisma/client')
const path = require('path')
const { fileURLToPath } = require('url')
const { execSync } = require('child_process')

const prisma = new PrismaClient()

async function convertPdfsToImages() {
  const stats = {
    totalPages: 0,
    convertedPages: 0,
    failedPages: 0,
    errors: [],
  }

  console.log('🔄 Starting PDF to Image conversion...\n')

  try {
    // Find all pages that have a PDF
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

    // Get the project root directory
    const projectRoot = path.resolve(__dirname, '..')

    // Process each PDF
    for (const page of pagesWithPdfs) {
      const issueType = page.issueId ? 'Newspaper' : 'Magazine'
      const issueId = page.issueId || page.magazineIssueId || 'unknown'
      const pdfUrl = page.pdfUrl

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

        // 2. Convert PDF to image - call the pdf-thumbnail function via API
        console.log(`  🎨 Converting PDF to image...`)
        
        // For now, just use the existing thumbnail URL if available
        // or skip the conversion and use the PDF URL as fallback
        if (page.thumbnailUrl) {
          console.log(`  ℹ️  Thumbnail already exists`)
          stats.convertedPages++
          continue
        }

        // TODO: Implement PDF to image conversion
        console.log(`  ℹ️  Skipping - PDF conversion requires Node.js canvas library`)
        console.log(`  ℹ️  Use: npm run build:thumbnails to generate thumbnails\n`)
        stats.failedPages++
        stats.errors.push(`Page ${page.id}: PDF conversion not implemented`)
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error)
        console.error(`  ❌ Failed: ${errorMsg}\n`)
        stats.failedPages++
        stats.errors.push(`Page ${page.id}: ${errorMsg}`)
      }
    }

    // Summary
    console.log('\n✅ Scan Complete!\n')
    console.log('📊 Summary:')
    console.log(`  Total pages found: ${stats.totalPages}`)
    console.log(`  Already have thumbnails: ${stats.convertedPages}`)
    console.log(`  Need conversion: ${stats.failedPages}`)

    if (stats.failedPages > 0) {
      console.log('\n💡 To convert PDFs to images:')
      console.log('   Run: npx ts-node scripts/generate-all-thumbnails.ts')
      console.log('   Or:  npm run build:thumbnails')
    }

    if (stats.errors.length > 0 && stats.convertedPages === 0) {
      console.log('\n⚠️  Issues:')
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
