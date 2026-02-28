import { PrismaClient, RoleType } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import dotenv from 'dotenv'
dotenv.config()

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

function generateRandomCode(length: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // Exclude confusing chars (0, O, I, 1)
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

async function main() {
  console.log('Seeding database...')

  // Create roles
  const roles = [
    { name: RoleType.SUPER_ADMIN, description: 'Full system access' },
    { name: RoleType.ADMIN, description: 'Content and user management' },
    { name: RoleType.EDITOR, description: 'Content creation and editing' },
    { name: RoleType.MODERATOR, description: 'Content moderation' },
    { name: RoleType.VIEWER, description: 'Read-only access' },
  ]

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: role,
    })
    console.log(`Created/Updated role: ${role.name}`)
  }

  // Create invite code for admin registration
  // Note: In production, generate secure random codes
  // This uses an environment variable or generates a random code
  const adminInviteCode = process.env.ADMIN_INVITE_CODE || generateRandomCode(12)
  await prisma.inviteCode.upsert({
    where: { code: adminInviteCode },
    update: {},
    create: {
      code: adminInviteCode,
      roleType: RoleType.ADMIN,
      isActive: true,
    },
  })
  console.log(`Created admin invite code: ${adminInviteCode}`)
  console.log('⚠️  IMPORTANT: Save this invite code securely! It will not be shown again.')

  // Create default cookie configurations
  const cookieConfigs = [
    {
      category: 'NECESSARY' as const,
      name: 'Necessary Cookies',
      description: 'Essential cookies required for the website to function',
      purpose: 'These cookies are essential for the website to function properly',
      defaultEnabled: true,
    },
    {
      category: 'ANALYTICS' as const,
      name: 'Analytics Cookies',
      description: 'Help us understand how visitors interact with our website',
      purpose: 'These cookies help us analyze website usage and improve user experience',
      defaultEnabled: false,
    },
    {
      category: 'FUNCTIONAL' as const,
      name: 'Functional Cookies',
      description: 'Enable enhanced functionality and personalization',
      purpose: 'These cookies enable enhanced functionality and personalization',
      defaultEnabled: false,
    },
    {
      category: 'MARKETING' as const,
      name: 'Marketing Cookies',
      description: 'Used to deliver personalized advertisements',
      purpose: 'These cookies are used to deliver personalized advertisements',
      defaultEnabled: false,
    },
  ]

  for (const config of cookieConfigs) {
    await prisma.cookieConfig.upsert({
      where: { category: config.category },
      update: {},
      create: config,
    })
    console.log(`Created/Updated cookie config: ${config.category}`)
  }

  console.log('Seeding completed!')
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

