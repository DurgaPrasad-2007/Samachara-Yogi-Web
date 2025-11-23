import { notFound } from 'next/navigation'
import { getNewspaperIssue } from '@/lib/queries'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { EpaperViewer } from '@/components/EpaperViewer'

// Force dynamic rendering for fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function EpaperPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const resolvedParams = await Promise.resolve(params)
  let issue = null
  
  try {
    issue = await getNewspaperIssue(resolvedParams.id)
  } catch (error: any) {
    // Log error and show not found
    console.error('Failed to fetch epaper issue:', error)
    notFound()
  }
  
  const lang = await getLanguage()

  if (!issue || issue.status !== 'PUBLISHED') {
    notFound()
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      <div className="mb-4 sm:mb-6">
        <h1 className={`text-2xl sm:text-3xl font-bold mb-2 text-gray-900 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {issue.title}
        </h1>
        <p className="text-sm sm:text-base text-gray-600">
          {new Date(issue.date).toLocaleDateString(lang === LanguageType.TELUGU ? 'te-IN' : 'en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>
      <EpaperViewer issue={issue} pages={issue.pages} />
    </div>
  )
}
