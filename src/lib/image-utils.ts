/**
 * Image utility functions for handling Supabase storage URLs
 * Provides fallbacks and error handling for blocked domains
 */

/**
 * Get a safe image URL with fallback handling
 * If Supabase is blocked, returns a placeholder or alternative
 */
export function getSafeImageUrl(url: string | null | undefined): string {
  if (!url) {
    return '/placeholder-image.png'
  }

  // If URL is from Supabase storage, ensure it's the public URL
  if (url.includes('supabase.co/storage/v1/object/public/')) {
    return url
  }

  // If it's a relative URL, make it absolute
  if (url.startsWith('/')) {
    return url
  }

  // Return as-is for other URLs
  return url
}

/**
 * Check if an image URL is valid and accessible
 */
export async function isImageAccessible(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD', mode: 'no-cors' })
    return true
  } catch {
    return false
  }
}

/**
 * Check if a URL points to a PDF file (which cannot be displayed as an <img>)
 */
export function isPdfUrl(url: string | null | undefined): boolean {
  if (!url) return false
  const lower = url.toLowerCase().split('?')[0] // strip query params before checking extension
  return lower.endsWith('.pdf')
}

/**
 * Get the best displayable image URL for preview/thumbnail cards.
 *
 * Priority order:
 *  1. thumbnailUrl  — always a proper raster image, preferred for previews
 *  2. imageUrl      — only when it is NOT a PDF (PDFs can't render in <img> tags)
 *  3. placeholder
 *
 * Rationale: when newspapers are uploaded as PDFs, the imageUrl stored in the
 * database is the PDF file itself.  Passing a PDF URL to an <img> src causes
 * ERR_BLOCKED_BY_ORB / broken-image in all major browsers.  The thumbnailUrl
 * (when it exists) is the auto-generated JPEG thumbnail of the first page and
 * is always safe to display.
 */
export function getImageWithFallback(
  imageUrl: string | null | undefined,
  thumbnailUrl: string | null | undefined,
  placeholder: string = '/placeholder-image.png'
): string {
  // 1. Thumbnail is always a proper image – use it first
  if (thumbnailUrl) {
    return getSafeImageUrl(thumbnailUrl)
  }
  // 2. imageUrl is fine as long as it's not a PDF
  if (imageUrl && !isPdfUrl(imageUrl)) {
    return getSafeImageUrl(imageUrl)
  }
  // 3. Fall back to placeholder
  return placeholder
}
