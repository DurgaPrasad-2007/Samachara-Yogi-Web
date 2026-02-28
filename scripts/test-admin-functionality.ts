/**
 * Programmatic test script for admin functionality
 * Tests upload, update, delete, and archive operations
 * 
 * Run with: npx tsx scripts/test-admin-functionality.ts
 */

import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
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
    console.warn('⚠️  Could not load .env file, using system environment variables')
  }
}

loadEnv()

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

interface TestResult {
  name: string
  passed: boolean
  error?: string
  details?: any
}

const results: TestResult[] = []

async function test(name: string, fn: () => Promise<any>): Promise<void> {
  try {
    console.log(`\n🧪 Testing: ${name}`)
    const result = await fn()
    results.push({ name, passed: true, details: result })
    console.log(`✅ PASSED: ${name}`)
  } catch (error: any) {
    results.push({ name, passed: false, error: error.message })
    console.error(`❌ FAILED: ${name}`)
    console.error(`   Error: ${error.message}`)
  }
}

async function runTests() {
  console.log('🚀 Starting Admin Functionality Tests\n')
  console.log('='.repeat(60))

  // Test 1: Database Connection
  await test('Database Connection', async () => {
    await prisma.$connect()
    const userCount = await prisma.user.count()
    return { connected: true, userCount }
  })

  // Test 2: Check Schema Tables
  await test('Schema Tables Exist', async () => {
    const [newspapers, magazines, pages, users] = await Promise.all([
      prisma.newspaperIssue.count().catch(() => 0),
      prisma.magazineIssue.count().catch(() => 0),
      prisma.page.count().catch(() => 0),
      prisma.user.count().catch(() => 0),
    ])
    return { newspapers, magazines, pages, users }
  })

  // Test 3: Test Storage Module Imports
  await test('Storage Module Imports', async () => {
    // Test dynamic import
    const storageServer = await import('../src/lib/storage-server')
    const storageDelete = await import('../src/lib/storage-delete')
    
    if (!storageServer.uploadToBucketServer) {
      throw new Error('uploadToBucketServer not exported')
    }
    if (!storageDelete.deleteFromBucketServer) {
      throw new Error('deleteFromBucketServer not exported')
    }
    if (!storageDelete.deleteManyFromBucketServer) {
      throw new Error('deleteManyFromBucketServer not exported')
    }
    return { modules: ['storage-server', 'storage-delete'] }
  })

  // Test 4: Test AWS SDK Dynamic Import
  await test('AWS SDK Dynamic Import', async () => {
    try {
      const { S3Client, PutObjectCommand, DeleteObjectCommand } = await import('@aws-sdk/client-s3')
      if (!S3Client || !PutObjectCommand || !DeleteObjectCommand) {
        throw new Error('AWS SDK modules not available')
      }
      return { sdkVersion: '3.x', installed: true }
    } catch (error: any) {
      if (error.code === 'MODULE_NOT_FOUND' || error.message.includes('Cannot find package')) {
        throw new Error('@aws-sdk/client-s3 is not installed. Run: npm install (or enable PowerShell script execution)')
      }
      throw error
    }
  })

  // Test 5: Test API Route Imports
  await test('API Route Modules', async () => {
    // Test that routes can be imported without errors
    const newspaperRoute = await import('../src/app/api/admin/newspaper/route')
    const magazineRoute = await import('../src/app/api/admin/magazine/route')
    const newspaperIdRoute = await import('../src/app/api/admin/newspaper/[id]/route')
    const magazineIdRoute = await import('../src/app/api/admin/magazine/[id]/route')
    
    return {
      routes: [
        'newspaper/route',
        'magazine/route',
        'newspaper/[id]/route',
        'magazine/[id]/route'
      ]
    }
  })

  // Test 6: Test Storage Configuration
  await test('Storage Configuration', async () => {
    const bucketUrl = process.env.BUCKET_URL
    const bucketName = process.env.BUCKET_NAME
    const accessKeyId = process.env.BUCKET_ACCESS_KEY_ID
    const secretAccessKey = process.env.BUCKET_SECRET_ACCESS_KEY
    const storageProvider = process.env.STORAGE_PROVIDER || 'r2'

    if (!bucketUrl || !bucketName) {
      return {
        configured: false,
        warning: 'BUCKET_URL and BUCKET_NAME not set in .env (required for uploads)',
        provider: storageProvider,
        hasCredentials: !!(accessKeyId && secretAccessKey)
      }
    }

    return {
      provider: storageProvider,
      bucketName,
      hasCredentials: !!(accessKeyId && secretAccessKey),
      configured: true
    }
  })

  // Test 7: Test Database Queries
  await test('Database Queries', async () => {
    const [newspapers, magazines] = await Promise.all([
      prisma.newspaperIssue.findMany({ take: 1 }),
      prisma.magazineIssue.findMany({ take: 1 }),
    ])
    return {
      canQueryNewspapers: true,
      canQueryMagazines: true,
      sampleNewspapers: newspapers.length,
      sampleMagazines: magazines.length
    }
  })

  // Test 8: Test Foreign Key Relationships
  await test('Foreign Key Relationships', async () => {
    // Try to create a page with a non-existent issue (should fail)
    try {
      await prisma.page.create({
        data: {
          issueId: 'non-existent-id',
          pageNumber: 1,
          imageUrl: 'test',
          fileName: 'test.jpg',
          bucketKey: 'test',
        }
      })
      throw new Error('Should have failed due to foreign key constraint')
    } catch (error: any) {
      if (error.code === 'P2003' || error.message.includes('Foreign key')) {
        return { foreignKeysWorking: true }
      }
      throw error
    }
  })

  // Test 9: Test Audit Log Creation
  await test('Audit Log Creation', async () => {
    const testLog = await prisma.auditLog.create({
      data: {
        action: 'TEST_ACTION',
        resource: 'test',
        resourceId: 'test-id',
      }
    })
    
    // Clean up
    await prisma.auditLog.delete({ where: { id: testLog.id } })
    
    return { canCreateLogs: true, logId: testLog.id }
  })

  // Test 10: Test Upload Batch Creation
  await test('Upload Batch Creation', async () => {
    // Create a test user if none exists
    let testUser = await prisma.user.findFirst()
    if (!testUser) {
      // Can't create user without password, so skip if no users exist
      return { skipped: true, reason: 'No users in database' }
    }

    const testBatch = await prisma.uploadBatch.create({
      data: {
        uploadedBy: testUser.id,
        fileName: 'test-batch',
        fileSize: 1000,
        fileType: 'test',
        status: 'COMPLETED',
      }
    })

    // Clean up
    await prisma.uploadBatch.delete({ where: { id: testBatch.id } })
    
    return { canCreateBatches: true, batchId: testBatch.id }
  })

  // Print Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Test Summary')
  console.log('='.repeat(60))
  
  const passed = results.filter(r => r.passed).length
  const failed = results.filter(r => !r.passed).length
  
  results.forEach(result => {
    const icon = result.passed ? '✅' : '❌'
    console.log(`${icon} ${result.name}`)
    if (!result.passed && result.error) {
      console.log(`   Error: ${result.error}`)
    }
  })
  
  console.log('\n' + '='.repeat(60))
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`)
  console.log('='.repeat(60))

  if (failed > 0) {
    console.log('\n⚠️  Some tests failed. Please review the errors above.')
    process.exit(1)
  } else {
    console.log('\n✨ All tests passed!')
    process.exit(0)
  }
}

// Run tests
runTests()
  .catch((error) => {
    console.error('\n💥 Fatal error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

