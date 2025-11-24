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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-3xl font-bold mb-2 text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
            {t('admin.newspaperManagement', lang as any)}
          </h1>
          <p className="text-gray-600">{t('admin.newspaperManagement', 'ENGLISH' as any)}</p>
        </div>
        <Link
          href="/admin/newspaper/upload"
          className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>{t('admin.uploadNewIssue', lang as any)}</span>
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.date', lang as any)}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.title', lang as any)}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.language', lang as any)}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.status', lang as any)}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('admin.pages', lang as any)}
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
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
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium">
                        {format(new Date(issue.date), 'MMM dd, yyyy')}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium">{issue.title}</div>
                    {issue.edition && (
                      <div className="text-sm text-gray-500">
                        {issue.edition}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-700">
                      {issue.language}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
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
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {issue.pages.length} {t('admin.pages', lang as any).toLowerCase()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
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
      </div>
    </div>
  )
}

