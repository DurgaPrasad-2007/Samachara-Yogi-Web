'use client'

import { useState } from 'react'
import { Calendar, BookOpen } from 'lucide-react'
import { getMaskedMediaUrl } from '@/lib/media-url-client'

interface CoverImageProps {
  src: string | null | undefined
  alt: string
  type?: 'newspaper' | 'magazine'
  className?: string
}

/**
 * CoverImage — client component that renders a cover thumbnail with an
 * automatic skeleton/placeholder fallback if the image fails to load.
 *
 * Used in server pages (page.tsx, epaper page, magazine page) to avoid
 * "Event handlers cannot be passed to Client Component props" errors.
 */
export function CoverImage({ src, alt, type = 'newspaper', className }: CoverImageProps) {
  const [failed, setFailed] = useState(false)

  const PlaceholderIcon = type === 'magazine' ? BookOpen : Calendar

  return (
    <div className={`relative w-full h-full ${className ?? ''}`} style={{ background: 'var(--warm-100)' }}>
      {src && !failed ? (
        <img
          src={getMaskedMediaUrl(src) || ''}
          alt={alt}
          className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
          <PlaceholderIcon className="w-10 h-10 opacity-25" />
          <span className="text-xs font-sans text-center px-3" style={{ color: 'var(--warm-400)' }}>
            Preview unavailable
          </span>
        </div>
      )}
    </div>
  )
}
