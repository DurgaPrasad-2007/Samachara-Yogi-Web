'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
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
      message: 'సమాచార యోగి వార్తా పత్రిక - తెలుగు వార్తలు, ఈ-పేపర్ మరియు మ్యాగజీన్ ఆన్‌లైన్‌లో చదవండి',
    },
    ENGLISH: {
      message: 'Samachara Yogi News - Read Telugu news, E-paper and Magazine online',
    },
  }

  const t = content[language]

  if (!mounted || !showBanner || isAdminRoute) return null

  return (
    <div 
      className="relative overflow-hidden py-2"
      style={{ 
        background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)',
      }}
    >
      <div className="flex items-center">
        <div className="flex-shrink-0 px-3 flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-white" />
        </div>
        
        <div className="flex-1 overflow-hidden">
          <div 
            className={`whitespace-nowrap animate-scroll-left ${language === LanguageType.TELUGU ? 'telugu' : ''}`}
            style={{ 
              color: 'white',
              fontSize: '0.875rem',
              fontWeight: 500,
            }}
          >
            {t.message} &nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp; {t.message} &nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp; {t.message}
          </div>
        </div>

        <button
          onClick={handleClose}
          className="flex-shrink-0 px-3 py-1 text-white/80 hover:text-white transition-colors duration-200"
          aria-label="Close banner"
        >
          <X className="w-4 h-4" />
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

