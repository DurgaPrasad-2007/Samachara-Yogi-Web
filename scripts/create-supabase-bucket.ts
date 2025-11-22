/**
 * Script to create Supabase Storage Bucket
 * Run this with: npx tsx scripts/create-supabase-bucket.ts
 */

import { createClient } from '@supabase/supabase-js'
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

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase configuration!')
  console.error('Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

async function createBucket() {
  const bucketName = 'samachara-files'
  
  console.log('🪣 Creating Supabase Storage Bucket...\n')
  console.log(`Bucket Name: ${bucketName}`)
  console.log(`Supabase URL: ${supabaseUrl}\n`)

  try {
    // Check if bucket already exists
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()
    
    if (listError) {
      console.error('❌ Error listing buckets:', listError.message)
      process.exit(1)
    }

    const existingBucket = buckets?.find(b => b.name === bucketName)
    
    if (existingBucket) {
      console.log('✅ Bucket already exists!')
      console.log(`   Name: ${existingBucket.name}`)
      console.log(`   Public: ${existingBucket.public}`)
      console.log(`   Created: ${existingBucket.created_at}`)
      
      // Update bucket to ensure it's public for reads
      const { error: updateError } = await supabase.storage.updateBucket(bucketName, {
        public: true,
        fileSizeLimit: 52428800, // 50MB
        allowedMimeTypes: [
          'image/jpeg',
          'image/png',
          'image/webp',
          'image/gif',
          'application/pdf',
        ],
      })

      if (updateError) {
        console.warn('⚠️  Warning: Could not update bucket settings:', updateError.message)
      } else {
        console.log('✅ Updated bucket settings (public read, 50MB limit)')
      }
      
      return
    }

    // Create the bucket
    const { data, error } = await supabase.storage.createBucket(bucketName, {
      public: true, // Allow public read access
      fileSizeLimit: 52428800, // 50MB max file size
      allowedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'application/pdf',
      ],
    })

    if (error) {
      console.error('❌ Error creating bucket:', error.message)
      process.exit(1)
    }

    console.log('✅ Successfully created storage bucket!')
    console.log(`   Name: ${bucketName}`)
    console.log(`   Public: true`)
    console.log(`   Max File Size: 50MB`)
    console.log(`   Allowed Types: JPEG, PNG, WebP, GIF, PDF`)
    console.log('\n📝 Next steps:')
    console.log('1. Make sure your .env file has:')
    console.log('   NEXT_PUBLIC_SUPABASE_URL="your-supabase-url"')
    console.log('   NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"')
    console.log('   SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"')
    console.log('\n2. The bucket is ready to use!')
  } catch (error: any) {
    console.error('❌ Unexpected error:', error.message)
    process.exit(1)
  }
}

createBucket()

