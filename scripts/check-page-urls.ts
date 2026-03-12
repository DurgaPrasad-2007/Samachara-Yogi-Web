import { prisma } from '@/lib/prisma'

async function main() {
    console.log('Checking magazine page URLs...\n')

    const pages = await prisma.magazinePage.findMany({
        where: {
            issue: {
                status: 'PUBLISHED',
            },
        },
        select: {
            id: true,
            pageNumber: true,
            imageUrl: true,
            pdfUrl: true,
            thumbnailUrl: true,
            issue: {
                select: { title: true },
            },
        },
        take: 5,
    })

    pages.forEach((page) => {
        console.log(`📄 ${page.issue?.title} - Page ${page.pageNumber}`)
        console.log(`   imageUrl ends with: ...${page.imageUrl?.substring((page.imageUrl?.length || 0) - 30)}`)
        console.log(`   URL type: ${page.imageUrl?.includes('.PDF') || page.imageUrl?.includes('.pdf') ? '❌ PDF' : '✅ Image'}`)
        console.log()
    })

    await prisma.$disconnect()
}

main().catch((e) => {
    console.error('Error:', e.message)
    process.exit(1)
})
