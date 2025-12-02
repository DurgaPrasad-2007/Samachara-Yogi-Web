'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'

export function PopupAd() {
  const pathname = usePathname()
  const { language } = useLanguage()
  const [showPopup, setShowPopup] = useState(false)
  const [mounted, setMounted] = useState(false)
  
  // Hide on admin routes
  const isAdminRoute = pathname?.startsWith('/admin') ?? false

  useEffect(() => {
    setMounted(true)
    
    // Don't show on admin routes
    if (isAdminRoute) return
    
    // Check if popup was shown today
    const today = new Date().toDateString()
    const lastShown = localStorage.getItem('popup-ad-shown-date')
    
    if (lastShown !== today) {
      // Show popup after 30 seconds delay
      const timer = setTimeout(() => {
        setShowPopup(true)
        localStorage.setItem('popup-ad-shown-date', today)
      }, 30000) // 30 seconds
      
      return () => clearTimeout(timer)
    }
  }, [isAdminRoute])

  const handleClose = () => {
    setShowPopup(false)
  }

  const content = {
    TELUGU: {
      title: 'రిపోర్టర్ ఉద్యోగ అవకాశాలు',
      message: 'మేము మా బృందంలో చేరడానికి ప్రతిభావంతమైన రిపోర్టర్లను వెతుకుతున్నాము. మీరు వార్తల రచనలో ఆసక్తి కలిగి ఉంటే, మాకు సంప్రదించండి.',
      contactButton: 'మమ్మల్ని సంప్రదించండి',
      closeButton: 'మూసివేయి',
    },
    ENGLISH: {
      title: 'Reporter Job Opportunities',
      message: 'We are looking for talented reporters to join our team. If you are interested in news writing, please contact us.',
      contactButton: 'Contact Us',
      closeButton: 'Close',
    },
  }

  const t = content[language]

  if (!mounted || !showPopup) return null

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
      style={{
        background: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(4px)',
      }}
      onClick={handleClose}
    >
      <div 
        className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 rounded-lg transition-all duration-300 hover:bg-warm-100 touch-manipulation"
          style={{ color: 'var(--warm-600)' }}
          aria-label={t.closeButton}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="pr-8">
          <h3 
            className={`text-xl sm:text-2xl font-bold mb-4 font-serif ${language === LanguageType.TELUGU ? 'telugu' : ''}`}
            style={{ color: 'var(--heading)' }}
          >
            {t.title}
          </h3>
          
          <p 
            className={`text-sm sm:text-base mb-6 font-sans leading-relaxed ${language === LanguageType.TELUGU ? 'telugu' : ''}`}
            style={{ color: 'var(--warm-700)' }}
          >
            {t.message}
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/contact"
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
              style={{ 
                background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' 
              }}
              onClick={handleClose}
            >
              {t.contactButton}
            </Link>
            
            <button
              onClick={handleClose}
              className="px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:bg-warm-100 touch-manipulation min-h-[48px]"
              style={{ 
                border: '1px solid var(--warm-300)',
                color: 'var(--warm-700)'
              }}
            >
              {t.closeButton}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

