/** @jest-environment jsdom */
import React from 'react'
import '@testing-library/jest-dom'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mockPush = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => '/',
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

jest.mock('@prisma/client', () => ({
  Language: {
    TELUGU: 'TELUGU',
    ENGLISH: 'ENGLISH',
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

jest.mock('@/lib/prisma', () => ({
  prisma: {
    newspaperIssue: {
      count: jest.fn().mockResolvedValue(5),
    },
  },
}))

jest.mock('@/lib/media-url', () => ({
  getMaskedMediaUrl: (url: string | null | undefined) =>
    url ? `/api/media/${url.replace(/^\/+/, '')}` : null,
}))

jest.mock('@/lib/media-url-client', () => ({
  getMaskedMediaUrl: (url: string | null | undefined) =>
    url ? `/api/media/${url.replace(/^\/+/, '')}` : null,
}))

jest.mock('@/lib/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}))

import { Language } from '@/types/language'
import { LanguageProvider } from '@/contexts/LanguageContext'
import HomePage from '@/app/page'
import { HomeVerification } from '@/components/HomeVerification'
import { CoverImage } from '@/components/CoverImage'
import { TextAd } from '@/components/TextAd'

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
}

const samplePaper = {
  id: 'paper-1',
  title: 'Morning Broadsheet Edition',
  date: new Date('2026-12-17T00:00:00.000Z'),
  language: 'ENGLISH',
  status: 'PUBLISHED',
  pages: [
    {
      id: 'p1',
      pageNumber: 1,
      thumbnailUrl: 'covers/paper-1-thumb.jpg',
      imageUrl: 'pages/paper-1.jpg',
    },
  ],
}

const sampleMagazine = {
  id: 'mag-1',
  title: 'December Cultural Monthly',
  month: 12,
  year: 2026,
  language: 'ENGLISH',
  status: 'PUBLISHED',
  featuredImage: 'covers/mag-1.jpg',
  pages: [
    {
      id: 'm1',
      pageNumber: 1,
      thumbnailUrl: 'covers/mag-1-thumb.jpg',
      imageUrl: 'pages/mag-1.jpg',
    },
  ],
}

const sampleRecent = [
  samplePaper,
  {
    id: 'paper-2',
    title: 'Yesterday Edition',
    date: new Date('2026-12-16T00:00:00.000Z'),
    language: 'ENGLISH',
    status: 'PUBLISHED',
    pages: [
      {
        id: 'p2',
        pageNumber: 1,
        thumbnailUrl: 'covers/paper-2-thumb.jpg',
        imageUrl: 'pages/paper-2.jpg',
      },
    ],
  },
]

describe('Home Editorial Showcase & Components', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    document.cookie = 'lang=ENGLISH; path=/; max-age=31536000'
    installBrowserMocks()
    mockGetLanguage.mockResolvedValue(Language.ENGLISH)
    mockGetTodaysNewspaper.mockResolvedValue(samplePaper)
    mockGetThisMonthsMagazine.mockResolvedValue(sampleMagazine)
    mockGetRecentNewspapers.mockResolvedValue(sampleRecent)
  })

  describe('HomePage Semantic Heading Hierarchy & Editorial Structure', () => {
    it('renders exactly one h1 and valid h1 -> h2 -> h3 heading order without skipping levels', async () => {
      const ui = await HomePage()
      const { container } = render(<LanguageProvider>{ui}</LanguageProvider>)

      const h1s = screen.getAllByRole('heading', { level: 1 })
      expect(h1s).toHaveLength(1)
      expect(h1s[0]).toHaveTextContent(/Samachara Yogi/i)

      const h2s = screen.getAllByRole('heading', { level: 2 })
      expect(h2s.length).toBeGreaterThanOrEqual(4)

      const h3s = screen.getAllByRole('heading', { level: 3 })
      expect(h3s.length).toBeGreaterThanOrEqual(2)

      // Verify strict heading order across the entire page tree (no skipped levels)
      const allHeadings = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'))
      expect(allHeadings[0].tagName).toBe('H1')
      let prevLevel = 1
      for (const heading of allHeadings) {
        const level = Number(heading.tagName.slice(1))
        expect(level).toBeLessThanOrEqual(prevLevel + 1)
        prevLevel = level
      }
    })

    it('renders bilingual English and Telugu editorial copy cleanly', async () => {
      // English check
      const enUi = await HomePage()
      const { unmount } = render(<LanguageProvider>{enUi}</LanguageProvider>)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Samachara Yogi')
      expect(screen.getAllByText(/Today's E-paper/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/This Month's Magazine/i).length).toBeGreaterThanOrEqual(1)
      unmount()

      // Telugu check
      document.cookie = 'lang=TELUGU; path=/; max-age=31536000'
      mockGetLanguage.mockResolvedValue(Language.TELUGU)
      const teUi = await HomePage()
      render(<LanguageProvider>{teUi}</LanguageProvider>)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('సమాచార యోగి')
      expect(screen.getAllByText(/నేటి ఈ-పేపర్/).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/ఈ నెల మాగజైన్/).length).toBeGreaterThanOrEqual(1)
    })

    it('uses real <a href> links for editions, archive, and desks with zero dead buttons or cursor-pointer divs', async () => {
      const ui = await HomePage()
      const { container } = render(<LanguageProvider>{ui}</LanguageProvider>)

      // Featured issue & archive links exist
      const links = screen.getAllByRole('link')
      const hrefs = links.map((l) => l.getAttribute('href'))
      expect(hrefs).toContain('/epaper/paper-1')
      expect(hrefs).toContain('/magazine/mag-1')
      expect(hrefs).toContain('/epaper')
      expect(hrefs).toContain('/magazine')
      expect(hrefs).toContain('/search')
      expect(hrefs).toContain('/verify')

      // No dead Download <button> stub
      expect(screen.queryByRole('button', { name: /Download/i })).not.toBeInTheDocument()

      // Zero non-interactive cursor-pointer <div> elements
      const cursorPointerDivs = container.querySelectorAll('div[class*="cursor-pointer"]')
      expect(cursorPointerDivs).toHaveLength(0)
    })
  })

  describe('HomeVerification', () => {
    const translations = {
      title: 'ID Card Verification',
      subtitle: 'Verify the authenticity of Samachara Yogi press credentials',
      inputPlaceholder: 'Enter license number (e.g., SY-2026/001)',
      buttonText: 'Verify Now',
      verifying: 'Verifying...',
    }

    it('exposes accessible input label, disables empty submit, and routes to /verify/<encoded> on submit', async () => {
      const user = userEvent.setup()
      render(<HomeVerification translations={translations} />)

      const input = screen.getByLabelText(translations.inputPlaceholder)
      expect(input).toBeInTheDocument()

      const submitBtn = screen.getByRole('button', { name: /Verify Now/i })
      expect(submitBtn).toBeDisabled()

      // Whitespace-only input keeps button disabled
      await user.type(input, '   ')
      expect(submitBtn).toBeDisabled()

      await user.clear(input)
      await user.type(input, 'SY-2026/001')
      expect(submitBtn).toBeEnabled()

      await user.click(submitBtn)
      expect(mockPush).toHaveBeenCalledWith('/verify/SY-2026%2F001')
    })
  })

  describe('CoverImage', () => {
    it('renders masked cover image and falls back cleanly on image error', () => {
      render(<CoverImage src="covers/sample.jpg" alt="Daily Edition Cover" type="newspaper" />)

      const img = screen.getByAltText('Daily Edition Cover')
      expect(img).toHaveAttribute('src', '/api/media/covers/sample.jpg')

      fireEvent.error(img)
      expect(screen.queryByAltText('Daily Edition Cover')).not.toBeInTheDocument()
      expect(screen.getByText('Preview unavailable')).toBeInTheDocument()
    })

    it('renders accessible fallback immediately when src is null', () => {
      render(<CoverImage src={null} alt="Missing Magazine Cover" type="magazine" />)
      expect(screen.getByText('Preview unavailable')).toBeInTheDocument()
    })
  })

  describe('TextAd', () => {
    it('renders bilingual reporter callout and real /contact link', () => {
      const { unmount } = render(
        <LanguageProvider>
          <TextAd />
        </LanguageProvider>
      )

      expect(screen.getByText(/talented reporters/i)).toBeInTheDocument()
      const contactLink = screen.getByRole('link', { name: /Click here/i })
      expect(contactLink).toHaveAttribute('href', '/contact')
      unmount()

      document.cookie = 'lang=TELUGU; path=/; max-age=31536000'
      render(
        <LanguageProvider>
          <TextAd />
        </LanguageProvider>
      )
      expect(screen.getByText(/ప్రతిభావంతమైన రిపోర్టర్లను/)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /ఇక్కడ క్లిక్ చేయండి/ })).toHaveAttribute(
        'href',
        '/contact'
      )
    })
  })
})
