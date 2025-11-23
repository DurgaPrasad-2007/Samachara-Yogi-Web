import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { User, BookOpen, Calendar, Eye, Settings, LogOut } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'
import { prisma } from '@/lib/prisma'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getUserStats(userId: string) {
  try {
    const [bookmarksCount, viewHistoryCount, recentViews] = await Promise.all([
      withPrismaRetry(() =>
        prisma.bookmark.count({
          where: { userId },
        })
      ),
      withPrismaRetry(() =>
        prisma.viewHistory.count({
          where: { userId },
        })
      ),
      withPrismaRetry(() =>
        prisma.viewHistory.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: {
            issue: {
              select: {
                id: true,
                title: true,
                date: true,
              },
            },
            magazineIssue: {
              select: {
                id: true,
                title: true,
                year: true,
                month: true,
              },
            },
          },
        })
      ),
    ])

    return {
      bookmarksCount,
      viewHistoryCount,
      recentViews,
    }
  } catch {
    return {
      bookmarksCount: 0,
      viewHistoryCount: 0,
      recentViews: [],
    }
  }
}

export default async function DashboardPage() {
  const user = await getCurrentUser()
  const lang = await getLanguage()

  if (!user) {
    redirect('/login')
  }

  const stats = await getUserStats(user.userId)

  const translations = {
    TELUGU: {
      title: 'నా డాష్‌బోర్డ్',
      subtitle: 'Welcome back!',
      profile: 'ప్రొఫైల్',
      settings: 'సెట్టింగ్‌లు',
      logout: 'లాగ్ అవుట్',
      stats: 'గణాంకాలు',
      bookmarks: 'బుక్‌మార్క్‌లు',
      viewHistory: 'చూసిన చరిత్ర',
      recentActivity: 'ఇటీవలి కార్యకలాపాలు',
      noActivity: 'ఇంకా కార్యకలాపాలు లేవు',
      viewAll: 'అన్నీ చూడండి',
      viewIssue: 'సంచికను చూడండి',
    },
    ENGLISH: {
      title: 'My Dashboard',
      subtitle: 'Welcome back!',
      profile: 'Profile',
      settings: 'Settings',
      logout: 'Logout',
      stats: 'Statistics',
      bookmarks: 'Bookmarks',
      viewHistory: 'View History',
      recentActivity: 'Recent Activity',
      noActivity: 'No activity yet',
      viewAll: 'View All',
      viewIssue: 'View Issue',
    },
  }

  const t = translations[lang]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className={`text-3xl sm:text-4xl font-bold mb-2 text-gray-900 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {t.title}
          </h1>
          <p className="text-gray-600">{t.subtitle}, {user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/settings"
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">{t.settings}</span>
          </Link>
          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t.logout}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">{t.bookmarks}</p>
              <p className="text-3xl font-bold">{stats.bookmarksCount}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">{t.viewHistory}</p>
              <p className="text-3xl font-bold">{stats.viewHistoryCount}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <Eye className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Account Status</p>
              <p className="text-lg font-semibold text-green-600">Active</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <User className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className={`text-xl font-bold mb-4 text-gray-900 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.recentActivity}
        </h2>
        
        {stats.recentViews.length === 0 ? (
          <div className="text-center py-12">
            <Eye className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600">{t.noActivity}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {stats.recentViews.map((view) => {
              const issue = view.issue || view.magazineIssue
              const issueUrl = view.issue 
                ? `/epaper/${view.issue.id}`
                : `/magazine/${view.magazineIssue?.id}`
              
              return (
                <div
                  key={view.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="font-medium">{issue?.title}</p>
                      <p className="text-sm text-gray-500">
                        {format(new Date(view.createdAt), 'MMM dd, yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={issueUrl}
                    className="text-red-600 hover:text-red-700 font-medium text-sm"
                  >
                    {t.viewIssue}
                  </Link>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

