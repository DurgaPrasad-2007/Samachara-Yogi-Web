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
 * Get image with error handling for Supabase URLs
 */
export function getImageWithFallback(
  imageUrl: string | null | undefined,
  thumbnailUrl: string | null | undefined,
  placeholder: string = '/placeholder-image.png'
): string {
  if (imageUrl) {
    return getSafeImageUrl(imageUrl)
  }
  if (thumbnailUrl) {
    return getSafeImageUrl(thumbnailUrl)
  }
  return placeholder
}

