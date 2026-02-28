import { PrismaClient, RoleType } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import dotenv from 'dotenv'
dotenv.config()

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function assignAdminRole(email: string) {
  try {
    // Find the user
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        roles: {
          include: { role: true },
        },
      },
    })

    if (!user) {
      console.error(`User with email ${email} not found`)
      return
    }

    console.log(`Found user: ${user.email}`)
    console.log(`Current roles:`, user.roles.map(ur => ur.role.name))

    // Find or create ADMIN role
    let adminRole = await prisma.role.findUnique({
      where: { name: RoleType.ADMIN },
    })

    if (!adminRole) {
      adminRole = await prisma.role.create({
        data: {
          name: RoleType.ADMIN,
          description: 'Content and user management',
        },
      })
      console.log('Created ADMIN role')
    }

    // Check if user already has ADMIN role
    const hasAdminRole = user.roles.some(ur => ur.role.name === RoleType.ADMIN)
    
    if (hasAdminRole) {
      console.log('User already has ADMIN role')
      return
    }

    // Assign ADMIN role to user
    await prisma.userRole.create({
      data: {
        userId: user.id,
        roleId: adminRole.id,
      },
    })

    console.log(`✅ Successfully assigned ADMIN role to ${email}`)
    
    // Verify
    const updatedUser = await prisma.user.findUnique({
      where: { email },
      include: {
        roles: {
          include: { role: true },
        },
      },
    })
    
    console.log(`Updated roles:`, updatedUser?.roles.map(ur => ur.role.name))
  } catch (error) {
    console.error('Error assigning admin role:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Get email from command line argument
const email = process.argv[2]

if (!email) {
  console.error('Usage: npx tsx scripts/assign-admin-role.ts <email>')
  console.error('Example: npx tsx scripts/assign-admin-role.ts admin@example.com')
  process.exit(1)
}

assignAdminRole(email)

