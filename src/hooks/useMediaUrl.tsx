'use client'

import { useMemo, useCallback, useState, useEffect } from 'react'
import { getMaskedMediaUrl, isSupabaseUrl } from '@/lib/media-url-client'

/**
 * Hook to get a masked media URL from a Supabase URL
 * 
 * @example
 * const imageUrl = useMaskedUrl(supabaseImageUrl)
 * <img src={imageUrl} alt="..." />
 */
export function useMaskedUrl(supabaseUrl: string | null | undefined): string | null {
  return useMemo(() => getMaskedMediaUrl(supabaseUrl), [supabaseUrl])
}

/**
 * Hook to get multiple masked media URLs
 * 
 * @example
 * const imageUrls = useMaskedUrls([url1, url2, url3])
 */
export function useMaskedUrls(urls: (string | null | undefined)[]): (string | null)[] {
  return useMemo(() => urls.map(url => getMaskedMediaUrl(url)), [urls])
}

/**
 * Hook to get a signed media URL with automatic refresh
 * 
 * @example
 * const { url, loading, error, refresh } = useSignedMediaUrl('pages/image.jpg')
 */
export function useSignedMediaUrl(
  filePath: string | null | undefined,
  options: {
    expiresIn?: number
    refreshBuffer?: number // Time before expiry to refresh (default: 5 minutes)
    autoRefresh?: boolean // Auto-refresh before expiry (default: true)
  } = {}
) {
  const { 
    expiresIn = 3600, 
    refreshBuffer = 300,
    autoRefresh = true 
  } = options

  const [url, setUrl] = useState<string | null>(null)
  const [expiresAt, setExpiresAt] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchSignedUrl = useCallback(async () => {
    if (!filePath) {
      setUrl(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/media/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: filePath, expiresIn }),
      })

      if (!response.ok) {
        throw new Error('Failed to get signed URL')
      }

      const data = await response.json()
      setUrl(data.url)
      setExpiresAt(data.expiresAt * 1000) // Convert to milliseconds
    } catch (err: any) {
      setError(err.message)
      // Fallback to masked URL without signature
      setUrl(getMaskedMediaUrl(filePath))
    } finally {
      setLoading(false)
    }
  }, [filePath, expiresIn])

  // Initial fetch
  useEffect(() => {
    fetchSignedUrl()
  }, [fetchSignedUrl])

  // Auto-refresh before expiry
  useEffect(() => {
    if (!autoRefresh || !expiresAt) return

    const timeUntilRefresh = expiresAt - Date.now() - (refreshBuffer * 1000)
    if (timeUntilRefresh <= 0) return

    const timer = setTimeout(() => {
      fetchSignedUrl()
    }, timeUntilRefresh)

    return () => clearTimeout(timer)
  }, [autoRefresh, expiresAt, refreshBuffer, fetchSignedUrl])

  return {
    url,
    loading,
    error,
    expiresAt,
    refresh: fetchSignedUrl,
  }
}

/**
 * Component wrapper that automatically masks image URLs
 *
 * @example
 * <MaskedImage src={supabaseUrl} alt="..." className="..." />
 */
export function MaskedImage({
  src,
  alt,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  const maskedSrc = useMaskedUrl(typeof src === 'string' ? src : typeof src === 'object' && src instanceof Blob ? URL.createObjectURL(src) : undefined)

  if (!maskedSrc) return null

  return <img src={maskedSrc} alt={alt} {...props} />
}
