/**
 * Media URL Utilities
 * 
 * Generates masked URLs that go through your domain instead of Supabase
 * Supports signed URLs with expiration for secure access
 */

import crypto from 'crypto'

// Get the signing secret (same as in the API route)
const getSigningSecret = () => {
  const secret = process.env.MEDIA_URL_SECRET || process.env.JWT_SECRET
  if (!secret) {
    throw new Error('MEDIA_URL_SECRET or JWT_SECRET must be set')
  }
  return secret
}

// Default expiration: 1 hour (in seconds)
const DEFAULT_EXPIRY_SECONDS = 3600

export interface MediaUrlOptions {
  /** Expiration time in seconds (default: 3600 = 1 hour) */
  expiresIn?: number
  /** Whether to generate a signed URL (default: based on MEDIA_REQUIRE_SIGNED env) */
  signed?: boolean
}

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

/**
 * Generate a signed token for a media path (server-side only)
 */
export function generateMediaToken(path: string, expiresAt: number): string {
  const secret = getSigningSecret()
  const data = `${path}:${expiresAt}`
  return crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('hex')
    .slice(0, 32)
}

/**
 * Convert a Supabase storage URL to a masked URL through your domain
 * 
 * @example
 * // Input: https://xxx.supabase.co/storage/v1/object/public/bucket/pages/image.jpg
 * // Output: /api/media/pages/image.jpg
 * 
 * // With signing:
 * // Output: /api/media/pages/image.jpg?token=xxx&expires=1234567890
 */
export function getMaskedMediaUrl(
  supabaseUrl: string | null | undefined,
  options: MediaUrlOptions = {}
): string | null {
  if (!supabaseUrl) return null

  try {
    // Extract the file path from various Supabase URL formats
    let filePath: string | null = null

    // Format 0: Already contains /api/media/ or starts with api/media/
    if (supabaseUrl.includes('/api/media/')) {
      const idx = supabaseUrl.indexOf('/api/media/')
      filePath = supabaseUrl.slice(idx + '/api/media/'.length)
    } else if (supabaseUrl.startsWith('api/media/')) {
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

    // Format 3.5: R2 dev URL (e.g., https://xxx.r2.dev/pages/image.jpg)
    if (!filePath && supabaseUrl.includes('.r2.dev/')) {
      const parts = supabaseUrl.split('.r2.dev/')
      filePath = parts[1]
    }

    // Format 3.6: URL from the configured R2 custom domain.
    if (!filePath) {
      filePath = getConfiguredR2FilePath(supabaseUrl)
    }

    // Format 4: Just the path (e.g., pages/12345-image.jpg)
    if (!filePath && !supabaseUrl.includes('://')) {
      filePath = supabaseUrl.startsWith('/') ? supabaseUrl.slice(1) : supabaseUrl
    }

    if (!filePath) {
      // Can't parse, return original URL
      console.warn('Could not parse Supabase URL:', supabaseUrl)
      return supabaseUrl
    }

    // Decode URI components
    filePath = decodeURIComponent(filePath)

    // Check if signing is required
    const requireSigned = options.signed ?? (process.env.MEDIA_REQUIRE_SIGNED === 'true')

    if (requireSigned) {
      const baseUrl = `/api/media/${filePath}`
      const expiresIn = options.expiresIn ?? DEFAULT_EXPIRY_SECONDS
      const expiresAt = Math.floor(Date.now() / 1000) + expiresIn
      const token = generateMediaToken(filePath, expiresAt)
      return `${baseUrl}?token=${token}&expires=${expiresAt}`
    }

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
 * Generate a fresh signed URL for an existing media path
 * Use this to refresh expired URLs
 * 
 * @example
 * const freshUrl = generateSignedMediaUrl('pages/12345-image.jpg', { expiresIn: 7200 })
 * // Returns: /api/media/pages/12345-image.jpg?token=xxx&expires=1234567890
 */
export function generateSignedMediaUrl(
  filePath: string,
  options: { expiresIn?: number } = {}
): string {
  const expiresIn = options.expiresIn ?? DEFAULT_EXPIRY_SECONDS
  const expiresAt = Math.floor(Date.now() / 1000) + expiresIn

  // Clean the path
  const cleanPath = filePath.startsWith('/') ? filePath.slice(1) : filePath
  
  const token = generateMediaToken(cleanPath, expiresAt)
  return `/api/media/${cleanPath}?token=${token}&expires=${expiresAt}`
}

/**
 * Get the full absolute URL for a media file
 * Useful for generating URLs that include the domain
 */
export function getAbsoluteMediaUrl(
  filePath: string,
  baseUrl: string,
  options: MediaUrlOptions = {}
): string {
  const relativePath = getMaskedMediaUrl(filePath, options)
  if (!relativePath) return ''
  
  // Remove trailing slash from baseUrl if present
  const cleanBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl
  return `${cleanBaseUrl}${relativePath}`
}

/**
 * Check if a URL is a Supabase storage URL
 */
export function isSupabaseUrl(url: string): boolean {
  return url.includes('supabase.co') || 
         url.includes('supabase.in') ||
         url.includes('/storage/v1/object/')
}

/**
 * Batch convert multiple URLs to masked URLs
 */
export function getMaskedMediaUrls(
  urls: (string | null | undefined)[],
  options: MediaUrlOptions = {}
): (string | null)[] {
  return urls.map(url => getMaskedMediaUrl(url, options))
}
