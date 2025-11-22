/**
 * Production-safe logging utility
 * Only logs in development, sanitizes sensitive data
 */

const isDevelopment = process.env.NODE_ENV === 'development'

interface LogContext {
  [key: string]: any
}

function sanitizeData(data: any): any {
  if (typeof data !== 'object' || data === null) {
    return data
  }

  const sensitiveKeys = [
    'password',
    'passwordHash',
    'token',
    'accessToken',
    'refreshToken',
    'secret',
    'apiKey',
    'authorization',
    'cookie',
  ]

  const sanitized = { ...data }
  
  for (const key in sanitized) {
    const lowerKey = key.toLowerCase()
    if (sensitiveKeys.some(sk => lowerKey.includes(sk))) {
      sanitized[key] = '[REDACTED]'
    } else if (typeof sanitized[key] === 'object') {
      sanitized[key] = sanitizeData(sanitized[key])
    }
  }

  return sanitized
}

export const logger = {
  error: (message: string, context?: LogContext) => {
    if (isDevelopment) {
      console.error(`[ERROR] ${message}`, context ? sanitizeData(context) : '')
    }
    // In production, send to logging service (e.g., Sentry, LogRocket)
  },

  warn: (message: string, context?: LogContext) => {
    if (isDevelopment) {
      console.warn(`[WARN] ${message}`, context ? sanitizeData(context) : '')
    }
  },

  info: (message: string, context?: LogContext) => {
    if (isDevelopment) {
      console.info(`[INFO] ${message}`, context ? sanitizeData(context) : '')
    }
  },

  debug: (message: string, context?: LogContext) => {
    if (isDevelopment && process.env.DEBUG === 'true') {
      console.debug(`[DEBUG] ${message}`, context ? sanitizeData(context) : '')
    }
  },
}

