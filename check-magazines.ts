import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const magazines = await prisma.magazineIssue.findMany({
        where: { status: 'PUBLISHED' },
        include: {
            pages: {
                select: { id: true, pageNumber: true, imageUrl: true },
                orderBy: { pageNumber: 'asc' },
            },
        },
        take: 3,
    })

    console.log('Published magazines:')
    magazines.forEach((mag) => {
        console.log(`\n${mag.title} (${mag.id})`)
        console.log(`  Pages: ${mag.pages.length}`)
        if (mag.pages.length > 0) {
            console.log(`  First page: ${mag.pages[0].imageUrl?.substring(0, 50)}...`)
        }
    })

    await prisma.$disconnect()
}

main().catch(console.error)
