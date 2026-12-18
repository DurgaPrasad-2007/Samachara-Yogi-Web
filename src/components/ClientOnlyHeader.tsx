'use client'

import { useState, useEffect } from 'react'
import { Header } from './Header'

/**
 * Client-only wrapper for Header to prevent hydration mismatches
 * Renders placeholder during SSR and only shows Header after client mount
 */
export function ClientOnlyHeader() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <header
        className="sticky top-0 z-50 w-full glass-editorial border-b border-warm-200"
        style={{ boxShadow: 'var(--shadow-sm)' }}
        aria-hidden="true"
      >
        <div className="h-[2px] w-full bg-brand-red" />
        <div className="editorial-container">
          <div className="flex items-center justify-between h-16 sm:h-18 md:h-20" />
        </div>
      </header>
    )
  }

  return <Header />
}
