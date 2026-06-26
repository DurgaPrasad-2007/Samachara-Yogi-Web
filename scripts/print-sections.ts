import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const section = await prisma.croppedSection.findFirst({
    orderBy: {
      createdAt: 'desc'
    },
    include: {
      page: true
    }
  })
  
  if (section) {
    console.log('Cropped Section details:')
    console.log(`x: ${section.x}, y: ${section.y}, w: ${section.width}, h: ${section.height}`)
    console.log('Page details:')
    console.log(`ID: ${section.page.id}, pageNumber: ${section.page.pageNumber}, width: ${section.page.width}, height: ${section.page.height}, file: ${section.page.fileName}`)
  } else {
    console.log('No section found')
  }
  
  await prisma.$disconnect()
}

main()
