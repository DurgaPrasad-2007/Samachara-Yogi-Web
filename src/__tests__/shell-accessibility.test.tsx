/** @jest-environment jsdom */
import React from 'react'
import '@testing-library/jest-dom'
import { render, screen, fireEvent, act, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

let mockPathname = '/'

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
}))

jest.mock('next/link', () => {
  return function MockLink({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    )
  }
})

jest.mock('next/image', () => {
  return function MockImage({
    src,
    alt,
    fill: _fill,
    priority: _priority,
    sizes: _sizes,
    ...rest
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean
    priority?: boolean
    sizes?: string
  }) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={typeof src === 'string' ? src : ''} alt={alt || ''} {...rest} />
  }
})

import { LanguageProvider } from '@/contexts/LanguageContext'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { LanguageToggle } from '@/components/LanguageToggle'
import { MotionProvider } from '@/components/MotionClient'

type MediaListener = (event: MediaQueryListEvent) => void

let desktopMatches = false
let reducedMotionMatches = false
const mediaListeners = new Map<string, Set<MediaListener>>()

function installBrowserMocks() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: jest.fn((query: string) => {
      const isDesktop = query.includes('768px')
      const isReduced = query.includes('prefers-reduced-motion')
      return {
        get matches() {
          if (isDesktop) return desktopMatches
          if (isReduced) return reducedMotionMatches
          return false
        },
        media: query,
        onchange: null,
        addEventListener: (_type: string, cb: MediaListener) => {
          if (!mediaListeners.has(query)) mediaListeners.set(query, new Set())
          mediaListeners.get(query)!.add(cb)
        },
        removeEventListener: (_type: string, cb: MediaListener) => {
          mediaListeners.get(query)?.delete(cb)
        },
        addListener: (cb: MediaListener) => {
          if (!mediaListeners.has(query)) mediaListeners.set(query, new Set())
          mediaListeners.get(query)!.add(cb)
        },
        removeListener: (cb: MediaListener) => {
          mediaListeners.get(query)?.delete(cb)
        },
        dispatchEvent: jest.fn(),
      }
    }),
  })

  global.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
    root = null
    rootMargin = ''
    thresholds = []
  } as unknown as typeof global.IntersectionObserver

  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ user: null }),
  }) as unknown as typeof global.fetch
}

function triggerMediaChange(querySubstring: string, matches: boolean) {
  if (querySubstring.includes('768px')) desktopMatches = matches
  if (querySubstring.includes('prefers-reduced-motion')) reducedMotionMatches = matches
  for (const [query, listeners] of mediaListeners.entries()) {
    if (query.includes(querySubstring)) {
      listeners.forEach((cb) => cb({ matches, media: query } as MediaQueryListEvent))
    }
  }
}

describe('Shell Accessibility & Navigation Contracts', () => {
  beforeEach(() => {
    mockPathname = '/'
    desktopMatches = false
    reducedMotionMatches = false
    mediaListeners.clear()
    document.cookie = 'lang=ENGLISH; path=/; max-age=31536000'
    document.body.style.overflow = ''
    installBrowserMocks()
  })

  describe('Header & Desktop Navigation', () => {
    it('renders semantic banner, main navigation landmark, active aria-current, and accessible mobile trigger', async () => {
      mockPathname = '/epaper'
      render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      const banner = screen.getByRole('banner')
      expect(banner).toBeInTheDocument()

      const nav = within(banner).getByRole('navigation', { name: 'Main navigation' })
      expect(nav).toBeInTheDocument()

      const epaperLink = within(nav).getByRole('link', { name: /E-paper/i })
      expect(epaperLink).toHaveAttribute('href', '/epaper')
      expect(epaperLink).toHaveAttribute('aria-current', 'page')

      const homeLink = within(nav).getByRole('link', { name: /Home/i })
      expect(homeLink).not.toHaveAttribute('aria-current')

      for (const label of [/Home/i, /E-paper/i, /Magazine/i, /Search/i, /About/i]) {
        expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument()
      }

      const langButtons = within(banner).getAllByRole('button', { name: /Toggle language/i })
      expect(langButtons.length).toBeGreaterThanOrEqual(1)
      expect(langButtons[0].className).toContain('min-h-[44px]')

      const menuBtn = within(banner).getByRole('button', { name: /Open menu/i })
      expect(menuBtn).toHaveAttribute('aria-expanded', 'false')
      expect(menuBtn).toHaveAttribute('aria-controls', 'mobile-navigation-drawer')
    })

    it('renders minimal mobile-only admin bar without public Main navigation on /admin routes', () => {
      mockPathname = '/admin'
      render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument()
    })
  })

  describe('Mobile Navigation Drawer Contract', () => {
    it('opens dialog, moves focus inside, traps Tab/Shift+Tab, closes on Escape, and restores focus to menu button', async () => {
      const user = userEvent.setup()
      render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      const menuBtn = screen.getByRole('button', { name: /Open menu/i })
      await user.click(menuBtn)

      const drawer = screen.getByRole('dialog')
      expect(drawer).toHaveAttribute('id', 'mobile-navigation-drawer')
      expect(drawer).toHaveAttribute('aria-modal', 'true')
      expect(drawer).toHaveAttribute('aria-label')
      expect(menuBtn).toHaveAttribute('aria-expanded', 'true')
      expect(document.body.style.overflow).toBe('hidden')

      // Initial focus must move inside the drawer
      expect(drawer.contains(document.activeElement)).toBe(true)

      // Collect focusable elements inside drawer to verify Tab & Shift+Tab trap
      const focusable = Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      expect(focusable.length).toBeGreaterThan(2)
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      // Tab from last wraps to first
      last.focus()
      expect(document.activeElement).toBe(last)
      fireEvent.keyDown(document, { key: 'Tab' })
      expect(document.activeElement).toBe(first)

      // Shift+Tab from first wraps to last
      first.focus()
      expect(document.activeElement).toBe(first)
      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
      expect(document.activeElement).toBe(last)

      // Escape closes drawer and restores focus to hamburger button
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(menuBtn).toHaveAttribute('aria-expanded', 'false')
      expect(document.activeElement).toBe(menuBtn)
      expect(document.body.style.overflow).toBe('')
    })

    it('closes on backdrop click and restores focus to menu button', async () => {
      const user = userEvent.setup()
      render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      const menuBtn = screen.getByRole('button', { name: /Open menu/i })
      await user.click(menuBtn)
      expect(screen.getByRole('dialog')).toBeInTheDocument()

      const backdrop = document.querySelector('[aria-hidden="true"].fixed') as HTMLElement | null
      expect(backdrop).not.toBeNull()
      if (backdrop) {
        await user.click(backdrop)
      }

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(document.activeElement).toBe(menuBtn)
    })

    it('auto-closes when pathname changes or viewport resizes to desktop', async () => {
      const user = userEvent.setup()
      const { rerender } = render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      const menuBtn = screen.getByRole('button', { name: /Open menu/i })
      await user.click(menuBtn)
      expect(screen.getByRole('dialog')).toBeInTheDocument()

      // Pathname change auto-close
      mockPathname = '/magazine'
      rerender(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      // Re-open and test desktop media query change auto-close
      await user.click(screen.getByRole('button', { name: /Open menu/i }))
      expect(screen.getByRole('dialog')).toBeInTheDocument()

      act(() => {
        triggerMediaChange('768px', true)
      })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  describe('LanguageToggle', () => {
    it('renders accessible toggle button with 44px touch height and bilingual label', () => {
      render(
        <LanguageProvider>
          <LanguageToggle />
        </LanguageProvider>
      )

      const btn = screen.getByRole('button', { name: /Toggle language/i })
      expect(btn.className).toContain('min-h-[44px]')
      expect(btn).toHaveTextContent('తెలుగు')
    })

    it('displays English switch label when lang=TELUGU cookie is active', () => {
      document.cookie = 'lang=TELUGU; path=/; max-age=31536000'
      render(
        <LanguageProvider>
          <LanguageToggle />
        </LanguageProvider>
      )

      const btn = screen.getByRole('button', { name: /Toggle language/i })
      expect(btn).toHaveTextContent('English')
    })
  })

  describe('Footer Landmarks, Heading Hierarchy & Viewer Hiding', () => {
    it('renders contentinfo, nav landmarks, h2 headings without skipping levels, and 44px touch links', () => {
      render(
        <LanguageProvider>
          <Footer />
        </LanguageProvider>
      )

      const footer = screen.getByRole('contentinfo')
      expect(footer).toBeInTheDocument()

      const navs = within(footer).getAllByRole('navigation')
      expect(navs.length).toBeGreaterThanOrEqual(2)
      navs.forEach((nav) => {
        expect(nav).toHaveAttribute('aria-label')
      })

      const h2s = within(footer).getAllByRole('heading', { level: 2 })
      expect(h2s.length).toBeGreaterThanOrEqual(3)
      expect(within(footer).queryAllByRole('heading', { level: 3 })).toHaveLength(0)

      const footerLinks = within(footer).getAllByRole('link')
      footerLinks.forEach((link) => {
        expect(link.className).toContain('min-h-[44px]')
      })
    })

    it('returns null on /epaper/[id] and /magazine/[id] viewer routes', () => {
      mockPathname = '/epaper/issue-123'
      const { container, rerender } = render(
        <LanguageProvider>
          <Footer />
        </LanguageProvider>
      )
      expect(container.firstChild).toBeNull()

      mockPathname = '/magazine/mag-456'
      rerender(
        <LanguageProvider>
          <Footer />
        </LanguageProvider>
      )
      expect(container.firstChild).toBeNull()
    })

    it('renders Telugu footer copy when lang=TELUGU cookie is set', () => {
      document.cookie = 'lang=TELUGU; path=/; max-age=31536000'
      render(
        <LanguageProvider>
          <Footer />
        </LanguageProvider>
      )

      expect(screen.getByRole('contentinfo')).toHaveTextContent('ద్రుత లింక్‌లు')
    })
  })

  describe('MotionProvider', () => {
    it('wraps children in MotionConfig reducedMotion="user" and keeps content visible under reduced motion', () => {
      reducedMotionMatches = true
      render(
        <MotionProvider>
          <div data-testid="motion-child">Editorial Content</div>
        </MotionProvider>
      )

      expect(screen.getByTestId('motion-child')).toBeVisible()
      expect(screen.getByText('Editorial Content')).toBeInTheDocument()
    })
  })
})
