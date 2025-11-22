'use client'

import { ReactNode, useEffect, useRef, useState } from 'react'

interface AnimatedSectionProps {
  children: ReactNode
  delay?: number
  className?: string
  animation?: 'fade-in' | 'slide-up' | 'slide-left' | 'slide-right' | 'scale-in'
}

export function AnimatedSection({ 
  children, 
  delay = 0, 
  className = '',
  animation = 'slide-up'
}: AnimatedSectionProps) {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => {
            setIsVisible(true)
          }, delay)
          if (ref.current) {
            observer.unobserve(ref.current)
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    )

    const currentRef = ref.current
    if (currentRef) {
      observer.observe(currentRef)
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef)
      }
    }
  }, [delay])

  const animationClasses = {
    'fade-in': 'opacity-0 transition-opacity duration-700',
    'slide-up': 'opacity-0 translate-y-8 transition-all duration-700',
    'slide-left': 'opacity-0 -translate-x-8 transition-all duration-700',
    'slide-right': 'opacity-0 translate-x-8 transition-all duration-700',
    'scale-in': 'opacity-0 scale-95 transition-all duration-700',
  }

  const visibleClasses = {
    'fade-in': 'opacity-100',
    'slide-up': 'opacity-100 translate-y-0',
    'slide-left': 'opacity-100 translate-x-0',
    'slide-right': 'opacity-100 translate-x-0',
    'scale-in': 'opacity-100 scale-100',
  }

  return (
    <div
      ref={ref}
      className={`${animationClasses[animation]} ${isVisible ? visibleClasses[animation] : ''} ${className}`}
    >
      {children}
    </div>
  )
}

