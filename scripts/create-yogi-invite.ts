/**
 * Script to create the mandatory "YOGI" invite code
 * Run this with: npx tsx scripts/create-yogi-invite.ts
 */

import { PrismaClient, RoleType } from '../src/generated/prisma/client'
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

async function createYogiInvite() {
  console.log('🔑 Creating YOGI invite code...\n')

  try {
    // Check if YOGI invite code already exists
    const existing = await prisma.inviteCode.findUnique({
      where: { code: 'YOGI' },
    })

    if (existing) {
      console.log('✅ YOGI invite code already exists!')
      console.log(`   Code: ${existing.code}`)
      console.log(`   Role: ${existing.roleType}`)
      console.log(`   Active: ${existing.isActive}`)
      console.log(`   Used: ${existing.usedCount}/${existing.maxUses || 'unlimited'}`)
      
      // Update it to ensure it's active and has no expiration
      await prisma.inviteCode.update({
        where: { code: 'YOGI' },
        data: {
          isActive: true,
          expiresAt: null, // No expiration
          maxUses: null, // Unlimited uses
        },
      })
      console.log('✅ Updated YOGI invite code to be active with no expiration/limit')
      return
    }

    // Create the YOGI invite code
    const invite = await prisma.inviteCode.create({
      data: {
        code: 'YOGI',
        roleType: RoleType.VIEWER, // Default role for new users
        isActive: true,
        expiresAt: null, // No expiration
        maxUses: null, // Unlimited uses
      },
    })

    console.log('✅ Successfully created YOGI invite code!')
    console.log(`   Code: ${invite.code}`)
    console.log(`   Role: ${invite.roleType}`)
    console.log(`   Active: ${invite.isActive}`)
    console.log(`   Expires: Never`)
    console.log(`   Max Uses: Unlimited`)
    console.log('\n📝 Users can now register with invite code: YOGI')
  } catch (error: any) {
    console.error('❌ Error creating YOGI invite code:', error.message)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

createYogiInvite()

