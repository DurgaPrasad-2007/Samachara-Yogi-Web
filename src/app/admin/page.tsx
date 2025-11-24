import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { getLanguage } from '@/lib/get-language'
import { t } from '@/lib/i18n'
import { Newspaper, BookOpen, Users, FileText, Clock } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getStats() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [
    uploadsToday,
    monthlyMagazine,
    totalIssues,
    activeUsers,
    recentUploads,
  ] = await Promise.all([
    withPrismaRetry(() =>
      prisma.newspaperIssue.count({
        where: {
          createdAt: { gte: today },
        },
      })
    ),
    withPrismaRetry(() =>
      prisma.magazineIssue.findFirst({
        where: {
          status: 'PUBLISHED',
        },
        orderBy: { createdAt: 'desc' },
      })
    ),
    withPrismaRetry(() =>
      prisma.newspaperIssue.count({
        where: { status: 'PUBLISHED' },
      })
    ),
    withPrismaRetry(() =>
      prisma.user.count({
        where: {
          isActive: true,
          lastLoginAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      })
    ),
    withPrismaRetry(() =>
      prisma.newspaperIssue.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          date: true,
          status: true,
          createdAt: true,
          pages: {
            take: 1,
            orderBy: { pageNumber: 'asc' },
            select: {
              thumbnailUrl: true,
            },
          },
        },
      })
    ),
  ])

  return {
    uploadsToday,
    monthlyMagazine,
    totalIssues,
    activeUsers,
    recentUploads,
  }
}

export default async function AdminDashboard() {
  const user = await getCurrentUser()
  const stats = await getStats()
  const langType = await getLanguage()
  const lang = langType === 'TELUGU' ? 'TELUGU' : 'ENGLISH'

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8 w-full">
      <div className="w-full">
        <h1 className={`text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
          {t('admin.dashboard', lang as any)}
        </h1>
        <p className="text-sm sm:text-base text-gray-600 break-words">{t('admin.welcome', lang as any)}, {user?.email}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
        <Link
          href="/admin/newspaper"
          className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-shadow touch-manipulation"
        >
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="p-2 sm:p-3 bg-blue-100 rounded-lg">
              <Newspaper className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold mb-1">{stats.uploadsToday}</h3>
          <p className="text-gray-600 text-xs sm:text-sm">{t('admin.uploadsToday', lang as any)}</p>
        </Link>

        <Link
          href="/admin/magazine"
          className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-shadow touch-manipulation"
        >
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="p-2 sm:p-3 bg-purple-100 rounded-lg">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold mb-1">
            {stats.monthlyMagazine ? (lang === 'TELUGU' ? 'ప్రచురించబడింది' : 'Published') : (lang === 'TELUGU' ? 'లేదు' : 'None')}
          </h3>
          <p className="text-gray-600 text-xs sm:text-sm">{t('admin.monthlyMagazine', lang as any)}</p>
        </Link>

        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="p-2 sm:p-3 bg-green-100 rounded-lg">
              <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold mb-1">{stats.totalIssues}</h3>
          <p className="text-gray-600 text-xs sm:text-sm">{t('admin.totalIssues', lang as any)}</p>
        </div>

        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="p-2 sm:p-3 bg-orange-100 rounded-lg">
              <Users className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600" />
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold mb-1">{stats.activeUsers}</h3>
          <p className="text-gray-600 text-xs sm:text-sm">{t('admin.activeUsers', lang as any)}</p>
        </div>
      </div>

      {/* Recent Uploads */}
      <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 mb-4 sm:mb-6">
          <h2 className={`text-xl sm:text-2xl font-bold text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
            {t('admin.recentUploads', lang as any)}
          </h2>
          <Link
            href="/admin/newspaper/upload"
            className="w-full sm:w-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm sm:text-base text-center touch-manipulation min-h-[44px] flex items-center justify-center"
          >
            {t('admin.newUpload', lang as any)}
          </Link>
        </div>
        <div className="space-y-3 sm:space-y-4">
          {stats.recentUploads.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>{t('admin.noUploads', lang as any)}</p>
              <Link
                href="/admin/newspaper/upload"
                className="mt-2 inline-block text-red-600 hover:text-red-700 font-medium"
              >
                {t('admin.uploadFirst', lang as any)}
              </Link>
            </div>
          ) : (
            stats.recentUploads.map(issue => (
            <div
              key={issue.id}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {issue.pages[0]?.thumbnailUrl && (
                <img
                  src={issue.pages[0].thumbnailUrl}
                  alt={issue.title}
                  className="w-full sm:w-20 h-40 sm:h-28 object-cover rounded"
                />
              )}
              <div className="flex-1 w-full sm:w-auto">
                <h3 className="font-semibold mb-1 text-sm sm:text-base break-words">{issue.title}</h3>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600">
                  <span>{format(new Date(issue.date), 'MMM dd, yyyy')}</span>
                  <span className={`px-2 py-1 rounded text-xs ${
                    issue.status === 'PUBLISHED'
                      ? 'bg-green-100 text-green-700'
                      : issue.status === 'DRAFT'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {issue.status}
                  </span>
                </div>
              </div>
              <div className="flex gap-2 w-full sm:w-auto justify-end sm:justify-start">
                <Link
                  href={`/epaper/${issue.id}`}
                  className="p-2 hover:bg-gray-200 rounded-lg touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                  title="View"
                >
                  <Clock className="w-5 h-5" />
                </Link>
                <Link
                  href={`/admin/newspaper/${issue.id}`}
                  className="p-2 hover:bg-gray-200 rounded-lg touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                  title="Edit"
                >
                  <FileText className="w-5 h-5" />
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

