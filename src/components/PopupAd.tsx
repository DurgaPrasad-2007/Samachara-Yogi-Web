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

    if (isAdminRoute) return

    const timer = setTimeout(() => {
      setShowPopup(true)
    }, 2000)

    return () => clearTimeout(timer)
  }, [isAdminRoute])

  useEffect(() => {
    if (!mounted || !showPopup) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowPopup(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [mounted, showPopup])

  const handleClose = () => {
    setShowPopup(false)
  }

  const content = {
    TELUGU: {
      closeButton: 'మూసివేయి',
      dialogLabel: 'ప్రకటన',
    },
    ENGLISH: {
      closeButton: 'Close',
      dialogLabel: 'Announcement',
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
        role="dialog"
        aria-modal="true"
        aria-label={t.dialogLabel}
        className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-scale-in flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Logo and Close Button */}
        <div className="relative flex items-center justify-center py-3.5 px-6 border-b border-warm-200 bg-surface-warm">
          <Logo size="sm" showText={false} className="pointer-events-none" />

          <button
            type="button"
            onClick={handleClose}
            className="absolute right-4 min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-ink-secondary hover:text-ink-heading hover:bg-warm-100 transition-colors duration-200 touch-manipulation"
            aria-label={t.closeButton}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Hiring Ad Image */}
        <Link
          href="/contact"
          onClick={handleClose}
          className="block w-full cursor-pointer overflow-hidden"
        >
          <img
            src="/Reporters%20AD.png"
            alt="We are hiring News Reporters"
            className="w-full h-auto max-h-[70vh] object-contain block transition-transform duration-500 hover:scale-[1.01]"
          />
        </Link>
      </div>
    </div>
  )
}
