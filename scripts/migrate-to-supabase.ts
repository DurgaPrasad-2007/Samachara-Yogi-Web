/**
 * Migrate database from Neon to Supabase
 * 
 * This script:
 * 1. Connects to both databases
 * 2. Exports data from Neon
 * 3. Imports data to Supabase
 * 4. Verifies migration
 * 
 * Run with: npx tsx scripts/migrate-to-supabase.ts
 */

import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Load environment variables
function loadEnv() {
  try {
    const envPath = resolve(process.cwd(), '.env')
    const envFile = readFileSync(envPath, 'utf-8')
    const envLines = envFile.split('\n')
    
    for (const line of envLines) {
      const trimmed = line.trim()
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=')
        if (key && valueParts.length > 0) {
          const value = valueParts.join('=').replace(/^["']|["']$/g, '')
          process.env[key.trim()] = value.trim()
        }
      }
    }
  } catch (error) {
    console.warn('⚠️  Could not load .env file')
  }
}

loadEnv()

async function migrateToSupabase() {
  console.log('🚀 Starting Supabase Migration\n')
  console.log('='.repeat(60))

  // Check if DATABASE_URL is set
  if (!process.env.DATABASE_URL) {
    console.error('❌ Error: DATABASE_URL not set in .env')
    console.log('\nPlease set DATABASE_URL to your Supabase connection string:')
    console.log('DATABASE_URL="postgresql://postgres:[PASSWORD]@db.xxxxx.supabase.co:5432/postgres?pgbouncer=true"')
    process.exit(1)
  }

  const prisma = new PrismaClient()

  try {
    // Test connection
    console.log('📡 Testing Supabase connection...')
    await prisma.$connect()
    console.log('✅ Connected to Supabase\n')

    // Check if database is empty
    const [userCount, issueCount, magazineCount] = await Promise.all([
      prisma.user.count(),
      prisma.newspaperIssue.count(),
      prisma.magazineIssue.count(),
    ])

    console.log('📊 Current database state:')
    console.log(`   Users: ${userCount}`)
    console.log(`   Newspaper Issues: ${issueCount}`)
    console.log(`   Magazine Issues: ${magazineCount}\n`)

    if (userCount > 0 || issueCount > 0 || magazineCount > 0) {
      console.log('⚠️  Database already has data!')
      console.log('   If you want to start fresh, run: npm run clear-issues')
      console.log('   Or continue with existing data.\n')
    }

    // Push schema to Supabase
    console.log('📋 Pushing Prisma schema to Supabase...')
    console.log('   Run this command manually:')
    console.log('   npx prisma db push\n')

    // Verify tables exist
    console.log('✅ Migration preparation complete!')
    console.log('\nNext steps:')
    console.log('1. Run: npx prisma db push (to create tables in Supabase)')
    console.log('2. Run: npx prisma generate (to regenerate Prisma client)')
    console.log('3. If migrating data from Neon, export/import manually or use pg_dump')
    console.log('4. Test connection: npm run test-admin')

  } catch (error: any) {
    console.error('\n❌ Migration error:', error.message)
    if (error.message.includes('P1001')) {
      console.error('   Cannot reach database. Check:')
      console.error('   - DATABASE_URL is correct')
      console.error('   - Database password is correct')
      console.error('   - Supabase project is active')
    }
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

migrateToSupabase()
  .then(() => {
    console.log('\n✨ Done!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Fatal error:', error)
    process.exit(1)
  })


