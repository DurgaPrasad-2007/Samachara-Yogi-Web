import Link from 'next/link'
import { getLanguage } from '@/lib/get-language'
import { t } from '@/lib/i18n'
import { FileText, Newspaper, BookOpen } from 'lucide-react'

export default async function ManageContentPage() {
  const langType = await getLanguage()
  const lang = langType === 'TELUGU' ? 'TELUGU' : 'ENGLISH'

  return (
    <div className="space-y-4 sm:space-y-6 w-full">
      <div className="w-full">
        <h1 className={`text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
          {t('admin.manageContent', lang as any)}
        </h1>
        <p className="text-sm sm:text-base text-gray-600">Manage all content types</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <Link
          href="/admin/newspaper"
          className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-shadow touch-manipulation"
        >
          <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div className="p-2 sm:p-3 bg-blue-100 rounded-lg">
              <Newspaper className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold">Daily Newspaper</h2>
              <p className="text-gray-600 text-xs sm:text-sm">Manage newspaper issues</p>
            </div>
          </div>
        </Link>

        <Link
          href="/admin/magazine"
          className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-shadow touch-manipulation"
        >
          <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div className="p-2 sm:p-3 bg-purple-100 rounded-lg">
              <BookOpen className="w-6 h-6 sm:w-8 sm:h-8 text-purple-600" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold">Monthly Magazine</h2>
              <p className="text-gray-600 text-xs sm:text-sm">Manage magazine issues</p>
            </div>
          </div>
        </Link>
      </div>

      <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-6 h-6 text-gray-400" />
          <h2 className="text-xl font-bold">Content Overview</h2>
        </div>
        <p className="text-gray-600">
          Use this page to manage all your content. Navigate to specific sections using the cards above or the sidebar menu.
        </p>
      </div>
    </div>
  )
}



