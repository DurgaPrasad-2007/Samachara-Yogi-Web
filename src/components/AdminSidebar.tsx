'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { t } from '@/lib/i18n'
import { Language } from '@prisma/client'
import {
  LayoutDashboard,
  Newspaper,
  BookOpen,
  FileText,
  Users,
  Shield,
  Settings,
  FileCheck,
  Cookie,
  Menu,
  X,
} from 'lucide-react'

export function AdminSidebar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const { language } = useLanguage()
  const lang = language === LanguageType.TELUGU ? Language.TELUGU : Language.ENGLISH

  const menuItems = [
    { href: '/admin', labelKey: 'admin.dashboard' as const, icon: LayoutDashboard },
    { href: '/admin/newspaper', labelKey: 'admin.dailyNewspaper' as const, icon: Newspaper },
    { href: '/admin/magazine', labelKey: 'admin.magazineManagement' as const, icon: BookOpen },
    { href: '/admin/content', labelKey: 'admin.manageContent' as const, icon: FileText },
    { href: '/admin/users', labelKey: 'admin.usersRoles' as const, icon: Users },
    { href: '/admin/audit', labelKey: 'admin.auditLogs' as const, icon: FileCheck },
    { href: '/admin/settings', labelKey: 'admin.settings' as const, icon: Settings },
    { href: '/admin/cookies', labelKey: 'admin.cookiePreferences' as const, icon: Cookie },
  ]

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="sm:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg border border-gray-200 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label="Toggle menu"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="sm:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200 shadow-lg z-40 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } sm:translate-x-0`}
      >
        <div className="p-4 sm:p-5 md:p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <h2 className={`text-base sm:text-lg md:text-xl font-bold ${lang === Language.TELUGU ? 'telugu' : ''} text-gray-800 truncate`}>
                {t('admin.panel', lang)}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 hidden sm:block truncate">{t('admin.panel', Language.ENGLISH)}</p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="sm:hidden p-2 rounded-lg hover:bg-gray-100 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 ml-2"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <nav className="p-2 sm:p-3 md:p-4 space-y-1 sm:space-y-2 overflow-y-auto max-h-[calc(100vh-120px)] sm:max-h-[calc(100vh-140px)]">
          {menuItems.map(item => {
            const Icon = item.icon
            const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg transition-colors touch-manipulation min-h-[44px] ${
                  isActive
                    ? 'bg-red-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm sm:text-base">{t(item.labelKey, lang)}</span>
              </Link>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
