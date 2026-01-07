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

  // Hide on admin routes
  const isAdminRoute = pathname?.startsWith('/admin') ?? false

  useEffect(() => {
    setMounted(true)

    // Check if banner was dismissed today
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
      message: '🎯 మేము న్యూస్ రిపోర్టర్లను నియమిస్తున్నాము!',
      clickHere: 'ఇక్కడ క్లిక్ చేయండి',
    },
    ENGLISH: {
      message: '🎯 We are hiring News Reporters!',
      clickHere: 'Click Here',
    },
  }

  const t = content[language]

  if (!mounted || !showBanner || isAdminRoute) return null

  return (
    <div
      className="relative overflow-hidden py-1.5 sm:py-2"
      style={{
        background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)',
      }}
    >
      <div className="flex items-center">
        <div className="flex-shrink-0 px-2 sm:px-3 flex items-center gap-2">
          <Megaphone className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
        </div>

        <div className="flex-1 overflow-hidden">
          <div
            className={`whitespace-nowrap animate-scroll-left flex items-center gap-2 sm:gap-4 ${language === LanguageType.TELUGU ? 'telugu' : ''}`}
            style={{
              color: 'white',
              fontWeight: 500,
            }}
          >
            <span className="text-xs sm:text-sm">{t.message}</span>
            <Link
              href="/contact"
              className="flex-shrink-0 whitespace-nowrap inline-flex items-center px-3 py-0.5 sm:px-3 sm:py-1 bg-white text-red-600 rounded-full text-[10px] sm:text-xs font-bold hover:bg-yellow-100 transition-colors duration-200 shadow-sm"
            >
              {t.clickHere}
            </Link>
            <span className="text-xs sm:text-sm">&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;</span>
            <span className="text-xs sm:text-sm">{t.message}</span>
            <Link
              href="/contact"
              className="flex-shrink-0 whitespace-nowrap inline-flex items-center px-3 py-0.5 sm:px-3 sm:py-1 bg-white text-red-600 rounded-full text-[10px] sm:text-xs font-bold hover:bg-yellow-100 transition-colors duration-200 shadow-sm"
            >
              {t.clickHere}
            </Link>
            <span className="text-xs sm:text-sm">&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;</span>
            <span className="text-xs sm:text-sm">{t.message}</span>
            <Link
              href="/contact"
              className="flex-shrink-0 whitespace-nowrap inline-flex items-center px-3 py-0.5 sm:px-3 sm:py-1 bg-white text-red-600 rounded-full text-[10px] sm:text-xs font-bold hover:bg-yellow-100 transition-colors duration-200 shadow-sm"
            >
              {t.clickHere}
            </Link>
          </div>
        </div>

        <button
          onClick={handleClose}
          className="flex-shrink-0 px-2 sm:px-3 py-1 text-white/80 hover:text-white transition-colors duration-200"
          aria-label="Close banner"
        >
          <X className="w-3 h-3 sm:w-4 sm:h-4" />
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
          animation: scroll-left 20s linear infinite;
        }
      `}</style>
    </div>
  )
}

