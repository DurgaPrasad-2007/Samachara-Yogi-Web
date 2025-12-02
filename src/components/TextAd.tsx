'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'

interface TextAdProps {
  className?: string
}

export function TextAd({ className = '' }: TextAdProps) {
  const { language } = useLanguage()

  const content = {
    TELUGU: {
      message: 'మేము ప్రతిభావంతమైన రిపోర్టర్లను వెతుకుతున్నాము',
      link: 'ఇక్కడ క్లిక్ చేయండి',
    },
    ENGLISH: {
      message: 'We are looking for talented reporters',
      link: 'Click here',
    },
  }

  const t = content[language]

  return (
    <div 
      className={`text-center p-4 rounded-xl transition-all duration-300 ${className}`}
      style={{
        background: 'var(--warm-50)',
        border: '1px solid var(--warm-200)',
      }}
    >
      <p 
        className={`text-sm sm:text-base font-sans mb-2 ${language === LanguageType.TELUGU ? 'telugu' : ''}`}
        style={{ color: 'var(--warm-700)' }}
      >
        {t.message}
      </p>
      <Link
        href="/contact"
        className="inline-block text-sm font-semibold transition-colors duration-300 hover:text-brand-red"
        style={{ color: 'var(--accent-red)' }}
      >
        {t.link} →
      </Link>
    </div>
  )
}


