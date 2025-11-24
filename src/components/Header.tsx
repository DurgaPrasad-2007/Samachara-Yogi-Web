'use client'

import Link from 'next/link'
import { LanguageToggle } from './LanguageToggle'
import { Logo } from './Logo'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Home, BookOpen, Search, User, LogIn, LogOut, Shield, Menu, X } from 'lucide-react'
import { useState, useEffect } from 'react'

export function Header() {
  const pathname = usePathname()
  const { language } = useLanguage()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    // Check auth status
    const checkAuth = () => {
      fetch('/api/auth/me')
        .then(res => res.json())
        .then(data => {
          setIsAuthenticated(!!data.user)
          setIsAdmin(data.user?.roles?.includes('SUPER_ADMIN') || data.user?.roles?.includes('ADMIN'))
        })
        .catch(() => setIsAuthenticated(false))
    }
    
    checkAuth()
    
    // Listen for auth state changes
    const handleAuthChange = () => checkAuth()
    window.addEventListener('auth-state-changed', handleAuthChange)
    window.addEventListener('focus', handleAuthChange)
    
    return () => {
      window.removeEventListener('auth-state-changed', handleAuthChange)
      window.removeEventListener('focus', handleAuthChange)
    }
  }, [pathname])

  const navItems = [
    { href: '/', label: language === LanguageType.TELUGU ? 'హోమ్' : 'Home', icon: Home },
    { href: '/epaper', label: language === LanguageType.TELUGU ? 'ఈ-పేపర్' : 'E-paper', icon: BookOpen },
    { href: '/magazine', label: language === LanguageType.TELUGU ? 'మాగజైన్' : 'Magazine', icon: BookOpen },
    { href: '/search', label: language === LanguageType.TELUGU ? 'శోధించు' : 'Search', icon: Search },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b-2 border-gray-200 bg-white/95 backdrop-blur-md shadow-lg animate-slide-down">
      <div className="container mx-auto px-3 sm:px-4">
        <div className="flex items-center justify-between h-16 sm:h-18 md:h-20 lg:h-24 gap-2 sm:gap-3 md:gap-4">
          {/* Left side - Logo */}
          <div onClick={() => setIsMobileMenuOpen(false)} className="flex-shrink-0 min-w-0">
            <Logo size="md" showText={false} className="hover:scale-105 transition-transform duration-300" />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-3 lg:gap-4 xl:gap-6 flex-1 justify-center">
            {navItems.map((item, index) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-lg transition-all duration-300 touch-manipulation min-h-[44px] hover:scale-105 whitespace-nowrap ${
                    isActive
                      ? 'bg-red-100 text-red-700 shadow-sm'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 flex-shrink-0 ${isActive ? 'scale-110' : ''}`} />
                  <span className="text-xs sm:text-sm">{item.label}</span>
                </Link>
              )
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3 xl:gap-4 flex-shrink-0">
            <LanguageToggle />
            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 lg:px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-all duration-300 hover:scale-105 hover:shadow-md touch-manipulation min-h-[44px] text-xs sm:text-sm whitespace-nowrap"
                  >
                    <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 hover:rotate-12 flex-shrink-0" />
                    <span>{language === LanguageType.TELUGU ? 'అడ్మిన్' : 'Admin'}</span>
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 lg:px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-100 transition-all duration-300 hover:scale-105 hover:shadow-sm touch-manipulation min-h-[44px] text-xs sm:text-sm whitespace-nowrap"
                >
                  <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 hover:scale-110 flex-shrink-0" />
                  <span>{language === LanguageType.TELUGU ? 'డాష్‌బోర్డ్' : 'Dashboard'}</span>
                </Link>
                <button
                  onClick={async () => {
                    await fetch('/api/auth/logout', { method: 'POST' })
                    window.location.href = '/'
                  }}
                  className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 lg:px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-100 transition-all duration-300 hover:scale-105 hover:shadow-sm touch-manipulation min-h-[44px] text-xs sm:text-sm whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 hover:scale-110 flex-shrink-0" />
                  <span>{language === LanguageType.TELUGU ? 'లాగ్ అవుట్' : 'Logout'}</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 lg:px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-all duration-300 hover:scale-105 hover:shadow-md touch-manipulation min-h-[44px] text-xs sm:text-sm whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 hover:scale-110 flex-shrink-0" />
                <span>{language === LanguageType.TELUGU ? 'లాగిన్' : 'Login'}</span>
              </Link>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex md:hidden items-center gap-2 flex-shrink-0">
            <LanguageToggle />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg bg-white hover:bg-gray-100 transition-all duration-300 hover:scale-110 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center border border-gray-200 shadow-sm"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 text-gray-700 transition-transform duration-300 rotate-90" />
              ) : (
                <Menu className="w-5 h-5 text-gray-700 transition-transform duration-300" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4 animate-slide-down">
            <nav className="flex flex-col space-y-2">
              {navItems.map((item, index) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 touch-manipulation min-h-[44px] hover:translate-x-2 ${
                      isActive
                        ? 'bg-red-100 text-red-700 shadow-sm'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
              <div className="border-t border-gray-200 pt-2 mt-2">
                {isAuthenticated ? (
                  <>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors touch-manipulation min-h-[44px]"
                      >
                        <Shield className="w-5 h-5" />
                        <span>{language === LanguageType.TELUGU ? 'అడ్మిన్' : 'Admin'}</span>
                      </Link>
                    )}
                    <Link
                      href="/dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-300 hover:bg-gray-100 transition-colors touch-manipulation min-h-[44px]"
                    >
                      <User className="w-5 h-5" />
                      <span>{language === LanguageType.TELUGU ? 'డాష్‌బోర్డ్' : 'Dashboard'}</span>
                    </Link>
                    <button
                      onClick={async () => {
                        await fetch('/api/auth/logout', { method: 'POST' })
                        window.location.href = '/'
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-300 hover:bg-gray-100 transition-colors touch-manipulation min-h-[44px] text-left"
                    >
                      <LogOut className="w-5 h-5" />
                      <span>{language === LanguageType.TELUGU ? 'లాగ్ అవుట్' : 'Logout'}</span>
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors touch-manipulation min-h-[44px]"
                  >
                    <LogIn className="w-5 h-5" />
                    <span>{language === LanguageType.TELUGU ? 'లాగిన్' : 'Login'}</span>
                  </Link>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
