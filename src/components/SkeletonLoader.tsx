'use client'

interface SkeletonLoaderProps {
  className?: string
  variant?: 'card' | 'text' | 'image' | 'grid'
  count?: number
}

export function SkeletonLoader({ className = '', variant = 'card', count = 1 }: SkeletonLoaderProps) {
  const baseClasses = 'animate-pulse bg-warm-200 rounded-lg'
  
  if (variant === 'grid') {
    return (
      <>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className={`${baseClasses} ${className}`} style={{ aspectRatio: '3/4' }} />
        ))}
      </>
    )
  }
  
  if (variant === 'card') {
    return (
      <div className={`${baseClasses} ${className}`} style={{ aspectRatio: '3/4' }}>
        <div className="h-full w-full bg-gradient-to-br from-warm-200 via-warm-100 to-warm-200 bg-[length:200%_200%] animate-shimmer" />
      </div>
    )
  }
  
  if (variant === 'image') {
    return (
      <div className={`${baseClasses} ${className}`} style={{ aspectRatio: '3/4' }}>
        <div className="h-full w-full bg-gradient-to-br from-warm-200 via-warm-100 to-warm-200 bg-[length:200%_200%] animate-shimmer" />
      </div>
    )
  }
  
  if (variant === 'text') {
    return (
      <>
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className={`${baseClasses} h-4 mb-2 ${className}`}
            style={{ width: i === count - 1 ? '60%' : '100%' }}
          />
        ))}
      </>
    )
  }
  
  return <div className={`${baseClasses} ${className}`} />
}

