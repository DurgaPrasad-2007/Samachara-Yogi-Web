'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { useState, useEffect, useMemo } from 'react'

interface LogoProps {
  showText?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  href?: string
}

export function Logo({ showText = false, size = 'md', href = '/', className = '' }: LogoProps) {
  const { language, mounted: contextMounted } = useLanguage()
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Size classes - defined as constants to ensure consistency
  const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'w-16 h-16 sm:w-20 sm:h-20',
    md: 'w-20 h-20 sm:w-28 sm:h-28 lg:w-32 lg:h-32',
    lg: 'w-32 h-32 sm:w-40 sm:h-40 lg:w-48 lg:h-48',
  }

  // Pre-computed container classNames for each size to ensure server/client consistency
  const containerClassNames: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'relative w-16 h-16 sm:w-20 sm:h-20 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 group-hover:drop-shadow-2xl flex-shrink-0',
    md: 'relative w-20 h-20 sm:w-28 sm:h-28 lg:w-32 lg:h-32 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 group-hover:drop-shadow-2xl flex-shrink-0',
    lg: 'relative w-32 h-32 sm:w-40 sm:h-40 lg:w-48 lg:h-48 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 group-hover:drop-shadow-2xl flex-shrink-0',
  }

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
  const sizeClass = textSizeMap[size]
  // Static base classes - computed once, never changes
  // This ensures identical className on server and initial client render
  const textClassName = `font-bold text-red-600 transition-all duration-300 group-hover:scale-105 ${sizeClass}`

  const displayText = useMemo(() => {
    return isTelugu ? 'సమాచార యోగి' : 'Samachara Yogi'
  }, [isTelugu])

  // Static className for logo container - use pre-computed constant to ensure server/client match
  // This eliminates any possibility of className computation differences
  const logoContainerClassName = containerClassNames[size] || containerClassNames.md

  return (
    <Link 
      href={href} 
      className={`flex items-center gap-1.5 sm:gap-2 md:gap-3 flex-shrink-0 group ${className}`}
    >
      <div 
        className={logoContainerClassName}
        suppressHydrationWarning
      >
        <Image
          src="/Samachara Yogi Logo copy.png"
          alt="Samachara Yogi Logo"
          fill
          className="object-contain transition-all duration-500 group-hover:brightness-110"
          priority={size === 'lg' || size === 'md'}
          sizes={size === 'lg' 
            ? "(max-width: 640px) 128px, (max-width: 768px) 160px, (max-width: 1024px) 192px, 256px"
            : size === 'md'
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

