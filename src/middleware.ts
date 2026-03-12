import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Enhanced Middleware with Security Headers (2025 Best Practices)
 */
export function middleware(request: NextRequest) {
  // Handle language detection
  const pathname = request.nextUrl.pathname
  
  // Early return for Next.js internal paths to prevent interference with static assets
  if (pathname.startsWith('/_next/')) {
    return NextResponse.next()
  }
  
  const lang = request.cookies.get('lang')?.value || 'ENGLISH'
  
  // Create response
  const response = NextResponse.next()
  
  // Set language header for server components
  response.headers.set('x-lang', lang)
  
  // Security Headers (2025 Best Practices)
  response.headers.set('X-DNS-Prefetch-Control', 'on')
  response.headers.set('X-Frame-Options', 'SAMEORIGIN')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  
  // Content Security Policy (2025 Best Practices with Supabase support)
  // Note: Some browsers (like Opera) may block Supabase domains via built-in ad blockers
  // Users may need to whitelist the domain in their browser settings
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' blob: https://www.googletagmanager.com https://*.google-analytics.com https://unpkg.com", // Allow blob: for dynamic scripts and Google Analytics and unpkg
    "worker-src 'self' blob: https://unpkg.com", // Allow worker from unpkg for PDF.js
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", // Allow Google Fonts stylesheets
    "img-src 'self' data: https: blob: http://localhost:* http: 192.168.1.4:*", // Allow images from any HTTPS source, blob URLs, and localhost for dev
    "font-src 'self' data: https://fonts.gstatic.com", // Allow Google Fonts
    "connect-src 'self' https://*.supabase.co https://*.supabase.in https://www.google-analytics.com https://*.google-analytics.com https://*.googletagmanager.com https://fonts.googleapis.com https://fonts.gstatic.com http://localhost:* http: 192.168.1.4:*", // Allow Supabase API connections, Google Analytics, and Google Fonts
    "frame-src 'self' https://*.supabase.co https://*.supabase.in blob: data: http://localhost:* http: 192.168.1.4:*", // Allow Supabase iframes and blob PDFs
    "object-src 'self' https://*.supabase.co https://*.supabase.in blob: data:", // Allow object tags for PDFs from Supabase
    "base-uri 'self'", // Restrict base tag URLs
    "form-action 'self'", // Restrict form submissions
    "frame-ancestors 'self'", // Prevent clickjacking
  ]
  
  // Only upgrade to HTTPS in production
  if (process.env.NODE_ENV === 'production') {
    cspDirectives.push("upgrade-insecure-requests")
  }
  
  const csp = cspDirectives.join('; ')
  response.headers.set('Content-Security-Policy', csp)
  
  // HSTS (only in production)
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  }
  
  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths including API routes for security headers
     * Exclude only static files and Next.js internals
     * CRITICAL: Exclude ALL _next paths to prevent middleware from interfering with static assets
     * The early return in the middleware function is a backup, but the matcher should exclude these first
     */
    '/((?!_next|favicon.ico|.*\\.(?:ico|png|jpg|jpeg|svg|gif|webp|woff|woff2|ttf|eot)).*)',
  ],
}

