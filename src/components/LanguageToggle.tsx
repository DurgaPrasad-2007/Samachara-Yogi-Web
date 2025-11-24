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
      <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg border border-gray-300 bg-white">
        <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-600" />
        <span className="text-xs sm:text-sm font-medium text-gray-600">...</span>
      </div>
    )
  }

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all duration-200 touch-manipulation min-h-[44px] shadow-sm"
      aria-label="Toggle language"
      title={language === LanguageType.ENGLISH ? 'Switch to Telugu' : 'Switch to English'}
    >
      <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-700 flex-shrink-0" />
      <span className="text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">
        {language === LanguageType.ENGLISH ? 'తెలుగు' : 'English'}
      </span>
    </button>
  )
}

