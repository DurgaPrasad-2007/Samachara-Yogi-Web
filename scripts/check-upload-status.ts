/**
 * Script to check upload status and help debug why content isn't showing
 * Run with: npx tsx scripts/check-upload-status.ts
 */

import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import * as dotenv from 'dotenv'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

// Load .env file
const envPath = join(process.cwd(), '.env')
if (existsSync(envPath)) {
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

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function checkUploadStatus() {
  console.log('🔍 Checking Upload Status...\n')

  try {
    // Check all newspaper issues
    const allNewspapers = await prisma.newspaperIssue.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        pages: {
          take: 1,
        },
      },
    })

    console.log(`📰 Found ${allNewspapers.length} newspaper issues (last 10):\n`)
    
    allNewspapers.forEach((issue, index) => {
      console.log(`${index + 1}. "${issue.title}"`)
      console.log(`   Status: ${issue.status}`)
      console.log(`   Date: ${new Date(issue.date).toLocaleDateString()}`)
      console.log(`   Language: ${issue.language}`)
      console.log(`   Pages: ${issue.pages.length}`)
      console.log(`   Created: ${new Date(issue.createdAt).toLocaleString()}`)
      console.log('')
    })

    // Check all magazine issues
    const allMagazines = await prisma.magazineIssue.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        pages: {
          take: 1,
        },
      },
    })

    console.log(`📚 Found ${allMagazines.length} magazine issues (last 10):\n`)
    
    allMagazines.forEach((issue, index) => {
      console.log(`${index + 1}. "${issue.title}"`)
      console.log(`   Status: ${issue.status}`)
      console.log(`   Month/Year: ${issue.month}/${issue.year}`)
      console.log(`   Language: ${issue.language}`)
      console.log(`   Pages: ${issue.pages.length}`)
      console.log(`   Created: ${new Date(issue.createdAt).toLocaleString()}`)
      console.log('')
    })

    // Check PUBLISHED issues
    const publishedNewspapers = await prisma.newspaperIssue.count({
      where: { status: 'PUBLISHED' },
    })

    const publishedMagazines = await prisma.magazineIssue.count({
      where: { status: 'PUBLISHED' },
    })

    console.log(`\n✅ PUBLISHED Issues:`)
    console.log(`   Newspapers: ${publishedNewspapers}`)
    console.log(`   Magazines: ${publishedMagazines}`)

    // Check today's date match
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

    const todaysNewspapers = await prisma.newspaperIssue.count({
      where: {
        status: 'PUBLISHED',
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
    })

    console.log(`\n📅 Today's Newspapers (PUBLISHED): ${todaysNewspapers}`)
    console.log(`   Today's date: ${today.toLocaleDateString()}`)

    // Check this month's magazines
    const currentMonth = new Date().getMonth() + 1
    const currentYear = new Date().getFullYear()

    const thisMonthsMagazines = await prisma.magazineIssue.count({
      where: {
        status: 'PUBLISHED',
        month: currentMonth,
        year: currentYear,
      },
    })

    console.log(`\n📅 This Month's Magazines (PUBLISHED): ${thisMonthsMagazines}`)
    console.log(`   Current month/year: ${currentMonth}/${currentYear}`)

    // Recommendations
    console.log(`\n💡 Recommendations:`)
    
    if (publishedNewspapers === 0 && allNewspapers.length > 0) {
      console.log(`   ⚠️  You have ${allNewspapers.length} newspaper(s) but none are PUBLISHED.`)
      console.log(`   → Change status to PUBLISHED in admin panel to make them visible.`)
    }

    if (publishedMagazines === 0 && allMagazines.length > 0) {
      console.log(`   ⚠️  You have ${allMagazines.length} magazine(s) but none are PUBLISHED.`)
      console.log(`   → Change status to PUBLISHED in admin panel to make them visible.`)
    }

    if (todaysNewspapers === 0 && publishedNewspapers > 0) {
      console.log(`   ⚠️  You have ${publishedNewspapers} PUBLISHED newspaper(s) but none match today's date.`)
      console.log(`   → The landing page will show the most recent PUBLISHED issue instead.`)
    }

    if (thisMonthsMagazines === 0 && publishedMagazines > 0) {
      console.log(`   ⚠️  You have ${publishedMagazines} PUBLISHED magazine(s) but none match this month.`)
      console.log(`   → The landing page will show the most recent PUBLISHED magazine instead.`)
    }

  } catch (error: any) {
    console.error('❌ Error:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

checkUploadStatus()

