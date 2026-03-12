import { prisma } from '../src/lib/prisma'

async function main() {
  // All newspapers (last 10, any status)
  const all = await prisma.newspaperIssue.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: { id: true, title: true, date: true, status: true, language: true, createdAt: true, pages: { take: 1, select: { thumbnailUrl: true, imageUrl: true } } }
  })
  console.log('\n=== LATEST 10 NEWSPAPERS IN DB ===')
  all.forEach(n => {
    const d = new Date(n.date)
    console.log(`  [${n.status}] [${n.language}] "${n.title}" date=${d.toISOString().split('T')[0]} pages=${n.pages.length} created=${new Date(n.createdAt).toISOString()}`)
  })

  // Today's match
  const now = new Date()
  const todayStart = new Date(now); todayStart.setHours(0,0,0,0)
  const todayEnd = new Date(todayStart.getTime() + 86400000)
  console.log(`\n=== TODAY IS: ${now.toISOString()} ===`)
  console.log(`=== Looking for date >= ${todayStart.toISOString()} AND < ${todayEnd.toISOString()} ===`)

  const todayTelugu = await prisma.newspaperIssue.findFirst({
    where: { status: 'PUBLISHED', language: 'TELUGU', date: { gte: todayStart, lt: todayEnd } }
  })
  console.log("Today's Telugu newspaper:", todayTelugu ? `FOUND: ${todayTelugu.title}` : 'NOT FOUND')

  const todayEnglish = await prisma.newspaperIssue.findFirst({
    where: { status: 'PUBLISHED', language: 'ENGLISH', date: { gte: todayStart, lt: todayEnd } }
  })
  console.log("Today's English newspaper:", todayEnglish ? `FOUND: ${todayEnglish.title}` : 'NOT FOUND')

  const todayAny = await prisma.newspaperIssue.findFirst({
    where: { status: 'PUBLISHED', date: { gte: todayStart, lt: todayEnd } }
  })
  console.log("Today's newspaper (any lang):", todayAny ? `FOUND: ${todayAny.title}` : 'NOT FOUND')

  // Recent 5 published
  const recent = await prisma.newspaperIssue.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { date: 'desc' },
    take: 5,
    select: { id: true, title: true, date: true, language: true }
  })
  console.log('\n=== RECENT 5 PUBLISHED NEWSPAPERS ===')
  recent.forEach(n => console.log(`  [${n.language}] "${n.title}" date=${new Date(n.date).toISOString().split('T')[0]}`))

  // Magazine check too
  const mags = await prisma.magazineIssue.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, title: true, month: true, year: true, status: true, language: true, createdAt: true }
  })
  console.log('\n=== LATEST 5 MAGAZINES IN DB ===')
  mags.forEach(m => console.log(`  [${m.status}] [${m.language}] "${m.title}" ${m.month}/${m.year}`))

  const nowMonth = now.getMonth() + 1
  const nowYear = now.getFullYear()
  const thisMag = await prisma.magazineIssue.findFirst({
    where: { status: 'PUBLISHED', month: nowMonth, year: nowYear }
  })
  console.log(`\nThis month's magazine (${nowMonth}/${nowYear}):`, thisMag ? `FOUND: ${thisMag.title} [${thisMag.language}]` : 'NOT FOUND')

  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })
