'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Language as LanguageType } from '@/types/language'

interface LanguageContextType {
  language: LanguageType
  setLanguage: (lang: LanguageType) => void
  mounted: boolean
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageType>(LanguageType.ENGLISH)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    // Get language from cookie
    const cookieLang = document.cookie
      .split('; ')
      .find(row => row.startsWith('lang='))
      ?.split('=')[1]
    
    if (cookieLang === 'TELUGU') {
      setLanguageState(LanguageType.TELUGU)
    } else {
      setLanguageState(LanguageType.ENGLISH)
    }
  }, [])

  const setLanguage = (lang: LanguageType) => {
    setLanguageState(lang)
    if (typeof document !== 'undefined') {
      document.cookie = `lang=${lang}; path=/; max-age=31536000`
    }
    // Trigger a re-render by updating state
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('languagechange'))
    }
  }

  // Always provide context, even during SSR
  // During SSR and initial render, always use ENGLISH to match server
  // After mount, use the actual language from cookies
  const safeLanguage = mounted ? language : LanguageType.ENGLISH
  
  return (
    <LanguageContext.Provider value={{ language: safeLanguage, setLanguage, mounted }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  // Provide default values if context is not available (e.g., during SSR or outside provider)
  if (context === undefined || context === null) {
    // Return default values instead of throwing error
    // This allows components to work even if context isn't available
    return {
      language: LanguageType.ENGLISH,
      setLanguage: () => {
        // No-op if context not available
        if (typeof window !== 'undefined') {
          // LanguageProvider not found - this is expected in some contexts
        }
      },
      mounted: false
    }
  }
  return context
}

