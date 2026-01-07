'use client'

import { useState, useMemo } from 'react'
import Image from 'next/image'
import { getMaskedMediaUrl, isSupabaseUrl } from '@/lib/media-url-client'

interface SafeImageProps {
  src: string
  alt: string
  className?: string
  loading?: 'lazy' | 'eager'
  fallback?: string
  // Optional: if you want to use next/image optimization
  useNextImage?: boolean
  width?: number
  height?: number
  sizes?: string
  priority?: boolean
  fill?: boolean
}

export function SafeImage({ 
  src, 
  alt, 
  className, 
  loading = 'lazy', 
  fallback = '/placeholder-image.png',
  useNextImage = true, // Default to true for better performance
  width,
  height,
  sizes,
  priority = false,
  fill = false
}: SafeImageProps) {
  // Mask Supabase URLs to hide storage provider
  const maskedSrc = useMemo(() => {
    if (isSupabaseUrl(src)) {
      return getMaskedMediaUrl(src) || src
    }
    return src
  }, [src])
  
  const [imgSrc, setImgSrc] = useState(maskedSrc)
  const [hasError, setHasError] = useState(false)

  const handleError = () => {
    if (!hasError && imgSrc !== fallback) {
      setHasError(true)
      setImgSrc(fallback)
    }
  }

  // Use next/image for optimized loading (default behavior)
  if (useNextImage) {
    // Check if it's an external URL - our proxied URLs start with /api/media/
    const isExternal = imgSrc.startsWith('http://') || imgSrc.startsWith('https://')
    const isProxied = imgSrc.startsWith('/api/media/')
    
    if (fill) {
      return (
        <Image
          src={imgSrc}
          alt={alt}
          fill
          className={className}
          onError={handleError}
          sizes={sizes || '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'}
          priority={priority}
          unoptimized={isExternal || isProxied} // Don't optimize external or proxied images
        />
      )
    }

    return (
      <Image
        src={imgSrc}
        alt={alt}
        width={width || 400}
        height={height || 600}
        className={className}
        onError={handleError}
        sizes={sizes || '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'}
        priority={priority}
        unoptimized={isExternal || isProxied} // Don't optimize external or proxied images
      />
    )
  }

  // Default: use standard img tag for backward compatibility (only when explicitly disabled)
  return (
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      loading={loading}
      onError={handleError}
      decoding="async"
      style={{ 
        maxWidth: '100%', 
        height: 'auto',
        contentVisibility: 'auto' // Performance optimization
      }}
    />
  )
}

