/**
 * Client-side Media URL Utilities
 * 
 * For use in React components and client-side code
 * Does NOT include signing (that's server-side only)
 */

/**
 * Convert a Supabase storage URL to a masked URL through your domain
 * This is the client-side version (no signing - use API for signed URLs)
 * 
 * @example
 * // Input: https://xxx.supabase.co/storage/v1/object/public/bucket/pages/image.jpg
 * // Output: /api/media/pages/image.jpg
 */
function getConfiguredR2FilePath(url: string): string | null {
  const configuredUrl = process.env.NEXT_PUBLIC_R2_URL
  if (!configuredUrl) return null

  try {
    const source = new URL(url)
    const configured = new URL(configuredUrl)
    if (source.origin !== configured.origin || source.username || source.password) return null

    const basePath = configured.pathname.replace(/\/+$/, '')
    if (basePath && !source.pathname.startsWith(`${basePath}/`)) return null

    return source.pathname.slice(basePath.length).replace(/^\/+/, '') || null
  } catch {
    return null
  }
}

export function getMaskedMediaUrl(supabaseUrl: string | null | undefined): string | null {
  if (!supabaseUrl) return null

  try {
    const isSignedUrl = supabaseUrl.includes('token=') && supabaseUrl.includes('expires=')

    // If it's already a masked URL and is signed, return as-is
    if (supabaseUrl.startsWith('/api/media/') && isSignedUrl) {
      return supabaseUrl
    }

    // Extract the file path from various Supabase URL formats
    let filePath: string | null = null

    // Format 0: Already contains /api/media/ or starts with api/media/ (not signed)
    if (supabaseUrl.includes('/api/media/') && !isSignedUrl) {
      const idx = supabaseUrl.indexOf('/api/media/')
      filePath = supabaseUrl.slice(idx + '/api/media/'.length)
    } else if (supabaseUrl.startsWith('api/media/') && !isSignedUrl) {
      filePath = supabaseUrl.slice('api/media/'.length)
    }

    if (filePath) {
      filePath = filePath.split('?')[0]
    }

    // Format 1: /storage/v1/object/public/bucket-name/path/to/file
    if (!filePath) {
      const publicMatch = supabaseUrl.match(/\/storage\/v1\/object\/public\/[^\/]+\/(.+)/)
      if (publicMatch) {
        filePath = publicMatch[1]
      }
    }

    // Format 2: /storage/v1/object/sign/bucket-name/path/to/file (signed URLs)
    if (!filePath) {
      const signedMatch = supabaseUrl.match(/\/storage\/v1\/object\/sign\/[^\/]+\/([^?]+)/)
      if (signedMatch) {
        filePath = signedMatch[1]
      }
    }

    // Format 3: bucket-name.supabase.co/storage/v1/object/public/bucket/path
    if (!filePath) {
      const subdomainMatch = supabaseUrl.match(/supabase\.[^\/]+\/storage\/v1\/object\/public\/[^\/]+\/(.+)/)
      if (subdomainMatch) {
        filePath = subdomainMatch[1]
      }
    }

    // Format 4: Full URL with supabase domain
    if (!filePath) {
      const fullUrlMatch = supabaseUrl.match(/https?:\/\/[^\/]+\.supabase\.[^\/]+\/storage\/v1\/object\/public\/[^\/]+\/(.+)/)
      if (fullUrlMatch) {
        filePath = fullUrlMatch[1]
      }
    }

    // Format 4.5: R2 dev URL (e.g., https://xxx.r2.dev/pages/image.jpg)
    if (!filePath && supabaseUrl.includes('.r2.dev/')) {
      const parts = supabaseUrl.split('.r2.dev/')
      filePath = parts[1]
    }

    // Format 4.6: URL from the configured R2 custom domain.
    if (!filePath) {
      filePath = getConfiguredR2FilePath(supabaseUrl)
    }

    // Format 5: Just the path (e.g., pages/12345-image.jpg)
    if (!filePath && !supabaseUrl.includes('://') && !supabaseUrl.startsWith('/api/')) {
      filePath = supabaseUrl.startsWith('/') ? supabaseUrl.slice(1) : supabaseUrl
    }

    if (!filePath) {
      // Can't parse, return original URL
      return supabaseUrl
    }

    // Decode URI components and remove any query parameters
    filePath = decodeURIComponent(filePath.split('?')[0])

    // Default: return direct R2 public URL
    const r2PublicUrl = process.env.NEXT_PUBLIC_R2_URL || ''
    const cleanR2Url = r2PublicUrl.endsWith('/') ? r2PublicUrl.slice(0, -1) : r2PublicUrl
    return `${cleanR2Url}/${filePath}`
  } catch (error) {
    console.error('Error generating masked URL:', error)
    return supabaseUrl // Fallback to original
  }
}

/**
 * Check if a URL is a Supabase storage URL
 */
export function isSupabaseUrl(url: string | null | undefined): boolean {
  if (!url) return false
  return url.includes('supabase.co') || 
         url.includes('supabase.in') ||
         url.includes('/storage/v1/object/')
}

/**
 * Batch convert multiple URLs to masked URLs
 */
export function getMaskedMediaUrls(urls: (string | null | undefined)[]): (string | null)[] {
  return urls.map(url => getMaskedMediaUrl(url))
}

/**
 * Request a fresh signed URL from the server
 * Use this when you need time-limited secure access
 */
export async function requestSignedMediaUrl(
  filePath: string,
  expiresIn: number = 3600
): Promise<string> {
  const response = await fetch('/api/media/sign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: filePath, expiresIn }),
  })

  if (!response.ok) {
    throw new Error('Failed to get signed URL')
  }

  const data = await response.json()
  return data.url
}

/**
 * React hook-friendly function to get a masked URL with refresh capability
 */
export function createMediaUrlManager() {
  const urlCache = new Map<string, { url: string; expiresAt: number }>()

  return {
    /**
     * Get a masked URL (cached)
     */
    getUrl(supabaseUrl: string | null | undefined): string | null {
      return getMaskedMediaUrl(supabaseUrl)
    },

    /**
     * Get a signed URL with automatic refresh before expiration
     */
    async getSignedUrl(filePath: string, expiresIn: number = 3600): Promise<string> {
      const cached = urlCache.get(filePath)
      const now = Date.now()

      // If cached and not expired (with 5 min buffer), return cached
      if (cached && cached.expiresAt > now + 300000) {
        return cached.url
      }

      // Request new signed URL
      const url = await requestSignedMediaUrl(filePath, expiresIn)
      urlCache.set(filePath, {
        url,
        expiresAt: now + expiresIn * 1000,
      })

      return url
    },

    /**
     * Clear cached URLs
     */
    clearCache() {
      urlCache.clear()
    },
  }
}
