import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { t } from '@/lib/i18n'
import { Plus, Calendar, FileText } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getNewspapers() {
  return await withPrismaRetry(() =>
    prisma.newspaperIssue.findMany({
      orderBy: { date: 'desc' },
      select: {
        id: true,
        title: true,
        date: true,
        edition: true,
        language: true,
        status: true,
        createdAt: true,
        pages: {
          take: 1,
          orderBy: { pageNumber: 'asc' },
          select: {
            thumbnailUrl: true,
            imageUrl: true,
          },
        },
      },
    })
  )
}

export default async function NewspaperManagementPage() {
  const newspapers = await getNewspapers()
  const langType = await getLanguage()
  const lang = langType === 'TELUGU' ? 'TELUGU' : 'ENGLISH'

  return (
    <div className="space-y-4 sm:space-y-6 w-full">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 w-full">
        <div className="flex-1 min-w-0">
          <h1 className={`text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
            {t('admin.newspaperManagement', lang as any)}
          </h1>
          <p className="text-sm sm:text-base text-gray-600">{t('admin.newspaperManagement', 'ENGLISH' as any)}</p>
        </div>
        <Link
          href="/admin/newspaper/upload"
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm sm:text-base touch-manipulation min-h-[44px]"
        >
          <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>{t('admin.uploadNewIssue', lang as any)}</span>
        </Link>
      </div>

      <div className="bg-white rounded-lg sm:rounded-xl shadow-lg overflow-hidden w-full">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto w-full">
          <table className="w-full min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.date', lang as any)}
                </th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.title', lang as any)}
                </th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.language', lang as any)}
                </th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.status', lang as any)}
                </th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.pages', lang as any)}
                </th>
                <th className="px-4 lg:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.actions', lang as any)}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {newspapers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <FileText className="w-12 h-12 text-gray-400" />
                      <p className="text-gray-600">{t('admin.noUploads', lang as any)}</p>
                      <Link
                        href="/admin/newspaper/upload"
                        className="text-red-600 hover:text-red-700 font-medium"
                      >
                        {t('admin.uploadFirst', lang as any)}
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                newspapers.map(issue => (
                <tr key={issue.id} className="hover:bg-gray-50">
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium">
                        {format(new Date(issue.date), 'MMM dd, yyyy')}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 lg:px-6 py-4">
                    <div className="text-sm font-medium">{issue.title}</div>
                    {issue.edition && (
                      <div className="text-sm text-gray-500">
                        {issue.edition}
                      </div>
                    )}
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-700">
                      {issue.language}
                    </span>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded ${
                      issue.status === 'PUBLISHED'
                        ? 'bg-green-100 text-green-700'
                        : issue.status === 'DRAFT'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {issue.status}
                    </span>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {issue.pages.length} {t('admin.pages', lang as any).toLowerCase()}
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/admin/newspaper/${issue.id}`}
                        className="text-blue-600 hover:text-blue-900 font-medium"
                      >
                        {t('admin.edit', lang as any)}
                      </Link>
                      <Link
                        href={`/epaper/${issue.id}`}
                        className="text-green-600 hover:text-green-900 font-medium"
                        target="_blank"
                      >
                        {t('admin.view', lang as any)}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-gray-200">
          {newspapers.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="flex flex-col items-center gap-3">
                <FileText className="w-12 h-12 text-gray-400" />
                <p className="text-gray-600">{t('admin.noUploads', lang as any)}</p>
                <Link
                  href="/admin/newspaper/upload"
                  className="text-red-600 hover:text-red-700 font-medium"
                >
                  {t('admin.uploadFirst', lang as any)}
                </Link>
              </div>
            </div>
          ) : (
            newspapers.map(issue => (
              <div key={issue.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 mb-1 break-words">{issue.title}</h3>
                    {issue.edition && (
                      <p className="text-xs text-gray-500 mb-2">{issue.edition}</p>
                    )}
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                      <span className="text-xs text-gray-600">
                        {format(new Date(issue.date), 'MMM dd, yyyy')}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-700">
                    {issue.language}
                  </span>
                  <span className={`px-2 py-1 text-xs rounded ${
                    issue.status === 'PUBLISHED'
                      ? 'bg-green-100 text-green-700'
                      : issue.status === 'DRAFT'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {issue.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    {issue.pages.length} {t('admin.pages', lang as any).toLowerCase()}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/admin/newspaper/${issue.id}`}
                    className="flex-1 px-3 py-2 text-center text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors touch-manipulation min-h-[44px] flex items-center justify-center"
                  >
                    {t('admin.edit', lang as any)}
                  </Link>
                  <Link
                    href={`/epaper/${issue.id}`}
                    className="flex-1 px-3 py-2 text-center text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors touch-manipulation min-h-[44px] flex items-center justify-center"
                    target="_blank"
                  >
                    {t('admin.view', lang as any)}
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

