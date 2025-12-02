'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { useState, useEffect, useMemo, useRef } from 'react'

interface LogoProps {
  showText?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  href?: string
}

// Pre-computed container classNames for each size - defined outside component to prevent recreation
// All entries MUST include flex-shrink-0 to prevent hydration mismatches
// Using explicit string concatenation to ensure flex-shrink-0 cannot be stripped by browsers
const baseClasses = {
  sm: 'relative w-16 h-16 sm:w-20 sm:h-20 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 group-hover:drop-shadow-2xl',
  md: 'relative w-20 h-20 sm:w-28 sm:h-28 lg:w-32 lg:h-32 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 group-hover:drop-shadow-2xl',
  lg: 'relative w-32 h-32 sm:w-40 sm:h-40 lg:w-48 lg:h-48 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 group-hover:drop-shadow-2xl',
} as const

const containerClassNames: Record<'sm' | 'md' | 'lg', string> = {
  sm: baseClasses.sm + ' flex-shrink-0',
  md: baseClasses.md + ' flex-shrink-0',
  lg: baseClasses.lg + ' flex-shrink-0',
} as const

// Type guard function to ensure size is always valid - defined outside component for consistency
function isValidSize(size: unknown): size is 'sm' | 'md' | 'lg' {
  return size === 'sm' || size === 'md' || size === 'lg'
}

// Helper function to normalize size - deterministic and independent of component state
function normalizeSize(size: unknown): 'sm' | 'md' | 'lg' {
  return isValidSize(size) ? size : 'md'
}

export function Logo({ showText = false, size = 'md', href = '/', className = '' }: LogoProps) {
  // CRITICAL: Compute all className-related values BEFORE any hooks
  // This ensures server and client render identical classNames during hydration
  // Step 1 & 2: Deterministic size normalization and className lookup
  const normalizedSize = normalizeSize(size)
  
  // Step 2: Direct property access with explicit type safety and fallback
  // Use 'md' as fallback if lookup fails (should never happen, but defensive)
  // CRITICAL: Use the pre-computed className directly - no string manipulation
  // This ensures the exact same string is used on server and client, preventing
  // browser-specific class stripping issues in Opera/Edge
  const logoContainerClassName = containerClassNames[normalizedSize] ?? containerClassNames.md

  // Now we can safely use hooks for client-side state
  const { language, mounted: contextMounted } = useLanguage()
  const [isMounted, setIsMounted] = useState(false)
  const logoRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Safeguard: Ensure flex-shrink-0 is always present (fixes Opera/Edge hydration issue in development)
  // This runs after the component mounts to fix any browser-specific class stripping
  useEffect(() => {
    if (logoRef.current) {
      const element = logoRef.current
      // Use requestAnimationFrame to ensure DOM is fully ready (helps with Opera/Edge)
      requestAnimationFrame(() => {
        if (element && !element.classList.contains('flex-shrink-0')) {
          element.classList.add('flex-shrink-0')
        }
      })
    }
  }, []) // Only run once on mount

  // Ensure className is identical on server and initial client render
  // Always use static className during initial render to prevent hydration mismatch
  // Only use actual language for text content after mount
  const isFullyMounted = contextMounted && isMounted
  const displayLanguage = isFullyMounted ? language : LanguageType.ENGLISH
  const isTelugu = displayLanguage === LanguageType.TELUGU

  // Completely static className that never changes during initial render
  // This ensures server and client render match exactly - no state dependencies
  // Always use text-red-600 (no gradient) to prevent hydration mismatch
  const textSizeMap: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'text-xl sm:text-2xl',
    md: 'text-2xl sm:text-3xl lg:text-4xl',
    lg: 'text-4xl sm:text-5xl lg:text-6xl xl:text-7xl',
  }
  const sizeClass = textSizeMap[normalizedSize]
  // Static base classes - computed once, never changes
  // This ensures identical className on server and initial client render
  const textClassName = `font-bold text-red-600 transition-all duration-300 group-hover:scale-105 ${sizeClass}`

  const displayText = useMemo(() => {
    return isTelugu ? 'సమాచార యోగి' : 'Samachara Yogi'
  }, [isTelugu])

  return (
    <Link 
      href={href} 
      className={`flex items-center gap-1.5 sm:gap-2 md:gap-3 flex-shrink-0 group ${className}`}
    >
      <div 
        ref={logoRef}
        className={logoContainerClassName}
        suppressHydrationWarning
      >
        <Image
          src="/Samachara Yogi Logo copy.png"
          alt="Samachara Yogi Logo"
          fill
          className="object-contain transition-all duration-500 group-hover:brightness-110"
          priority={normalizedSize === 'lg' || normalizedSize === 'md'}
          sizes={normalizedSize === 'lg' 
            ? "(max-width: 640px) 128px, (max-width: 768px) 160px, (max-width: 1024px) 192px, 256px"
            : normalizedSize === 'md'
            ? "(max-width: 640px) 80px, (max-width: 768px) 112px, (max-width: 1024px) 128px, 160px"
            : "(max-width: 640px) 64px, (max-width: 768px) 80px, 96px"
          }
        />
      </div>
      {showText && (
        <div 
          className={`${textClassName} flex-shrink-0 min-w-0`}
          style={isFullyMounted && isTelugu ? { fontFamily: "'Noto Sans Telugu', sans-serif" } : undefined}
          suppressHydrationWarning
        >
          <span className="block truncate">{displayText}</span>
        </div>
      )}
    </Link>
  )
}

