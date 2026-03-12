import { prisma } from '@/lib/prisma'

async function main() {
    console.log('Checking published magazines with pages...\n')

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

    if (!magazines || magazines.length === 0) {
        console.log('❌ No published magazines found!')
        const allMags = await prisma.magazineIssue.findMany({ take: 3 })
        console.log('\n📋 All magazines (by status):')
        allMags.forEach((mag) => {
            console.log(`  - ${mag.title} (${mag.status})`)
        })
    } else {
        console.log(`✅ Found ${magazines.length} published magazines\n`)
        magazines.forEach((mag, i) => {
            console.log(`${i + 1}. ${mag.title} (ID: ${mag.id})`)
            console.log(`   Pages: ${mag.pages.length}`)
            if (mag.pages.length > 0) {
                const url = mag.pages[0].imageUrl
                console.log(`   First image: ${url?.substring(0, 80)}...`)
            } else {
                console.log(`   ⚠️  No pages found!`)
            }
            console.log()
        })
    }

    await prisma.$disconnect()
}

main().catch((e) => {
    console.error('Error:', e.message)
    process.exit(1)
})
