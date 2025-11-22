'use client'

import { useState } from 'react'
import Image, { ImageProps } from 'next/image'

interface SafeImageProps extends Omit<ImageProps, 'src' | 'alt' | 'onError' | 'placeholder'> {
  src: string
  alt: string
  fallback?: string
  useNextImage?: boolean
}

export function SafeImage({
  src,
  alt,
  className,
  loading = 'lazy',
  fallback = '/placeholder-image.png',
  useNextImage = true,
  width,
  height,
  ...props
}: SafeImageProps) {
  const [imgSrc, setImgSrc] = useState(src)
  const [hasError, setHasError] = useState(false)

  const handleError = () => {
    if (!hasError && imgSrc !== fallback) {
      setHasError(true)
      setImgSrc(fallback)
    }
  }

  // Use Next.js Image component for better performance when dimensions are provided
  if (useNextImage && width && height) {
    return (
      <Image
        src={imgSrc}
        alt={alt}
        className={className}
        loading={loading}
        onError={handleError}
        width={width}
        height={height}
        placeholder="blur"
        blurDataURL={`data:image/svg+xml;base64,${Buffer.from(
          `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f3f4f6"/></svg>`
        ).toString('base64')}`}
        {...props}
      />
    )
  }

  // Fallback to regular img tag
  return (
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      loading={loading}
      onError={handleError}
      decoding="async"
      {...props}
    />
  )
}

