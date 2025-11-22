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
      <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300">
        <Globe className="w-4 h-4" />
        <span className="text-sm font-medium">...</span>
      </div>
    )
  }

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-100 transition-colors"
      aria-label="Toggle language"
      title={language === LanguageType.ENGLISH ? 'Switch to Telugu' : 'Switch to English'}
    >
      <Globe className="w-4 h-4" />
      <span className="text-sm font-medium">
        {language === LanguageType.ENGLISH ? 'తెలుగు' : 'English'}
      </span>
    </button>
  )
}

