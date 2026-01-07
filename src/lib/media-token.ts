import crypto from 'crypto'

// Signed URL secret - should be set in environment
export const getSigningSecret = () => {
    const secret = process.env.MEDIA_URL_SECRET || process.env.JWT_SECRET
    if (!secret) {
        throw new Error('MEDIA_URL_SECRET or JWT_SECRET must be set')
    }
    return secret
}

// Default expiration: 1 hour (in seconds)
export const DEFAULT_EXPIRY_SECONDS = 3600
// Maximum expiration: 24 hours
export const MAX_EXPIRY_SECONDS = 86400

/**
 * Generate a signed token for a media path
 */
export function generateMediaToken(path: string, expiresAt: number): string {
    const secret = getSigningSecret()
    const data = `${path}:${expiresAt}`
    return crypto
        .createHmac('sha256', secret)
        .update(data)
        .digest('hex')
        .slice(0, 32) // Shorter token for URL friendliness
}

/**
 * Verify a signed token
 */
export function verifyMediaToken(path: string, token: string, expiresAt: number): boolean {
    const expectedToken = generateMediaToken(path, expiresAt)
    return crypto.timingSafeEqual(
        Buffer.from(token),
        Buffer.from(expectedToken)
    )
}
