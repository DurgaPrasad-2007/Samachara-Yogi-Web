'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldCheck, ArrowRight, Loader2 } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'

interface HomeVerificationProps {
  translations: {
    eyebrow?: string
    title: string
    subtitle: string
    inputPlaceholder: string
    buttonText: string
    verifying: string
  }
}

export function HomeVerification({ translations }: HomeVerificationProps) {
  const router = useRouter()
  const { language } = useLanguage()
  const [licenseNumber, setLicenseNumber] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)

  const isTelugu = language === LanguageType.TELUGU
  const langClass = isTelugu ? 'telugu' : ''
  const eyebrowText =
    translations.eyebrow || (isTelugu ? 'ప్రెస్ గుర్తింపు కార్డు' : 'Press Credentials')

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault()
    if (isVerifying) return
    const trimmed = licenseNumber.trim()
    if (!trimmed) return

    setIsVerifying(true)
    router.push(`/verify/${encodeURIComponent(trimmed)}`)
  }

  return (
    <section
      aria-labelledby="home-verification-heading"
      className="card-warm p-6 sm:p-8 relative overflow-hidden h-full flex flex-col justify-between gap-6"
      style={{
        background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-warm) 100%)',
        border: '1px solid var(--warm-200)',
      }}
    >
      {/* Subtle warm editorial top hairline */}
      <div
        className="absolute top-0 left-0 right-0 h-1"
        style={{ background: 'var(--warm-800)' }}
        aria-hidden="true"
      />

      <div className="flex items-start gap-4">
        <div
          className="p-3 rounded-xl flex-shrink-0 bg-warm-900 text-white shadow-sm"
        >
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <span
            className={`inline-block text-[11px] font-semibold uppercase tracking-[0.08em] font-sans mb-1 ${langClass}`}
            style={{ color: 'var(--text-secondary)' }}
          >
            {eyebrowText}
          </span>
          <h2
            id="home-verification-heading"
            className={`text-xl sm:text-2xl font-bold mb-1.5 font-serif ${langClass}`}
            style={{ color: 'var(--heading)' }}
          >
            {translations.title}
          </h2>
          <p
            className={`text-sm sm:text-base font-sans readable-width ${langClass}`}
            style={{ color: 'var(--text-secondary)' }}
          >
            {translations.subtitle}
          </p>
        </div>
      </div>

      <form onSubmit={handleVerify} className="w-full" aria-busy={isVerifying}>
        <label htmlFor="license-verify-input" className="sr-only">
          {translations.inputPlaceholder}
        </label>
        <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
          <div className="relative flex-1 min-w-0">
            <div
              className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <input
              id="license-verify-input"
              type="text"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder={translations.inputPlaceholder}
              className={`w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-warm-300 bg-white font-sans text-sm sm:text-base transition-colors placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 focus-visible:border-brand-red ${langClass}`}
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <button
            type="submit"
            disabled={!licenseNumber.trim() || isVerifying}
            className={`min-h-[44px] px-5 py-2.5 rounded-xl inline-flex items-center justify-center gap-2 text-white font-sans font-semibold text-sm whitespace-nowrap transition-colors bg-brand-red hover:bg-brand-red-hover disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
          >
            {isVerifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>{translations.verifying}</span>
              </>
            ) : (
              <>
                <span>{translations.buttonText}</span>
                <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  )
}
