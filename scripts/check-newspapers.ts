import { prisma } from '@/lib/prisma'

async function main() {
    console.log('Checking published newspapers with pages...\n')

    const newspapers = await prisma.newspaperIssue.findMany({
        where: { status: 'PUBLISHED' },
        include: {
            pages: {
                select: { id: true, pageNumber: true, imageUrl: true },
                orderBy: { pageNumber: 'asc' },
            },
        },
        take: 3,
    })

    if (!newspapers || newspapers.length === 0) {
        console.log('❌ No published newspapers found!')
    } else {
        console.log(`✅ Found ${newspapers.length} published newspapers\n`)
        newspapers.forEach((paper, i) => {
            console.log(`${i + 1}. ${paper.title} (ID: ${paper.id})`)
            console.log(`   Pages: ${paper.pages.length}`)
        })
    }

    await prisma.$disconnect()
}

main().catch((e) => {
    console.error('Error:', e.message)
    process.exit(1)
})
