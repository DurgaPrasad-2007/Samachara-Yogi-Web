'use client'

import { Language as LanguageType } from '@/types/language'
import { useLanguage } from '@/contexts/LanguageContext'
import { Globe } from 'lucide-react'
import { useState, useEffect } from 'react'

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const toggleLanguage = () => {
    const newLang = language === LanguageType.ENGLISH ? LanguageType.TELUGU : LanguageType.ENGLISH
    setLanguage(newLang)
    // Force page refresh to update server components
    window.location.reload()
  }

  if (!mounted) {
    return (
      <div
        className="flex items-center gap-1.5 px-2.5 lg:px-3 xl:px-3.5 py-2 rounded-lg border border-warm-300 bg-surface-warm text-ink-secondary min-h-[44px] shadow-sm"
        aria-hidden="true"
      >
        <Globe className="w-4 h-4 text-ink-secondary flex-shrink-0" />
        <span className="text-xs xl:text-sm font-medium">...</span>
      </div>
    )
  }

  const isEnglish = language === LanguageType.ENGLISH
  const visibleLabel = isEnglish ? 'తెలుగు' : 'English'

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="group flex items-center gap-1.5 px-2.5 lg:px-3 xl:px-3.5 py-2 rounded-lg border border-warm-300 bg-surface-warm text-ink-primary hover:border-brand-red hover:text-brand-red hover:bg-white transition-colors duration-200 touch-manipulation min-h-[44px] shadow-sm"
      aria-label={isEnglish ? 'తెలుగు — Toggle language' : 'English — Toggle language'}
      title={isEnglish ? 'Switch to Telugu' : 'Switch to English'}
    >
      <Globe className="w-4 h-4 text-brand-red flex-shrink-0 transition-transform duration-200 group-hover:rotate-12" aria-hidden="true" />
      <span className={`text-xs xl:text-sm font-semibold whitespace-nowrap ${isEnglish ? 'telugu' : ''}`}>
        {visibleLabel}
      </span>
    </button>
  )
}
