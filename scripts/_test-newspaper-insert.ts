import { prisma } from '../src/lib/prisma'

async function main() {
  console.log('Testing newspaper DB insert...')

  try {
    // Use a test date far in the future to avoid conflicts
    const testDate = new Date('2099-01-01T00:00:00.000Z')
    
    const issue = await prisma.$transaction(async (tx) => {
      const created = await tx.newspaperIssue.create({
        data: {
          date: testDate,
          title: 'TEST NEWSPAPER - DELETE ME',
          edition: null,
          language: 'ENGLISH',
          status: 'DRAFT',
          publishedAt: null,
          publishedBy: null,
        },
      })
      console.log('Created issue:', created.id)

      await tx.page.createMany({
        data: [
          {
            issueId: created.id,
            pageNumber: 1,
            imageUrl: 'https://example.com/test.jpg',
            thumbnailUrl: 'https://example.com/test-thumb.jpg',
            pdfUrl: null,
            fileMimeType: 'image/jpeg',
            fileName: 'test.jpg',
            bucketKey: 'test/key/1.jpg',
            thumbnailKey: null,
          },
        ],
      })
      console.log('Created page')
      return created
    })

    console.log('✓ Full transaction SUCCESS - issue id:', issue.id)

    // Clean up
    await prisma.page.deleteMany({ where: { issueId: issue.id } })
    await prisma.newspaperIssue.delete({ where: { id: issue.id } })
    console.log('✓ Cleaned up test record')

    // Show what's in the DB
    const total = await prisma.newspaperIssue.count()
    console.log('\nTotal newspapers in DB now:', total)
    
    const magazines = await prisma.magazineIssue.count()
    console.log('Total magazines in DB:', magazines)

  } catch (err: any) {
    console.error('✗ FAILED:', err.message)
    console.error(err)
  }
  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })
