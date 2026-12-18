'use client'

import { useEffect, useState } from 'react'
import { Calendar, BookOpen } from 'lucide-react'
import { getMaskedMediaUrl } from '@/lib/media-url-client'

interface CoverImageProps {
  src: string | null | undefined
  alt: string
  type?: 'newspaper' | 'magazine'
  className?: string
  priority?: boolean
}

/**
 * CoverImage — client component that renders a cover thumbnail with an
 * automatic skeleton/placeholder fallback if the image fails to load.
 *
 * Used in server pages (page.tsx, epaper page, magazine page) to avoid
 * "Event handlers cannot be passed to Client Component props" errors.
 */
export function CoverImage({
  src,
  alt,
  type = 'newspaper',
  className,
  priority = false,
}: CoverImageProps) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  const PlaceholderIcon = type === 'magazine' ? BookOpen : Calendar
  const resolvedSrc = src ? getMaskedMediaUrl(src) : null

  return (
    <div
      className={`relative w-full h-full ${className ?? ''}`}
      style={{ background: 'var(--warm-100)' }}
    >
      {resolvedSrc && !failed ? (
        <img
          src={resolvedSrc}
          alt={alt}
          className={`w-full h-full ${className?.includes('object-') ? '' : 'object-contain'} transition-transform duration-500 group-hover:scale-[1.03] ${className ?? ''}`}
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4">
          <PlaceholderIcon
            className="w-10 h-10 opacity-60"
            style={{ color: 'var(--text-secondary)' }}
            aria-hidden="true"
          />
          <span
            className="text-xs font-medium font-sans text-center px-3"
            style={{ color: 'var(--text-secondary)' }}
          >
            Preview unavailable
          </span>
        </div>
      )}
    </div>
  )
}
