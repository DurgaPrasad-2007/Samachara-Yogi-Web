'use client'

import Link from 'next/link'
import { LanguageToggle } from './LanguageToggle'
import { Logo } from './Logo'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Home, BookOpen, Search, User, LogIn, LogOut, Shield, Menu, X, Newspaper, Info } from 'lucide-react'
import { useState, useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'

type AuthUser = { id?: string; roles?: string[] } | null

let authInflight: Promise<{ user?: AuthUser } | null> | null = null
let authLastCheck = 0
let cachedAuthUser: AuthUser = null

function resetAuthCache() {
  cachedAuthUser = null
  authLastCheck = 0
  authInflight = null
}

export function Header() {
  const pathname = usePathname()
  const { language } = useLanguage()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const previousOverflowRef = useRef<string>('')
  const wasOpenRef = useRef(false)
  const restoreFocusOnCloseRef = useRef(true)

  const isTelugu = language === LanguageType.TELUGU
  const isAdminRoute = pathname?.startsWith('/admin') ?? false

  useEffect(() => {
    let alive = true

    const applyUser = (user: AuthUser) => {
      if (!alive) return
      setIsAuthenticated(!!user)
      setIsAdmin(!!(user?.roles?.includes('SUPER_ADMIN') || user?.roles?.includes('ADMIN')))
    }

    // Apply cached auth state immediately on remount within throttle window
    if (authLastCheck > 0 && Date.now() - authLastCheck <= 60_000) {
      applyUser(cachedAuthUser)
    }

    const checkAuth = (force = false) => {
      const now = Date.now()
      if (!authInflight && (force || now - authLastCheck > 60_000)) {
        authLastCheck = now
        authInflight = fetch('/api/auth/me')
          .then((res) => res.json())
          .then((data) => {
            cachedAuthUser = data?.user ?? null
            return data
          })
          .catch(() => {
            cachedAuthUser = null
            return { user: null }
          })
          .finally(() => {
            authInflight = null
          })
      }

      if (authInflight) {
        authInflight.then((data) => {
          if (!alive || !data) return
          applyUser(data.user ?? null)
        })
      } else {
        applyUser(cachedAuthUser)
      }
    }

    const t = setTimeout(() => checkAuth(), 100)
    const onFocus = () => checkAuth()
    const onAuthChange = () => checkAuth(true)
    window.addEventListener('auth-state-changed', onAuthChange)
    window.addEventListener('focus', onFocus)

    return () => {
      alive = false
      clearTimeout(t)
      window.removeEventListener('auth-state-changed', onAuthChange)
      window.removeEventListener('focus', onFocus)
    }
  }, [pathname])

  const closeDrawer = useCallback((restoreFocus = true) => {
    restoreFocusOnCloseRef.current = restoreFocus
    setIsMobileMenuOpen(false)
  }, [])

  // Auto-close mobile drawer when route changes
  useEffect(() => {
    if (isMobileMenuOpen) {
      restoreFocusOnCloseRef.current = false
      setIsMobileMenuOpen(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  // Auto-close mobile drawer when viewport widens to desktop (>= 768px)
  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        restoreFocusOnCloseRef.current = false
        setIsMobileMenuOpen(false)
      }
    }

    const mql = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 768px)') : null
    const handleMqlChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        restoreFocusOnCloseRef.current = false
        setIsMobileMenuOpen(false)
      }
    }

    window.addEventListener('resize', handleResize)
    mql?.addEventListener?.('change', handleMqlChange)

    return () => {
      window.removeEventListener('resize', handleResize)
      mql?.removeEventListener?.('change', handleMqlChange)
    }
  }, [])

  // Manage body scroll lock, initial focus, focus trap, Escape key, and focus restoration
  useEffect(() => {
    if (isMobileMenuOpen) {
      wasOpenRef.current = true
      restoreFocusOnCloseRef.current = true
      previousOverflowRef.current = document.body.style.overflow
      document.body.style.overflow = 'hidden'

      if (closeButtonRef.current) {
        closeButtonRef.current.focus()
      } else if (drawerRef.current) {
        const firstFocusable = drawerRef.current.querySelector<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        firstFocusable?.focus()
      }

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          closeDrawer(true)
          return
        }

        if (e.key === 'Tab' && drawerRef.current) {
          const focusables = Array.from(
            drawerRef.current.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true')

          if (focusables.length === 0) {
            e.preventDefault()
            return
          }

          const first = focusables[0]
          const last = focusables[focusables.length - 1]
          const active = document.activeElement

          if (e.shiftKey) {
            if (active === first || !drawerRef.current.contains(active)) {
              e.preventDefault()
              last.focus()
            }
          } else {
            if (active === last || !drawerRef.current.contains(active)) {
              e.preventDefault()
              first.focus()
            }
          }
        }
      }

      document.addEventListener('keydown', handleKeyDown)
      return () => {
        document.removeEventListener('keydown', handleKeyDown)
      }
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false
      document.body.style.overflow = previousOverflowRef.current
      if (restoreFocusOnCloseRef.current) {
        menuButtonRef.current?.focus()
      }
    }
  }, [isMobileMenuOpen, closeDrawer])

  // Ensure body overflow is restored if component unmounts while drawer is open
  useEffect(() => {
    return () => {
      if (wasOpenRef.current) {
        document.body.style.overflow = previousOverflowRef.current
      }
    }
  }, [])

  const handleLogout = async () => {
    resetAuthCache()
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/'
  }

  const navItems = [
    { href: '/', label: isTelugu ? 'హోమ్' : 'Home', icon: Home },
    { href: '/epaper', label: isTelugu ? 'ఈ-పేపర్' : 'E-paper', icon: Newspaper },
    { href: '/magazine', label: isTelugu ? 'మాగజైన్' : 'Magazine', icon: BookOpen },
    { href: '/search', label: isTelugu ? 'శోధించు' : 'Search', icon: Search },
    { href: '/about', label: isTelugu ? 'మా గురించి' : 'About', icon: Info },
  ]

  const isNavItemActive = (href: string) => {
    if (href === '/') return pathname === '/'
    return pathname === href || Boolean(pathname?.startsWith(`${href}/`))
  }

  // On admin routes, show minimal header (only on mobile, hidden on desktop)
  if (isAdminRoute) {
    return (
      <header
        className="sm:hidden sticky top-0 z-50 w-full glass-editorial border-b border-warm-200"
        style={{ boxShadow: 'var(--shadow-sm)' }}
        role="banner"
      >
        <div className="h-[2px] w-full bg-brand-red" aria-hidden="true" />
        <div className="editorial-container">
          <div className="flex items-center justify-between h-16 gap-2">
            <div className="flex-shrink-0 min-w-0">
              <Logo size="sm" showText={false} className="hover:scale-105 transition-transform duration-300" />
            </div>

            <div className="flex items-center gap-2">
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-warm-300 bg-surface-warm text-ink-primary hover:border-brand-red hover:text-brand-red font-sans text-xs font-medium transition-colors touch-manipulation min-h-[44px] whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden min-[375px]:inline">{isTelugu ? 'లాగ్ అవుట్' : 'Logout'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>
    )
  }

  return (
    <>
      <header
        className="sticky top-0 z-50 w-full glass-editorial border-b border-warm-200"
        style={{ boxShadow: 'var(--shadow-sm)' }}
        role="banner"
      >
        {/* Top crimson editorial hairline */}
        <div className="h-[2px] w-full bg-brand-red" aria-hidden="true" />

        <div className="editorial-container">
          <div className="flex items-center justify-between h-16 sm:h-18 md:h-20 gap-1.5 lg:gap-2 xl:gap-4">
            {/* Left side - Masthead Logo + Desktop Edition Context Strip (xl+ only) */}
            <div className="flex items-center gap-2.5 flex-shrink-0 min-w-0">
              <div onClick={() => closeDrawer(false)} className="flex-shrink-0 min-w-0">
                <Logo size="md" showText={false} className="min-h-[44px] hover:scale-[1.02] transition-transform duration-300" />
              </div>
              <span
                className={`hidden xl:inline-flex items-center gap-1.5 pl-2.5 border-l border-warm-300 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-secondary whitespace-nowrap ${isTelugu ? 'telugu tracking-normal' : ''
                  }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-brand-red flex-shrink-0" aria-hidden="true" />
                {isTelugu ? 'తెలుగు & ఆంగ్ల దినపత్రిక' : 'Telugu & English Daily'}
              </span>
            </div>

            {/* Desktop Navigation */}
            <nav
              className="hidden md:flex items-center gap-0.5 lg:gap-1 flex-1 justify-center min-w-0"
              aria-label={isTelugu ? 'ప్రధాన నావిగేషన్' : 'Main navigation'}
            >
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = isNavItemActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group relative flex items-center gap-1.5 px-1.5 lg:px-2.5 xl:px-3.5 py-2 rounded-lg transition-colors duration-200 touch-manipulation min-h-[44px] whitespace-nowrap font-sans text-xs lg:text-[13px] xl:text-sm font-medium ${
                      isActive
                        ? 'text-brand-red font-semibold'
                        : 'text-ink-primary hover:text-brand-red hover:bg-warm-100'
                    }`}
                  >
                    <Icon
                      className={`hidden xl:block w-4 h-4 flex-shrink-0 transition-transform duration-200 ${isActive ? 'text-brand-red' : 'text-ink-secondary group-hover:text-brand-red group-hover:scale-105'
                        }`}
                      aria-hidden="true"
                    />
                    <span className={isTelugu ? 'telugu' : ''}>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="header-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute bottom-0.5 left-2 right-2 xl:left-3 xl:right-3 h-0.5 rounded-full bg-brand-red"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                )
              })}
            </nav>

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-1 lg:gap-1.5 xl:gap-2 flex-shrink-0">
              <LanguageToggle />
              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="flex items-center gap-1.5 px-2 lg:px-2.5 xl:px-3.5 py-2 rounded-lg bg-warm-900 hover:bg-warm-800 text-white font-sans text-xs lg:text-[13px] xl:text-sm font-medium transition-colors duration-200 shadow-sm touch-manipulation min-h-[44px] whitespace-nowrap"
                    >
                      <Shield className="hidden xl:block w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span className={isTelugu ? 'telugu' : ''}>{isTelugu ? 'అడ్మిన్' : 'Admin'}</span>
                    </Link>
                  )}
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-1.5 px-2 lg:px-2.5 xl:px-3.5 py-2 rounded-lg border border-warm-300 bg-surface-warm text-ink-primary hover:border-brand-red hover:text-brand-red font-sans text-xs lg:text-[13px] xl:text-sm font-medium transition-colors duration-200 touch-manipulation min-h-[44px] whitespace-nowrap"
                  >
                    <User className="hidden xl:block w-4 h-4 flex-shrink-0" aria-hidden="true" />
                    <span className={isTelugu ? 'telugu' : ''}>{isTelugu ? 'డాష్‌బోర్డ్' : 'Dashboard'}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 px-2 lg:px-2.5 xl:px-3.5 py-2 rounded-lg border border-warm-300 bg-surface-warm text-ink-primary hover:border-brand-red hover:text-brand-red font-sans text-xs lg:text-[13px] xl:text-sm font-medium transition-colors duration-200 touch-manipulation min-h-[44px] whitespace-nowrap"
                  >
                    <LogOut className="hidden xl:block w-4 h-4 flex-shrink-0" aria-hidden="true" />
                    <span className={isTelugu ? 'telugu' : ''}>{isTelugu ? 'లాగ్ అవుట్' : 'Logout'}</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-1.5 px-3 lg:px-4 xl:px-5 py-2 rounded-lg bg-brand-red hover:bg-brand-red-hover text-white font-sans text-xs lg:text-[13px] xl:text-sm font-semibold transition-colors duration-200 shadow-sm hover:shadow-warm touch-manipulation min-h-[44px] whitespace-nowrap"
                >
                  <LogIn className="hidden xl:block w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span className={isTelugu ? 'telugu' : ''}>{isTelugu ? 'లాగిన్' : 'Login'}</span>
                </Link>
              )}
            </div>

            {/* Mobile Actions */}
            <div className="flex md:hidden items-center gap-2 flex-shrink-0">
              <LanguageToggle />
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => {
                  if (isMobileMenuOpen) {
                    closeDrawer(true)
                  } else {
                    setIsMobileMenuOpen(true)
                  }
                }}
                className="p-2.5 rounded-lg bg-surface-warm border border-warm-300 text-ink-primary hover:border-brand-red hover:text-brand-red transition-colors duration-200 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={
                  isMobileMenuOpen
                    ? isTelugu
                      ? 'మెనూ మూసివేయి (Close menu)'
                      : 'Close menu'
                    : isTelugu
                      ? 'మెనూ తెరువు (Open menu)'
                      : 'Open menu'
                }
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-navigation-drawer"
              >
                {isMobileMenuOpen ? (
                  <X className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Menu className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Accessible Slide-Over Mobile Drawer rendered OUTSIDE <header> so backdrop-filter never clips fixed positioning */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[110] md:hidden">
          {/* Backdrop scrim */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            onClick={() => closeDrawer(true)}
            className="fixed inset-0 bg-[rgba(42,39,36,0.5)] backdrop-blur-sm"
          />

          {/* Drawer Dialog */}
          <motion.div
            id="mobile-navigation-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={isTelugu ? 'మొబైల్ నావిగేషన్' : 'Mobile navigation'}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="fixed inset-y-0 right-0 w-full max-w-xs bg-surface-warm border-l border-warm-200 shadow-warm-xl flex flex-col overflow-y-auto"
          >
            {/* Top crimson accent */}
            <div className="h-[3px] w-full bg-brand-red flex-shrink-0" aria-hidden="true" />

            {/* Drawer Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-warm-200">
              <div onClick={() => closeDrawer(false)}>
                <Logo size="sm" showText={false} className="min-h-[44px]" />
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => closeDrawer(true)}
                className="p-2 rounded-lg border border-warm-300 bg-white text-ink-primary hover:border-brand-red hover:text-brand-red transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={isTelugu ? 'మెనూ మూసివేయి (Close menu)' : 'Close menu'}
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Drawer Edition Strip */}
            <div className="px-5 py-2.5 bg-warm-100 border-b border-warm-200 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-red flex-shrink-0" aria-hidden="true" />
              <span className={`text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary ${isTelugu ? 'telugu tracking-normal' : ''}`}>
                {isTelugu ? 'తెలుగు & ఆంగ్ల దినపత్రిక' : 'Telugu & English Daily'}
              </span>
            </div>

            {/* Drawer Links */}
            <nav className="flex-1 px-4 py-4 flex flex-col gap-1.5" aria-label={isTelugu ? 'మొబైల్ నావిగేషన్' : 'Mobile navigation'}>
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = isNavItemActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onClick={() => closeDrawer(false)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors touch-manipulation min-h-[48px] font-sans text-base font-medium ${isActive
                      ? 'bg-[var(--accent-red-soft)] text-brand-red font-semibold border border-[rgba(196,30,58,0.2)]'
                      : 'text-ink-primary hover:bg-warm-100 hover:text-brand-red'
                      }`}
                  >
                    <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-brand-red' : 'text-ink-secondary'}`} aria-hidden="true" />
                    <span className={isTelugu ? 'telugu' : ''}>{item.label}</span>
                  </Link>
                )
              })}
            </nav>

            {/* Drawer Auth Section */}
            <div className="p-4 border-t border-warm-200 bg-paper-warm space-y-2.5">
              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => closeDrawer(false)}
                      className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-warm-900 hover:bg-warm-800 text-white transition-colors touch-manipulation min-h-[48px] font-sans font-medium"
                    >
                      <Shield className="w-5 h-5" aria-hidden="true" />
                      <span className={isTelugu ? 'telugu' : ''}>{isTelugu ? 'అడ్మిన్' : 'Admin'}</span>
                    </Link>
                  )}
                  <Link
                    href="/dashboard"
                    onClick={() => closeDrawer(false)}
                    className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-warm-300 bg-white text-ink-primary hover:border-brand-red hover:text-brand-red transition-colors touch-manipulation min-h-[48px] font-sans font-medium"
                  >
                    <User className="w-5 h-5" aria-hidden="true" />
                    <span className={isTelugu ? 'telugu' : ''}>{isTelugu ? 'డాష్‌బోర్డ్' : 'Dashboard'}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-warm-300 bg-white text-ink-primary hover:border-brand-red hover:text-brand-red transition-colors touch-manipulation min-h-[48px] font-sans font-medium"
                  >
                    <LogOut className="w-5 h-5" aria-hidden="true" />
                    <span className={isTelugu ? 'telugu' : ''}>{isTelugu ? 'లాగ్ అవుట్' : 'Logout'}</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => closeDrawer(false)}
                  className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white transition-colors touch-manipulation min-h-[48px] font-sans font-semibold shadow-sm"
                >
                  <LogIn className="w-5 h-5" aria-hidden="true" />
                  <span className={isTelugu ? 'telugu' : ''}>{isTelugu ? 'లాగిన్' : 'Login'}</span>
                </Link>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </>
  )
}
