'use client'

import Link from 'next/link'
import { ArrowRight, Megaphone } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'

interface TextAdProps {
  className?: string
  initialLang?: LanguageType
}

export function TextAd({ className = '', initialLang }: TextAdProps) {
  const { language, mounted } = useLanguage()
  const activeLang = mounted ? language : (initialLang ?? language)

  const content = {
    TELUGU: {
      kicker: 'సంపాదకీయ ప్రకటన',
      message: 'మేము ప్రతిభావంతమైన రిపోర్టర్లను వెతుకుతున్నాము',
      link: 'ఇక్కడ క్లిక్ చేయండి',
    },
    ENGLISH: {
      kicker: 'Newsroom Dispatch',
      message: 'We are looking for talented reporters',
      link: 'Click here',
    },
  }

  const t = content[activeLang]
  const isTelugu = activeLang === LanguageType.TELUGU

  return (
    <aside
      aria-label={t.kicker}
      className={`rounded-xl px-4 py-3.5 sm:px-6 sm:py-4 transition-colors duration-200 ${className}`}
      style={{
        background: 'var(--surface-warm)',
        border: '1px solid var(--warm-200)',
        borderLeft: '4px solid var(--accent-red)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 border border-warm-200 bg-warm-50"
            style={{ color: 'var(--accent-red)' }}
            aria-hidden="true"
          >
            <Megaphone className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <span
              className={`block text-[11px] font-semibold uppercase tracking-[0.08em] font-sans ${isTelugu ? 'telugu' : ''}`}
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.kicker}
            </span>
            <p
              className={`text-sm sm:text-base font-medium font-sans ${isTelugu ? 'telugu' : ''}`}
              style={{ color: 'var(--text-primary)' }}
            >
              {t.message}
            </p>
          </div>
        </div>
        <Link
          href="/contact"
          className={`inline-flex items-center gap-1.5 text-sm font-semibold font-sans min-h-[44px] px-3 py-2 rounded-lg whitespace-nowrap transition-colors duration-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${isTelugu ? 'telugu' : ''}`}
          style={{ color: 'var(--accent-red)' }}
        >
          <span>{t.link}</span>
          <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </aside>
  )
}
