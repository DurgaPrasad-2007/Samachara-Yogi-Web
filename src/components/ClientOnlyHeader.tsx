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
    // Set mounted immediately when component mounts on client
    setMounted(true)
  }, [])

  // During SSR and initial render, show placeholder
  if (!mounted) {
    return (
      <header 
        className="sticky top-0 z-50 w-full bg-surface-warm/95 backdrop-blur-md" 
        style={{ borderBottom: '1px solid var(--warm-200)', boxShadow: 'var(--shadow-sm)' }}
        aria-hidden="true"
      >
        <div className="editorial-container">
          <div className="flex items-center justify-between h-16 sm:h-18 md:h-20 lg:h-22" />
        </div>
      </header>
    )
  }

  // After mount, render the actual Header
  return <Header />
}

