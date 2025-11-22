/**
 * Security utilities and best practices
 */

/**
 * Sanitize user input to prevent XSS
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .trim()
    .slice(0, 1000) // Limit length
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email) && email.length <= 255
}

/**
 * Check if password meets security requirements
 */
export function isPasswordStrong(password: string): boolean {
  // At least 8 characters, uppercase, lowercase, number, and optionally special character
  const minLength = 8
  const hasUpperCase = /[A-Z]/.test(password)
  const hasLowerCase = /[a-z]/.test(password)
  const hasNumber = /\d/.test(password)
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password)

  return (
    password.length >= minLength &&
    hasUpperCase &&
    hasLowerCase &&
    hasNumber
  )
}

/**
 * Generate secure random string for invite codes
 */
export function generateSecureCode(length: number = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // Exclude confusing chars
  let result = ''
  const randomValues = new Uint8Array(length)
  crypto.getRandomValues(randomValues)
  
  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length]
  }
  
  return result
}

/**
 * Validate invite code format
 */
export function isValidInviteCode(code: string): boolean {
  // Alphanumeric, uppercase, 6-20 characters
  return /^[A-Z0-9]{6,20}$/.test(code)
}

/**
 * Sanitize SQL input to prevent SQL injection
 */
export function sanitizeSQL(input: string): string {
  // Remove SQL injection patterns
  return input
    .replace(/['";\\]/g, '') // Remove quotes and semicolons
    .replace(/--/g, '') // Remove SQL comments
    .replace(/\/\*/g, '') // Remove block comments
    .replace(/\*\//g, '')
    .replace(/;/g, '') // Remove semicolons
    .trim()
}

/**
 * Validate file name to prevent path traversal and injection
 */
export function isValidFileName(fileName: string): boolean {
  // Prevent path traversal (../, ..\, etc.)
  if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
    return false
  }
  
  // Only allow alphanumeric, dots, hyphens, underscores
  return /^[a-zA-Z0-9._-]+$/.test(fileName) && fileName.length <= 255
}

/**
 * Sanitize file path to prevent directory traversal
 */
export function sanitizeFilePath(filePath: string): string {
  return filePath
    .replace(/\.\./g, '') // Remove path traversal
    .replace(/[\/\\]/g, '_') // Replace slashes with underscores
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Only allow safe characters
    .slice(0, 500) // Max length
}

/**
 * Validate MIME type to prevent malicious file uploads
 */
export function isValidMimeType(mimeType: string): boolean {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
  ]
  return allowedTypes.includes(mimeType)
}

/**
 * Validate file size (max 50MB)
 */
export function isValidFileSize(size: number): boolean {
  const maxSize = 50 * 1024 * 1024 // 50MB
  return size > 0 && size <= maxSize
}

