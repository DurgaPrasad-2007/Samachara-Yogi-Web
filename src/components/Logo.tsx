'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'

interface LogoProps {
  showText?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  href?: string
}

export function Logo({ showText = true, size = 'md', href = '/', className = '' }: LogoProps) {
  const { language } = useLanguage()

  const sizeClasses = {
    sm: 'w-12 h-12 sm:w-16 sm:h-16',
    md: 'w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24',
    lg: 'w-24 h-24 sm:w-32 sm:h-32 lg:w-40 lg:h-40',
  }

  const textSizeClasses = {
    sm: 'text-lg sm:text-xl',
    md: 'text-xl sm:text-2xl lg:text-3xl',
    lg: 'text-2xl sm:text-3xl lg:text-5xl',
  }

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
          sizes="(max-width: 768px) 64px, (max-width: 1024px) 80px, 96px"
        />
      </div>
      {showText && (
        <div className={`font-bold bg-gradient-to-r from-red-600 via-blue-600 to-yellow-500 bg-clip-text text-transparent transition-all duration-300 group-hover:scale-105 ${textSizeClasses[size]} ${language === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {language === LanguageType.TELUGU ? 'సమాచార యోగి' : 'Samachara Yogi'}
        </div>
      )}
    </Link>
  )
}

