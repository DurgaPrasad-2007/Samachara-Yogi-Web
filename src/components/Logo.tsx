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

export function Logo({ showText = true, size = 'md', href = '/', className = '' }: LogoProps) {
  const { language, mounted: contextMounted } = useLanguage()
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const sizeClasses = {
    sm: 'w-16 h-16 sm:w-20 sm:h-20',
    md: 'w-20 h-20 sm:w-28 sm:h-28 lg:w-32 lg:h-32',
    lg: 'w-32 h-32 sm:w-40 sm:h-40 lg:w-48 lg:h-48',
  }

  // Use consistent language during SSR and initial render to prevent hydration mismatch
  // After mount, the language will update from cookies if needed
  // Use local mounted state to ensure className is identical on server and initial client render
  const displayLanguage = (contextMounted && isMounted) ? language : LanguageType.ENGLISH
  const isTelugu = displayLanguage === LanguageType.TELUGU

  // Memoize className to ensure it's stable and deterministic
  // Always use text-red-600 (no gradient) to match server render
  // This ensures server and client render identical className strings
  const textClassName = useMemo(() => {
    const textSizeMap: Record<'sm' | 'md' | 'lg', string> = {
      sm: 'text-xl sm:text-2xl',
      md: 'text-2xl sm:text-3xl lg:text-4xl',
      lg: 'text-4xl sm:text-5xl lg:text-6xl xl:text-7xl',
    }
    const sizeClass = textSizeMap[size]
    const baseClasses = `font-bold text-red-600 transition-all duration-300 group-hover:scale-105 ${sizeClass}`
    const languageClass = isTelugu ? 'telugu' : ''
    return `${baseClasses} ${languageClass}`.trim()
  }, [size, isTelugu])

  const displayText = useMemo(() => {
    return isTelugu ? 'సమాచార యోగి' : 'Samachara Yogi'
  }, [isTelugu])

  return (
    <Link 
      href={href} 
      className={`flex items-center gap-2 sm:gap-3 flex-shrink-0 group ${className}`}
    >
      <div className={`relative ${sizeClasses[size]} transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 group-hover:drop-shadow-2xl`}>
        <Image
          src="/Samachara Yogi Logo copy.png"
          alt="Samachara Yogi Logo"
          fill
          className="object-contain transition-all duration-500 group-hover:brightness-110"
          priority
          sizes="(max-width: 768px) 128px, (max-width: 1024px) 160px, 192px"
        />
      </div>
      {showText && (
        <div 
          className={textClassName}
          suppressHydrationWarning
        >
          {displayText}
        </div>
      )}
    </Link>
  )
}

