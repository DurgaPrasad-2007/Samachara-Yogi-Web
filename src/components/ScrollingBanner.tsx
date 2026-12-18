'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { X, Megaphone } from 'lucide-react'

export function ScrollingBanner() {
  const pathname = usePathname()
  const { language } = useLanguage()
  const [showBanner, setShowBanner] = useState(true)
  const [mounted, setMounted] = useState(false)
  const isAdminRoute = pathname?.startsWith('/admin') ?? false
  const isHiddenRoute = isAdminRoute || pathname?.includes('/epaper/') || pathname?.includes('/magazine/') || false

  useEffect(() => {
    setMounted(true)

    const today = new Date().toDateString()
    const dismissedDate = localStorage.getItem('scrolling-banner-dismissed-date')

    if (dismissedDate === today) {
      setShowBanner(false)
    }
  }, [])

  const handleClose = useCallback(() => {
    const today = new Date().toDateString()
    localStorage.setItem('scrolling-banner-dismissed-date', today)
    setShowBanner(false)
  }, [])

  const content = {
    TELUGU: {
      message: 'మేము న్యూస్ రిపోర్టర్లను నియమిస్తున్నాము!',
      clickHere: 'ఇక్కడ క్లిక్ చేయండి',
      closeLabel: 'ప్రకటనను మూసివేయి',
    },
    ENGLISH: {
      message: 'We are hiring News Reporters!',
      clickHere: 'Apply Now',
      closeLabel: 'Close announcement banner',
    },
  }

  const t = content[language]
  const isTelugu = language === LanguageType.TELUGU

  if (!mounted || !showBanner || isHiddenRoute) return null

  return (
    <div
      className="relative overflow-hidden border-b border-brand-red-hover bg-brand-red text-white"
      role="region"
      aria-label={isTelugu ? 'ప్రకటన' : 'Announcement'}
    >
      <div className="flex items-center min-h-[44px]">
        <div className="flex-shrink-0 px-3 flex items-center gap-2 bg-[rgba(159,22,45,0.75)] self-stretch">
          <Megaphone className="w-4 h-4 text-white" aria-hidden="true" />
        </div>

        <div className="flex-1 overflow-hidden py-1.5">
          <div
            className={`whitespace-nowrap animate-scroll-left flex items-center gap-4 text-sm font-medium text-white ${
              isTelugu ? 'telugu' : ''
            }`}
          >
            <span>{t.message}</span>
            <Link
              href="/contact"
              className="inline-flex items-center px-3 py-1 bg-surface-warm text-brand-red rounded-full text-xs font-bold hover:bg-white transition-colors duration-200 shadow-sm"
            >
              {t.clickHere}
            </Link>
            <span aria-hidden="true">&nbsp;&nbsp;•&nbsp;&nbsp;</span>
            <span aria-hidden="true">{t.message}</span>
            <Link
              href="/contact"
              tabIndex={-1}
              aria-hidden="true"
              className="inline-flex items-center px-3 py-1 bg-surface-warm text-brand-red rounded-full text-xs font-bold hover:bg-white transition-colors duration-200 shadow-sm"
            >
              {t.clickHere}
            </Link>
            <span aria-hidden="true">&nbsp;&nbsp;•&nbsp;&nbsp;</span>
            <span aria-hidden="true">{t.message}</span>
            <Link
              href="/contact"
              tabIndex={-1}
              aria-hidden="true"
              className="inline-flex items-center px-3 py-1 bg-surface-warm text-brand-red rounded-full text-xs font-bold hover:bg-white transition-colors duration-200 shadow-sm"
            >
              {t.clickHere}
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center text-white/95 hover:text-white hover:bg-brand-red-hover transition-colors duration-200"
          aria-label={t.closeLabel}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <style jsx>{`
        @keyframes scroll-left {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.33%);
          }
        }
        .animate-scroll-left {
          animation: scroll-left 22s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-scroll-left {
            animation: none;
            transform: none;
          }
        }
      `}</style>
    </div>
  )
}
