'use client'

import Link from 'next/link'
import { LanguageToggle } from './LanguageToggle'
import { Logo } from './Logo'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Home, BookOpen, Search, User, LogIn, LogOut, Shield, Menu, X, Newspaper, Info } from 'lucide-react'
import { useState, useEffect } from 'react'

export function Header() {
  const pathname = usePathname()
  const { language } = useLanguage()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Check if we're on an admin route
  const isAdminRoute = pathname?.startsWith('/admin') ?? false

  useEffect(() => {
    // Check auth status - use requestIdleCallback to not block navigation
    const checkAuth = () => {
      // Use AbortController to cancel requests on navigation
      const controller = new AbortController()

      // Defer auth check to not block page transitions
      const timeoutId = setTimeout(() => {
        fetch('/api/auth/me', {
          signal: controller.signal
        })
          .then(res => res.json())
          .then(data => {
            setIsAuthenticated(!!data.user)
            setIsAdmin(data.user?.roles?.includes('SUPER_ADMIN') || data.user?.roles?.includes('ADMIN'))
          })
          .catch(() => {
            // Only set false if not aborted
            if (!controller.signal.aborted) {
              setIsAuthenticated(false)
            }
          })
      }, 100) // Small delay to not block navigation

      return () => {
        clearTimeout(timeoutId)
        controller.abort()
      }
    }

    const cleanup = checkAuth()

    // Listen for auth state changes
    const handleAuthChange = () => {
      // Debounce auth checks to avoid spam
      setTimeout(checkAuth, 200)
    }
    window.addEventListener('auth-state-changed', handleAuthChange)
    window.addEventListener('focus', handleAuthChange)

    return () => {
      cleanup?.()
      window.removeEventListener('auth-state-changed', handleAuthChange)
      window.removeEventListener('focus', handleAuthChange)
    }
  }, [pathname])

  const navItems = [
    { href: '/', label: language === LanguageType.TELUGU ? 'హోమ్' : 'Home', icon: Home },
    { href: '/epaper', label: language === LanguageType.TELUGU ? 'ఈ-పేపర్' : 'E-paper', icon: Newspaper },
    { href: '/magazine', label: language === LanguageType.TELUGU ? 'మాగజైన్' : 'Magazine', icon: BookOpen },
    { href: '/search', label: language === LanguageType.TELUGU ? 'శోధించు' : 'Search', icon: Search },
    { href: '/about', label: language === LanguageType.TELUGU ? 'మా గురించి' : 'About', icon: Info },
  ]

  // On admin routes, show minimal header (only on mobile, hidden on desktop)
  if (isAdminRoute) {
    return (
      <header className="sm:hidden sticky top-0 z-50 w-full bg-surface-warm/95 backdrop-blur-md" style={{ borderBottom: '1px solid var(--warm-200)', boxShadow: 'var(--shadow-sm)' }}>
        <div className="editorial-container">
          <div className="flex items-center justify-between h-16 gap-2">
            {/* Left side - Logo */}
            <div className="flex-shrink-0 min-w-0">
              <Logo size="sm" showText={false} className="hover:scale-105 transition-transform duration-300" />
            </div>

            {/* Right side - Logout only */}
            <div className="flex items-center gap-2">
              {isAuthenticated && (
                <button
                  onClick={async () => {
                    await fetch('/api/auth/logout', { method: 'POST' })
                    window.location.href = '/'
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border font-sans text-xs font-medium transition-all duration-300 touch-manipulation min-h-[44px] whitespace-nowrap"
                  style={{ borderColor: 'var(--warm-300)', color: 'var(--warm-700)' }}
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden min-[375px]:inline">{language === LanguageType.TELUGU ? 'లాగ్ అవుట్' : 'Logout'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-surface-warm/95 backdrop-blur-md animate-slide-down" style={{ borderBottom: '1px solid var(--warm-200)', boxShadow: 'var(--shadow-sm)' }} role="banner">
      <div className="editorial-container">
        <div className="flex items-center justify-between h-16 sm:h-18 md:h-20 lg:h-22 gap-2 sm:gap-3 md:gap-4">
          {/* Left side - Logo */}
          <div onClick={() => setIsMobileMenuOpen(false)} className="flex-shrink-0 min-w-0">
            <Logo size="md" showText={false} className="hover:scale-105 transition-transform duration-300" />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2 flex-1 justify-center" role="navigation" aria-label="Main navigation">
            {navItems.map((item, index) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative flex items-center gap-2 px-4 py-2.5 rounded-lg transition-all duration-300 touch-manipulation min-h-[44px] whitespace-nowrap font-sans text-sm font-medium ${isActive
                      ? 'text-brand-red'
                      : 'text-warm-700 hover:text-brand-red hover:bg-warm-100'
                    }`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <Icon className={`w-4 h-4 transition-all duration-300 flex-shrink-0 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                  <span>{item.label}</span>
                  {/* Active indicator */}
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full" style={{ background: 'linear-gradient(90deg, var(--accent-red), var(--accent-orange))' }} />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3 flex-shrink-0">
            <LanguageToggle />
            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-white font-sans text-sm font-medium transition-all duration-300 hover:scale-105 hover:shadow-warm touch-manipulation min-h-[44px] whitespace-nowrap"
                    style={{ background: 'var(--accent-blue)' }}
                  >
                    <Shield className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12 flex-shrink-0" />
                    <span>{language === LanguageType.TELUGU ? 'అడ్మిన్' : 'Admin'}</span>
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border font-sans text-sm font-medium transition-all duration-300 hover:scale-105 touch-manipulation min-h-[44px] whitespace-nowrap"
                  style={{ borderColor: 'var(--warm-300)', color: 'var(--warm-700)' }}
                >
                  <User className="w-4 h-4 transition-transform duration-300 flex-shrink-0" />
                  <span>{language === LanguageType.TELUGU ? 'డాష్‌బోర్డ్' : 'Dashboard'}</span>
                </Link>
                <button
                  onClick={async () => {
                    await fetch('/api/auth/logout', { method: 'POST' })
                    window.location.href = '/'
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border font-sans text-sm font-medium transition-all duration-300 hover:scale-105 touch-manipulation min-h-[44px] whitespace-nowrap"
                  style={{ borderColor: 'var(--warm-300)', color: 'var(--warm-700)' }}
                >
                  <LogOut className="w-4 h-4 transition-transform duration-300 flex-shrink-0" />
                  <span>{language === LanguageType.TELUGU ? 'లాగ్ అవుట్' : 'Logout'}</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-white font-sans text-sm font-medium transition-all duration-300 hover:scale-105 hover:shadow-warm touch-manipulation min-h-[44px] whitespace-nowrap"
                style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}
              >
                <LogIn className="w-4 h-4 transition-transform duration-300 flex-shrink-0" />
                <span>{language === LanguageType.TELUGU ? 'లాగిన్' : 'Login'}</span>
              </Link>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex md:hidden items-center gap-2 flex-shrink-0">
            <LanguageToggle />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2.5 rounded-lg transition-all duration-300 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
              style={{ background: 'var(--surface)', border: '1px solid var(--warm-200)' }}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 transition-transform duration-300 rotate-90" style={{ color: 'var(--warm-700)' }} />
              ) : (
                <Menu className="w-5 h-5 transition-transform duration-300" style={{ color: 'var(--warm-700)' }} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div
          id="mobile-navigation"
          className={`md:hidden py-4 transition-all duration-300 ${isMobileMenuOpen ? 'animate-slide-down' : 'hidden'}`}
          style={{ borderTop: '1px solid var(--warm-200)' }}
          suppressHydrationWarning
        >
          <nav className="flex flex-col space-y-1" role="navigation" aria-label="Mobile navigation">
            {navItems.map((item, index) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 touch-manipulation min-h-[48px] font-sans font-medium ${isActive
                      ? 'text-brand-red'
                      : ''
                    }`}
                  style={{
                    background: isActive ? 'rgba(196, 30, 58, 0.08)' : 'transparent',
                    color: isActive ? 'var(--accent-red)' : 'var(--warm-700)'
                  }}
                >
                  <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`} />
                  <span>{item.label}</span>
                </Link>
              )
            })}
            <div className="pt-3 mt-2" style={{ borderTop: '1px solid var(--warm-200)' }}>
              {isAuthenticated ? (
                <div className="space-y-2">
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-lg text-white transition-colors touch-manipulation min-h-[48px] font-sans font-medium"
                      style={{ background: 'var(--accent-blue)' }}
                    >
                      <Shield className="w-5 h-5" />
                      <span>{language === LanguageType.TELUGU ? 'అడ్మిన్' : 'Admin'}</span>
                    </Link>
                  )}
                  <Link
                    href="/dashboard"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg transition-colors touch-manipulation min-h-[48px] font-sans font-medium"
                    style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}
                  >
                    <User className="w-5 h-5" />
                    <span>{language === LanguageType.TELUGU ? 'డాష్‌బోర్డ్' : 'Dashboard'}</span>
                  </Link>
                  <button
                    onClick={async () => {
                      await fetch('/api/auth/logout', { method: 'POST' })
                      window.location.href = '/'
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors touch-manipulation min-h-[48px] text-left font-sans font-medium"
                    style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}
                  >
                    <LogOut className="w-5 h-5" />
                    <span>{language === LanguageType.TELUGU ? 'లాగ్ అవుట్' : 'Logout'}</span>
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-white transition-colors touch-manipulation min-h-[48px] font-sans font-medium"
                  style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}
                >
                  <LogIn className="w-5 h-5" />
                  <span>{language === LanguageType.TELUGU ? 'లాగిన్' : 'Login'}</span>
                </Link>
              )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  )
}
