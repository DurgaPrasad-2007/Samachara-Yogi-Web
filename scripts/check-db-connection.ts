/**
 * Script to check database connection and help set up DATABASE_URL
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

async function checkConnection() {
  console.log('🔍 Checking database connection...\n')

  // Check if DATABASE_URL is set
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL is not set in your .env file!\n')
    console.log('📝 To fix this:\n')
    const projectRef = process.env.SUPABASE_PROJECT_REF || 'your-project-ref'
    console.log('1. Go to: https://supabase.com/dashboard/project/[YOUR_PROJECT_REF]')
    console.log('2. Click: Settings → Database')
    console.log('3. Scroll to: Connection string')
    console.log('4. Click: Connection pooling tab')
    console.log('5. Copy the URI (it looks like:)')
    console.log(`   postgresql://postgres:[PASSWORD]@db.${projectRef}.supabase.co:5432/postgres?pgbouncer=true`)
    console.log('6. Replace [PASSWORD] with your actual database password')
    console.log('7. Add to your .env file:\n')
    console.log(`   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.${projectRef}.supabase.co:5432/postgres?pgbouncer=true"\n`)
    console.log('💡 If you forgot your password:')
    console.log('   - Go to Settings → Database → Reset database password')
    process.exit(1)
  }

  // Check if password placeholder is still there
  if (process.env.DATABASE_URL.includes('[PASSWORD]') || process.env.DATABASE_URL.includes('[YOUR-PASSWORD]')) {
    console.error('❌ DATABASE_URL still contains password placeholder!\n')
    console.log('📝 Replace [PASSWORD] or [YOUR-PASSWORD] with your actual database password\n')
    process.exit(1)
  }

  // Test connection
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
  const prisma = new PrismaClient({ adapter })
  
  try {
    console.log('🔄 Attempting to connect...')
    await prisma.$connect()
    console.log('✅ Successfully connected to database!\n')
    
    // Test a simple query
    const result = await prisma.$queryRaw`SELECT 1 as test`
    console.log('✅ Database query test passed\n')
    
    // Check if tables exist
    const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename
    `
    
    if (tables.length > 0) {
      console.log(`✅ Found ${tables.length} tables in database:`)
      tables.slice(0, 10).forEach(table => {
        console.log(`   - ${table.tablename}`)
      })
      if (tables.length > 10) {
        console.log(`   ... and ${tables.length - 10} more`)
      }
    } else {
      console.log('⚠️  No tables found. You may need to run migrations.')
    }
    
    console.log('\n✅ Database connection is working correctly!')
    
  } catch (error: any) {
    console.error('❌ Failed to connect to database\n')
    console.error('Error:', error.message)
    console.error('Error Code:', error.code || 'Unknown')
    
    // Show current DATABASE_URL (masked)
    if (process.env.DATABASE_URL) {
      const url = process.env.DATABASE_URL
      const masked = url.replace(/:([^:@]+)@/, ':****@')
      console.error('\n📋 Current DATABASE_URL (masked):', masked)
      
      // Check for common issues
      if (!url.includes('pgbouncer=true') && !url.includes('pooler')) {
        console.error('\n⚠️  WARNING: Your connection string doesn\'t include pgbouncer=true or pooler!')
        console.error('   This might cause connection issues.')
      }
      
      if (url.includes('@db.') && !url.includes('pooler')) {
        console.error('\n💡 TIP: Try using the Connection Pooler URL instead:')
        console.error('   Format: postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres')
      }
    }
    
    if (error.code === 'P1001') {
      const projectRef = process.env.SUPABASE_PROJECT_REF || '[YOUR_PROJECT_REF]'
      console.error('\n🔧 Troubleshooting Steps:\n')
      console.error('1. ✅ Check Password:')
      console.error(`   - Go to: https://supabase.com/dashboard/project/${projectRef}`)
      console.error('   - Settings → Database → Reset database password')
      console.error('   - Copy the new password and update DATABASE_URL\n')
      
      console.error('2. ✅ Try Connection Pooler URL (Recommended):')
      console.error('   - In Supabase Dashboard → Settings → Database')
      console.error('   - Connection string → Connection pooling tab')
      console.error('   - Copy the URI (should include "pooler.supabase.com:6543")\n')
      
      console.error('3. ✅ URL Encode Special Characters in Password:')
      console.error('   - If password has special chars (@, #, $, %, etc.), URL encode them')
      console.error('   - @ becomes %40, # becomes %23, $ becomes %24, etc.\n')
      
      console.error('4. ✅ Check Connection String Format:')
      console.error(`   Correct: postgresql://postgres:[PASSWORD]@db.${projectRef}.supabase.co:5432/postgres?pgbouncer=true`)
      console.error(`   OR: postgresql://postgres.${projectRef}:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres\n`)
      
      console.error('5. ✅ Verify Project Status:')
      console.error('   - Make sure project is ACTIVE (not paused)')
      console.error(`   - Check: https://supabase.com/dashboard/project/${projectRef}\n`)
    }
    
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

checkConnection().catch(console.error)

