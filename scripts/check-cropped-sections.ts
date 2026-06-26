import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  try {
    const count = await prisma.croppedSection.count()
    console.log('Successfully connected. CroppedSection count:', count)
  } catch (error) {
    console.error('Error querying CroppedSection:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()
