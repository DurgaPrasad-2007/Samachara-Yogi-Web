import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { EpaperViewer } from '@/components/EpaperViewer'
import { withPrismaRetry } from '@/lib/prisma-helper'

async function getMagazine(id: string) {
  return await withPrismaRetry(() =>
    prisma.magazineIssue.findUnique({
      where: { id },
      include: {
        pages: {
          orderBy: { pageNumber: 'asc' },
        },
      },
    })
  )
}

// Force dynamic rendering for fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function MagazinePage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const resolvedParams = await Promise.resolve(params)
  let magazine = null
  
  try {
    magazine = await getMagazine(resolvedParams.id)
  } catch (error: any) {
    // Log error and show not found
    console.error('Failed to fetch magazine issue:', error)
    notFound()
  }
  
  const lang = await getLanguage()

  if (!magazine || magazine.status !== 'PUBLISHED') {
    notFound()
  }

  const translations = {
    TELUGU: {
      issue: 'సంచిక',
    },
    ENGLISH: {
      issue: 'Issue',
    },
  }

  const t = translations[lang]

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className={`text-3xl font-bold mb-2 text-gray-900 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {magazine.title}
        </h1>
        <p className="text-gray-600">
          {new Date(magazine.year, magazine.month - 1).toLocaleDateString(lang === LanguageType.TELUGU ? 'te-IN' : 'en-US', {
            year: 'numeric',
            month: 'long',
          })}
          {magazine.issueNumber && ` - ${t.issue} ${magazine.issueNumber}`}
        </p>
      </div>
      <EpaperViewer 
        issue={{
          id: magazine.id,
          title: magazine.title,
          date: new Date(magazine.year, magazine.month - 1),
        }} 
        pages={magazine.pages} 
      />
    </div>
  )
}

