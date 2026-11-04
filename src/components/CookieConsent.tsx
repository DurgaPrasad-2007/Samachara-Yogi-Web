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
    // Check if user has already consented
    const consentGiven = localStorage.getItem('cookie-consent-given')
    if (!consentGiven) {
      setShowBanner(true)
    }
  }, [])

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

    // Send to API
    try {
      await fetch('/api/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consents: consentData,
        }),
      })
    } catch (error) {
      // Error handled silently
    }
  }

  if (pathname?.startsWith('/admin')) return null
  if (!showBanner && !showSettings) return null

  return (
    <>
      {showBanner && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-start gap-4">
              <Cookie className="w-6 h-6 text-yellow-600 mt-1 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="font-semibold mb-2">Cookie Consent</h3>
                <p className="text-sm text-gray-600 mb-4">
                  We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic.
                  By clicking &quot;Accept All&quot;, you consent to our use of cookies.{' '}
                  <a href="/privacy" className="text-red-600 hover:underline">
                    Learn more
                  </a>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleAcceptAll}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                  >
                    Accept All
                  </button>
                  <button
                    onClick={handleRejectNonEssential}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors text-sm"
                  >
                    Reject Non-Essential
                  </button>
                  <button
                    onClick={() => {
                      setShowSettings(true)
                      setShowBanner(false)
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors text-sm flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4" />
                    Customize
                  </button>
                </div>
              </div>
              <button
                onClick={() => setShowBanner(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Cookie Settings</h2>
                <button
                  onClick={() => setShowSettings(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {Object.entries(consents).map(([category, enabled]) => (
                <div key={category} className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{category}</h3>
                      {category === 'NECESSARY' && (
                        <span className="text-xs text-gray-500">(Required)</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">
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
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                  </label>
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowSettings(false)
                  setShowBanner(true)
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSettings}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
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

