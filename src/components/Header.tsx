'use client'

import Link from 'next/link'
import { LanguageToggle } from './LanguageToggle'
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
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white backdrop-blur-sm bg-opacity-95 shadow-sm animate-slide-down">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-14 sm:h-16">
          <Link href="/" className="flex items-center gap-2 flex-shrink-0 hover:scale-105 transition-transform duration-300" onClick={() => setIsMobileMenuOpen(false)}>
            <div className={`text-xl sm:text-2xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent ${language === LanguageType.TELUGU ? 'telugu' : ''}`}>
              {language === LanguageType.TELUGU ? 'సమాచార యోగి' : 'Samachara Yogi'}
            </div>
            {language === LanguageType.ENGLISH && (
              <span className="text-xs sm:text-sm text-gray-500 hidden sm:inline">Telugu News</span>
            )}
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-6">
            {navItems.map((item, index) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 touch-manipulation min-h-[44px] hover:scale-105 ${
                    isActive
                      ? 'bg-red-100 text-red-700 shadow-sm'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <Icon className={`w-4 h-4 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`} />
                  <span className="text-sm">{item.label}</span>
                </Link>
              )
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2 lg:gap-4">
            <LanguageToggle />
            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-2 px-3 lg:px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-all duration-300 hover:scale-105 hover:shadow-md touch-manipulation min-h-[44px]"
                  >
                    <Shield className="w-4 h-4 transition-transform duration-300 hover:rotate-12" />
                    <span className="text-sm">{language === LanguageType.TELUGU ? 'అడ్మిన్' : 'Admin'}</span>
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 px-3 lg:px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-100 transition-all duration-300 hover:scale-105 hover:shadow-sm touch-manipulation min-h-[44px]"
                >
                  <User className="w-4 h-4 transition-transform duration-300 hover:scale-110" />
                  <span className="text-sm">{language === LanguageType.TELUGU ? 'డాష్‌బోర్డ్' : 'Dashboard'}</span>
                </Link>
                <button
                  onClick={async () => {
                    await fetch('/api/auth/logout', { method: 'POST' })
                    window.location.href = '/'
                  }}
                  className="flex items-center gap-2 px-3 lg:px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-100 transition-all duration-300 hover:scale-105 hover:shadow-sm touch-manipulation min-h-[44px]"
                >
                  <LogOut className="w-4 h-4 transition-transform duration-300 hover:scale-110" />
                  <span className="text-sm">{language === LanguageType.TELUGU ? 'లాగ్ అవుట్' : 'Logout'}</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-2 px-3 lg:px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-all duration-300 hover:scale-105 hover:shadow-md touch-manipulation min-h-[44px]"
              >
                <LogIn className="w-4 h-4 transition-transform duration-300 hover:scale-110" />
                <span className="text-sm">{language === LanguageType.TELUGU ? 'లాగిన్' : 'Login'}</span>
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <LanguageToggle />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-all duration-300 hover:scale-110 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6 transition-transform duration-300 rotate-90" /> : <Menu className="w-6 h-6 transition-transform duration-300" />}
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
