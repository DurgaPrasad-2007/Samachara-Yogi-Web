'use client'
 
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Logo } from './Logo'
 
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
    
    // Show popup after 2 seconds delay (short delay for better UX)
    const timer = setTimeout(() => {
      setShowPopup(true)
    }, 2000) // 2 seconds
    
    return () => clearTimeout(timer)
  }, [isAdminRoute])
 
  const handleClose = () => {
    setShowPopup(false)
  }
 
  const content = {
    TELUGU: {
      closeButton: 'మూసివేయి',
    },
    ENGLISH: {
      closeButton: 'Close',
    },
  }
 
  const t = content[language]
 
  if (!mounted || !showPopup) return null
 
  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
      style={{
        background: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(4px)',
      }}
      onClick={handleClose}
    >
      <div 
        className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-scale-in flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Logo and Close Button */}
        <div className="relative flex items-center justify-center py-3.5 px-6 border-b border-warm-200/60 bg-warm-50/50">
          <Logo size="sm" showText={true} className="pointer-events-none" />
          
          <button
            onClick={handleClose}
            className="absolute right-4 p-2 rounded-xl text-warm-500 hover:text-warm-800 hover:bg-warm-100 transition-all duration-300 touch-manipulation"
            aria-label={t.closeButton}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
 
        {/* Hiring Ad Image */}
        <Link 
          href="/contact" 
          onClick={handleClose}
          className="block w-full cursor-pointer overflow-hidden"
        >
          <img 
            src="https://cdn.corenexis.com/f/uLJQexFR8BL.jpeg"
            alt="We are hiring News Reporters"
            className="w-full h-auto max-h-[70vh] object-contain block transition-transform duration-500 hover:scale-[1.01]"
          />
        </Link>
      </div>
    </div>
  )
}

