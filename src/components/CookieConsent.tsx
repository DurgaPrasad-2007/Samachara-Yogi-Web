'use client'

import { useState, useEffect } from 'react'
import { X, Cookie, Settings } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { ConsentCategory } from '@prisma/client'

export function CookieConsent() {
  const pathname = usePathname()
  const [showBanner, setShowBanner] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [consents, setConsents] = useState<Record<ConsentCategory, boolean>>({
    NECESSARY: true,
    ANALYTICS: false,
    FUNCTIONAL: false,
    MARKETING: false,
  })

  useEffect(() => {
    const consentGiven = localStorage.getItem('cookie-consent-given')
    if (!consentGiven) {
      setShowBanner(true)
    }
  }, [])

  useEffect(() => {
    if (!showSettings) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSettings(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [showSettings])

  const handleAcceptAll = async () => {
    const allConsents = {
      NECESSARY: true,
      ANALYTICS: true,
      FUNCTIONAL: true,
      MARKETING: true,
    }
    await saveConsents(allConsents)
    setShowBanner(false)
  }

  const handleRejectNonEssential = async () => {
    const essentialOnly = {
      NECESSARY: true,
      ANALYTICS: false,
      FUNCTIONAL: false,
      MARKETING: false,
    }
    await saveConsents(essentialOnly)
    setShowBanner(false)
  }

  const handleSaveSettings = async () => {
    await saveConsents(consents)
    setShowSettings(false)
    setShowBanner(false)
  }

  const saveConsents = async (consentData: Record<ConsentCategory, boolean>) => {
    localStorage.setItem('cookie-consent-given', 'true')
    localStorage.setItem('cookie-consents', JSON.stringify(consentData))

    try {
      await fetch('/api/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consents: consentData,
        }),
      })
    } catch {
      // Error handled silently
    }
  }

  if (pathname?.startsWith('/admin')) return null
  if (!showBanner && !showSettings) return null

  return (
    <>
      {showBanner && (
        <div
          className="fixed bottom-0 left-0 right-0 z-50 bg-surface-warm border-t border-warm-200 shadow-warm-lg"
          role="region"
          aria-label="Cookie consent"
        >
          <div className="editorial-container py-4">
            <div className="flex items-start gap-4">
              <Cookie className="w-6 h-6 text-brand-gold mt-1 flex-shrink-0" aria-hidden="true" />
              <div className="flex-1">
                <h2 className="text-base font-semibold text-ink-heading mb-1.5 font-sans">Cookie Consent</h2>
                <p className="text-sm text-ink-secondary mb-4 font-sans">
                  We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic.
                  By clicking &quot;Accept All&quot;, you consent to our use of cookies.{' '}
                  <a href="/privacy" className="text-brand-red font-medium underline hover:text-brand-red-hover">
                    Learn more
                  </a>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="px-4 py-2 min-h-[44px] bg-brand-red text-white rounded-lg hover:bg-brand-red-hover transition-colors text-sm font-medium focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                  >
                    Accept All
                  </button>
                  <button
                    type="button"
                    onClick={handleRejectNonEssential}
                    className="px-4 py-2 min-h-[44px] border border-warm-300 bg-white text-ink-primary rounded-lg hover:bg-warm-100 transition-colors text-sm font-medium focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                  >
                    Reject Non-Essential
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettings(true)
                      setShowBanner(false)
                    }}
                    className="px-4 py-2 min-h-[44px] border border-warm-300 bg-white text-ink-primary rounded-lg hover:bg-warm-100 transition-colors text-sm font-medium flex items-center gap-2 focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                  >
                    <Settings className="w-4 h-4" aria-hidden="true" />
                    Customize
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBanner(false)}
                aria-label="Close cookie banner"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-ink-secondary hover:text-ink-heading hover:bg-warm-100 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 bg-[rgba(42,39,36,0.55)] flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cookie settings"
            className="bg-white rounded-xl shadow-warm-xl border border-warm-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-warm-200">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-ink-heading">Cookie Settings</h2>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  aria-label="Close cookie settings"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-ink-secondary hover:text-ink-heading hover:bg-warm-100 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {Object.entries(consents).map(([category, enabled]) => (
                <div key={category} className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-ink-heading">{category}</h3>
                      {category === 'NECESSARY' && (
                        <span className="text-xs text-ink-secondary">(Required)</span>
                      )}
                    </div>
                    <p className="text-sm text-ink-secondary">
                      {category === 'NECESSARY' && 'Essential cookies required for the site to function.'}
                      {category === 'ANALYTICS' && 'Help us understand how visitors interact with our website.'}
                      {category === 'FUNCTIONAL' && 'Enable enhanced functionality and personalization.'}
                      {category === 'MARKETING' && 'Used to deliver personalized advertisements.'}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer ml-4">
                    <input
                      type="checkbox"
                      checked={enabled}
                      disabled={category === 'NECESSARY'}
                      onChange={(e) =>
                        setConsents({ ...consents, [category]: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-warm-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-warm-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-red"></div>
                  </label>
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-warm-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowSettings(false)
                  setShowBanner(true)
                }}
                className="px-4 py-2 min-h-[44px] border border-warm-300 bg-white text-ink-primary rounded-lg hover:bg-warm-100 transition-colors focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-4 py-2 min-h-[44px] bg-brand-red text-white rounded-lg hover:bg-brand-red-hover transition-colors focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
