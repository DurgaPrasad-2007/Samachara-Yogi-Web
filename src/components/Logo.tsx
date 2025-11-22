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
    sm: 'w-8 h-8',
    md: 'w-10 h-10 sm:w-12 sm:h-12',
    lg: 'w-16 h-16 sm:w-20 sm:h-20',
  }

  const textSizeClasses = {
    sm: 'text-lg sm:text-xl',
    md: 'text-xl sm:text-2xl',
    lg: 'text-2xl sm:text-3xl lg:text-4xl',
  }

  return (
    <Link 
      href={href} 
      className={`flex items-center gap-2 sm:gap-3 flex-shrink-0 group ${className}`}
    >
      <div className={`relative ${sizeClasses[size]} transition-all duration-500 group-hover:scale-110 group-hover:rotate-6`}>
        <Image
          src="/Samachara Yogi Logo copy.png"
          alt="Samachara Yogi Logo"
          fill
          className="object-contain transition-all duration-500 group-hover:drop-shadow-lg"
          priority
          sizes="(max-width: 768px) 48px, 64px"
        />
      </div>
      {showText && (
        <div className={`font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent transition-all duration-300 group-hover:scale-105 ${textSizeClasses[size]} ${language === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {language === LanguageType.TELUGU ? 'సమాచార యోగి' : 'Samachara Yogi'}
        </div>
      )}
    </Link>
  )
}

