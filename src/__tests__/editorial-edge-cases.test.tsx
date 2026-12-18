/** @jest-environment jsdom */
import React from 'react'
import '@testing-library/jest-dom'
import { render, screen, fireEvent, act, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mockPush = jest.fn()
let mockPathname: string | null = '/'

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => mockPathname,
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
    unoptimized: _unoptimized,
    ...rest
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean
    priority?: boolean
    sizes?: string
    unoptimized?: boolean
  }) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={typeof src === 'string' ? src : ''} alt={alt || ''} {...rest} />
  }
})

jest.mock('@prisma/client', () => ({
  Language: {
    TELUGU: 'TELUGU',
    ENGLISH: 'ENGLISH',
  },
  ConsentCategory: {
    NECESSARY: 'NECESSARY',
    ANALYTICS: 'ANALYTICS',
    FUNCTIONAL: 'FUNCTIONAL',
    MARKETING: 'MARKETING',
  },
}))

const mockGetLanguage = jest.fn()
const mockGetTodaysNewspaper = jest.fn()
const mockGetThisMonthsMagazine = jest.fn()
const mockGetRecentNewspapers = jest.fn()

jest.mock('@/lib/get-language', () => ({
  getLanguage: () => mockGetLanguage(),
}))

jest.mock('@/lib/queries', () => ({
  getTodaysNewspaper: (...args: unknown[]) => mockGetTodaysNewspaper(...args),
  getThisMonthsMagazine: (...args: unknown[]) => mockGetThisMonthsMagazine(...args),
  getRecentNewspapers: (...args: unknown[]) => mockGetRecentNewspapers(...args),
}))

jest.mock('@/lib/media-url', () => ({
  getMaskedMediaUrl: (url: string | null | undefined) => {
    if (!url) return null
    return url.startsWith('/api/media/') ? url : `/api/media/${url.replace(/^\/+/, '')}`
  },
}))

jest.mock('@/lib/media-url-client', () => ({
  getMaskedMediaUrl: (url: string | null | undefined) => {
    if (!url) return null
    return url.startsWith('/api/media/') ? url : `/api/media/${url.replace(/^\/+/, '')}`
  },
}))

jest.mock('@/lib/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}))

// Mocks for signed-url route runtime verification
const mockGetCurrentUser = jest.fn()
const mockCheckStorageLimit = jest.fn()
const mockGetSignedUrl = jest.fn()
const mockPutObjectInputs: unknown[] = []
const mockS3ClientConfigs: unknown[] = []

jest.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}))

jest.mock('@/lib/auth', () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}))

jest.mock('@/lib/storage-limit', () => ({
  checkStorageLimit: (size: number) => mockCheckStorageLimit(size),
}))

jest.mock('@/lib/rate-limit', () => ({
  rateLimit: () => ({ allowed: true, remaining: 99, resetTime: Date.now() + 60_000 }),
  getClientIdentifier: () => 'test-client',
  RateLimitPresets: {
    upload: { maxRequests: 100, windowMs: 60_000 },
  },
}))

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation((cfg: unknown) => {
    mockS3ClientConfigs.push(cfg)
    return { __isMockS3Client: true, cfg }
  }),
  PutObjectCommand: jest.fn().mockImplementation((input: unknown) => {
    mockPutObjectInputs.push(input)
    return { __isMockPutObjectCommand: true, input }
  }),
}))

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: (...args: unknown[]) => mockGetSignedUrl(...args),
}))

import { Language } from '@/types/language'
import { LanguageProvider } from '@/contexts/LanguageContext'
import HomePage from '@/app/page'
import { HomeEditorialShowcase } from '@/components/HomeEditorialShowcase'
import { HomeVerification } from '@/components/HomeVerification'
import { CoverImage } from '@/components/CoverImage'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { PopupAd } from '@/components/PopupAd'
import { CookieConsent } from '@/components/CookieConsent'
import { ScrollingBanner } from '@/components/ScrollingBanner'
import { POST as signedUrlPOST } from '@/app/api/storage/signed-url/route'

function installBrowserMocks() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: jest.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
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

describe('Gate 2 Editorial Edge Cases & Regression Probes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname = '/'
    mockPutObjectInputs.length = 0
    mockS3ClientConfigs.length = 0
    document.cookie = 'lang=ENGLISH; path=/; max-age=31536000'
    document.body.style.overflow = ''
    localStorage.clear()
    installBrowserMocks()
    mockGetLanguage.mockResolvedValue(Language.ENGLISH)
    mockGetTodaysNewspaper.mockResolvedValue(null)
    mockGetThisMonthsMagazine.mockResolvedValue(null)
    mockGetRecentNewspapers.mockResolvedValue([])
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('HomePage & HomeEditorialShowcase Null/Empty DB & Fallback Probes', () => {
    it('renders cleanly in English and Telugu when DB returns null/empty for all queries', async () => {
      const enUi = await HomePage()
      const { container, unmount } = render(<LanguageProvider>{enUi}</LanguageProvider>)

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Samachara Yogi')
      expect(screen.getByText('No e-paper available for today')).toBeInTheDocument()
      expect(screen.getByText('No magazine available for this month')).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: /Recent Issues/i })).not.toBeInTheDocument()

      // Fallback CTA hrefs point to index routes
      const heroEpaperCta = screen.getAllByRole('link', { name: /Today's E-paper/i })[0]
      expect(heroEpaperCta).toHaveAttribute('href', '/epaper')
      const heroMagCta = screen.getAllByRole('link', { name: /This Month's Magazine/i })[0]
      expect(heroMagCta).toHaveAttribute('href', '/magazine')

      // Heading order remains valid without skipped levels
      const headings = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'))
      let prev = 1
      for (const h of headings) {
        const level = Number(h.tagName.slice(1))
        expect(level).toBeLessThanOrEqual(prev + 1)
        prev = level
      }
      unmount()

      // Telugu empty state
      document.cookie = 'lang=TELUGU; path=/; max-age=31536000'
      mockGetLanguage.mockResolvedValue(Language.TELUGU)
      const teUi = await HomePage()
      render(<LanguageProvider>{teUi}</LanguageProvider>)
      expect(screen.getByText('నేటి ఈ-పేపర్ ఇంకా అందుబాటులో లేదు')).toBeInTheDocument()
      expect(screen.getByText('ఈ నెల మాగజైన్ ఇంకా అందుబాటులో లేదు')).toBeInTheDocument()
    })

    it('recovers gracefully when all database queries reject', async () => {
      mockGetTodaysNewspaper.mockRejectedValue(new Error('DB connection lost'))
      mockGetThisMonthsMagazine.mockRejectedValue(new Error('DB connection lost'))
      mockGetRecentNewspapers.mockRejectedValue(new Error('DB connection lost'))

      const ui = await HomePage()
      render(<LanguageProvider>{ui}</LanguageProvider>)

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Samachara Yogi')
      expect(screen.getByText('No e-paper available for today')).toBeInTheDocument()
      expect(screen.getByText('No magazine available for this month')).toBeInTheDocument()
    })

    it('renders fallback placeholders cleanly when featured/recent items have null coverSrc', () => {
      render(
        <LanguageProvider>
          <HomeEditorialShowcase
            initialLang={Language.ENGLISH}
            formattedTodayDate="December 17, 2026"
            todaysEpaper={{
              id: 'ep-fallback',
              title: 'Fallback Edition',
              formattedDate: 'December 17, 2026',
              coverSrc: null,
              isFallback: true,
            }}
            monthlyMagazine={{
              id: 'mag-no-cover',
              title: 'Monthly Without Cover',
              formattedDate: 'December 2026',
              coverSrc: null,
            }}
            recentIssues={[
              {
                id: 'recent-no-cover',
                title: 'Recent Without Cover',
                formattedDate: 'Dec 16, 2026',
                coverSrc: null,
              },
            ]}
          />
        </LanguageProvider>
      )

      expect(screen.getAllByText('Latest').length).toBeGreaterThanOrEqual(2)
      expect(screen.getByText('Latest published dispatch ready to read')).toBeInTheDocument()
      expect(screen.getAllByText('Preview unavailable')).toHaveLength(3)
    })

    it('handles very long Telugu titles without crashing or breaking semantic structure', () => {
      document.cookie = 'lang=TELUGU; path=/; max-age=31536000'
      const longTeluguTitle =
        'సమాచార యోగి ప్రత్యేక సంచిక '.repeat(12).trim() + ' — ఆంధ్రప్రదేశ్ & తెలంగాణ సమగ్ర వార్తా సంపుటి'

      render(
        <LanguageProvider>
          <HomeEditorialShowcase
            initialLang={Language.TELUGU}
            formattedTodayDate="December 17, 2026"
            todaysEpaper={{
              id: 'te-long-1',
              title: longTeluguTitle,
              formattedDate: 'December 17, 2026',
              coverSrc: 'covers/te-1.jpg',
              isFallback: false,
            }}
            monthlyMagazine={{
              id: 'te-mag-1',
              title: longTeluguTitle,
              formattedDate: 'December 2026',
              coverSrc: null,
            }}
            recentIssues={[
              {
                id: 'te-rec-1',
                title: longTeluguTitle,
                formattedDate: 'Dec 17, 2026',
                coverSrc: null,
              },
            ]}
          />
        </LanguageProvider>
      )

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('సమాచార యోగి')
      expect(screen.getAllByText(longTeluguTitle).length).toBeGreaterThanOrEqual(3)
    })

    it('REGRESSION: HomePage serializedTodaysEpaper falls back to non-PDF page imageUrl when thumbnailUrl is null', async () => {
      const issueWithOnlyImageUrl = {
        id: 'paper-img-only',
        title: 'Image Only Edition',
        date: new Date('2026-12-17T00:00:00.000Z'),
        language: 'ENGLISH',
        status: 'PUBLISHED',
        pages: [
          {
            id: 'p1',
            pageNumber: 1,
            thumbnailUrl: null,
            imageUrl: 'pages/today-full.jpg',
          },
        ],
      }
      mockGetTodaysNewspaper.mockResolvedValue(issueWithOnlyImageUrl)
      mockGetRecentNewspapers.mockResolvedValue([issueWithOnlyImageUrl])

      const ui = await HomePage()
      render(<LanguageProvider>{ui}</LanguageProvider>)

      // Both Today's E-paper cover and Recent Issues cover should render the image, not "Preview unavailable"
      const coverImgs = screen.getAllByAltText(/Image Only Edition/)
      expect(coverImgs).toHaveLength(2)
      coverImgs.forEach((img) => {
        expect(img).toHaveAttribute('src', '/api/media/pages/today-full.jpg')
      })
    })
  })

  describe('HomeVerification Boundary & Special Character Probes', () => {
    const translations = {
      title: 'ID Card Verification',
      subtitle: 'Verify the authenticity of Samachara Yogi press credentials',
      inputPlaceholder: 'Enter license number',
      buttonText: 'Verify Now',
      verifying: 'Verifying...',
    }

    it('trims whitespace and URL-encodes long Telugu + special character IDs on Enter submit', async () => {
      const user = userEvent.setup()
      render(<HomeVerification translations={translations} />)

      const input = screen.getByLabelText(translations.inputPlaceholder)
      const specialInput = '   SY-2026/సమాచార#01?a=1&b=2%   '
      await user.type(input, `${specialInput}{Enter}`)

      expect(mockPush).toHaveBeenCalledTimes(1)
      expect(mockPush).toHaveBeenCalledWith(
        `/verify/${encodeURIComponent('SY-2026/సమాచార#01?a=1&b=2%')}`
      )
    })

    it('REGRESSION: ignores repeat Enter submission while verification navigation is already in flight', async () => {
      const user = userEvent.setup()
      render(<HomeVerification translations={translations} />)

      const input = screen.getByLabelText(translations.inputPlaceholder)
      await user.type(input, 'SY-2026-001{Enter}')
      expect(mockPush).toHaveBeenCalledTimes(1)

      // Pressing Enter again while isVerifying=true should not trigger duplicate router.push
      fireEvent.submit(input.closest('form')!)
      expect(mockPush).toHaveBeenCalledTimes(1)
    })
  })

  describe('CoverImage State Reset Regression Probe', () => {
    it('REGRESSION: resets failed state when src prop updates to a valid URL', () => {
      const { rerender } = render(
        <CoverImage src="covers/broken.jpg" alt="Edition Cover" type="newspaper" />
      )

      const brokenImg = screen.getByAltText('Edition Cover')
      fireEvent.error(brokenImg)
      expect(screen.getByText('Preview unavailable')).toBeInTheDocument()

      rerender(<CoverImage src="covers/recovered.jpg" alt="Edition Cover" type="newspaper" />)
      const recoveredImg = screen.getByAltText('Edition Cover')
      expect(recoveredImg).toHaveAttribute('src', '/api/media/covers/recovered.jpg')
    })
  })

  describe('Header, Mobile Drawer, Overlays, Admin & Viewer-Mode Edge Cases', () => {
    it('renders authenticated Admin controls in Telugu and dynamically updates drawer focus trap', async () => {
      document.cookie = 'lang=TELUGU; path=/; max-age=31536000'
      const user = userEvent.setup()

      render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      // Open drawer before auth resolves
      const menuBtn = screen.getByRole('button', { name: /Open menu/i })
      await user.click(menuBtn)
      const drawer = screen.getByRole('dialog', { name: /Mobile navigation|మొబైల్ నావిగేషన్/i })
      expect(drawer).toHaveAttribute('aria-label', 'మొబైల్ నావిగేషన్')

      // Now simulate authenticated SUPER_ADMIN response via auth-state-changed
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: { id: 'admin-1', roles: ['SUPER_ADMIN'] },
        }),
      }) as unknown as typeof global.fetch

      act(() => {
        window.dispatchEvent(new Event('auth-state-changed'))
      })

      await waitFor(() => {
        expect(within(drawer).getByRole('link', { name: /అడ్మిన్/ })).toBeInTheDocument()
      })

      expect(within(drawer).getByRole('link', { name: /డాష్‌బోర్డ్/ })).toBeInTheDocument()
      expect(within(drawer).getByRole('button', { name: /లాగ్ అవుట్/ })).toBeInTheDocument()

      // Focus trap should dynamically include the newly added Logout button as last focusable
      const focusables = Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      expect(last).toHaveTextContent(/లాగ్ అవుట్/)

      last.focus()
      fireEvent.keyDown(document, { key: 'Tab' })
      expect(document.activeElement).toBe(first)

      first.focus()
      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
      expect(document.activeElement).toBe(last)
    })

    it('closes drawer on Escape even when focus is on backdrop or drawer container', async () => {
      const user = userEvent.setup()
      render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      const menuBtn = screen.getByRole('button', { name: /Open menu/i })
      await user.click(menuBtn)

      const drawer = screen.getByRole('dialog', { name: /Mobile navigation|మొబైల్ నావిగేషన్/i })
      const backdrop = document.querySelector('[aria-hidden="true"].fixed') as HTMLElement
      expect(backdrop).not.toBeNull()

      // Focus backdrop/body and press Escape
      backdrop.focus()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(document.activeElement).toBe(menuBtn)

      // Re-open, blur to body (outside drawer), Tab should pull focus back inside drawer
      await user.click(menuBtn)
      const reopenedDrawer = screen.getByRole('dialog')
      ;(document.activeElement as HTMLElement)?.blur()
      fireEvent.keyDown(document, { key: 'Tab' })
      expect(reopenedDrawer.contains(document.activeElement)).toBe(true)

      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('keeps Mobile Drawer above PopupAd and CookieConsent z-index and maintains focus trap when overlays coexist', async () => {
      jest.useFakeTimers()
      render(
        <LanguageProvider>
          <Header />
          <CookieConsent />
          <PopupAd />
        </LanguageProvider>
      )

      // Advance 2s so PopupAd mounts alongside CookieConsent
      act(() => {
        jest.advanceTimersByTime(2100)
      })
      expect(screen.getByAltText('We are hiring News Reporters')).toBeInTheDocument()
      expect(screen.getByText('Cookie Consent')).toBeInTheDocument()

      const menuBtn = screen.getByRole('button', { name: /Open menu/i })
      fireEvent.click(menuBtn)

      const drawer = screen.getByRole('dialog', { name: /Mobile navigation|మొబైల్ నావిగేషన్/i })
      const drawerOverlayRoot = drawer.parentElement as HTMLElement
      expect(drawerOverlayRoot.className).toContain('z-[110]')

      const popupOverlay = screen.getByAltText('We are hiring News Reporters').closest('.fixed') as HTMLElement
      expect(popupOverlay.className).toContain('z-[100]')

      // Focus trap stays inside drawer despite PopupAd & CookieConsent buttons in DOM
      const focusables = Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      const last = focusables[focusables.length - 1]
      last.focus()
      fireEvent.keyDown(document, { key: 'Tab' })
      expect(drawer.contains(document.activeElement)).toBe(true)
      expect(document.activeElement).toBe(focusables[0])
    })

    it('restores body overflow on unmount while drawer is open and on transition to /admin', async () => {
      const user = userEvent.setup()
      document.body.style.overflow = 'auto'

      const { unmount, rerender } = render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      await user.click(screen.getByRole('button', { name: /Open menu/i }))
      expect(document.body.style.overflow).toBe('hidden')

      // Transition to /admin while drawer is open
      mockPathname = '/admin'
      rerender(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(document.body.style.overflow).toBe('auto')

      // Re-mount on /, open drawer, then unmount component directly
      mockPathname = '/'
      rerender(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )
      await user.click(screen.getByRole('button', { name: /Open menu/i }))
      expect(document.body.style.overflow).toBe('hidden')

      unmount()
      expect(document.body.style.overflow).toBe('auto')
    })

    it('hides Footer and ScrollingBanner on viewer-mode routes while Header remains operable', async () => {
      mockPathname = '/epaper/issue-42'
      const user = userEvent.setup()

      render(
        <LanguageProvider>
          <Header />
          <ScrollingBanner />
          <Footer />
        </LanguageProvider>
      )

      expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
      expect(screen.queryByRole('region', { name: /Announcement/i })).not.toBeInTheDocument()

      const menuBtn = screen.getByRole('button', { name: /Open menu/i })
      await user.click(menuBtn)
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('REGRESSION: Header retains or refreshes auth state across remount within 60s throttle window', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          user: { id: 'admin-1', roles: ['ADMIN'] },
        }),
      }) as unknown as typeof global.fetch

      const { unmount } = render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )

      act(() => {
        window.dispatchEvent(new Event('auth-state-changed'))
      })
      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
      })
      unmount()

      // Remount immediately (< 60s later): Admin should still be recognized
      render(
        <LanguageProvider>
          <Header />
        </LanguageProvider>
      )
      await waitFor(
        () => {
          expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
        },
        { timeout: 500 }
      )
    })
  })

  describe('signed-url/route.ts Runtime R2 Presigning Verification', () => {
    it('preserves admin auth check, validation, PutObjectCommand, and getSignedUrl presigning', async () => {
      // Non-admin rejected with 403
      mockGetCurrentUser.mockResolvedValue({ id: 'u1', roles: ['USER'] })
      const forbiddenRes = await signedUrlPOST({
        headers: new Headers(),
        json: async () => ({ files: [{ name: 'test.jpg', type: 'image/jpeg', size: 1024 }] }),
      } as unknown as Parameters<typeof signedUrlPOST>[0])
      expect(forbiddenRes.status).toBe(403)

      // Admin request generates presigned URL with 900s expiry and sanitized key
      mockGetCurrentUser.mockResolvedValue({ id: 'a1', roles: ['SUPER_ADMIN'] })
      mockCheckStorageLimit.mockResolvedValue(true)
      mockGetSignedUrl.mockResolvedValue('https://r2.example.com/presigned?X-Amz-Expires=900')

      const okRes = await signedUrlPOST({
        headers: new Headers(),
        json: async () => ({
          files: [{ name: '../bad path/cover image.jpg', type: 'image/jpeg', size: 2048 }],
        }),
      } as unknown as Parameters<typeof signedUrlPOST>[0])

      expect(okRes.status).toBe(200)
      const data = await okRes.json()
      expect(data.success).toBe(true)
      expect(data.signed).toEqual([
        {
          path: '_bad_path_cover_image.jpg',
          signedUrl: 'https://r2.example.com/presigned?X-Amz-Expires=900',
          token: 'r2-bypasses-token',
          bucket: 'samachara-yogi-media',
        },
      ])
      expect(mockPutObjectInputs[0]).toEqual({
        Bucket: 'samachara-yogi-media',
        Key: '_bad_path_cover_image.jpg',
        ContentType: 'image/jpeg',
        CacheControl: 'public, max-age=31536000, immutable',
      })
      expect(mockGetSignedUrl).toHaveBeenCalledWith(
        expect.objectContaining({ __isMockS3Client: true }),
        expect.objectContaining({ __isMockPutObjectCommand: true }),
        { expiresIn: 900 }
      )
    })
  })
})
