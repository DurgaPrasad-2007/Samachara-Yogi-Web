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
  
  // Create response; forward lang as a REQUEST header so server components (root layout) can read it
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-lang', lang)
  const response = NextResponse.next({ request: { headers: requestHeaders } })
  
  // Set language header for server components
  response.headers.set('x-lang', lang)
  
  // Security Headers (2025 Best Practices)
  response.headers.set('X-DNS-Prefetch-Control', 'on')
  response.headers.set('X-Frame-Options', 'SAMEORIGIN')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  
  // Content Security Policy (2025 Best Practices with R2 and Supabase DB support)
  // R2 storage and Auth use Supabase auth for database only, not storage
  const r2PublicUrl = process.env.NEXT_PUBLIC_R2_URL || ''
  const r2Domain = r2PublicUrl ? new URL(r2PublicUrl).hostname : '*.r2.cloudflarestorage.com'

  const isProd = process.env.NODE_ENV === 'production'
  const devOrigins = isProd ? '' : ' http://localhost:* http: 192.168.1.4:*'

  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' blob: https://www.googletagmanager.com https://*.google-analytics.com https://unpkg.com", // Allow blob: for dynamic scripts and Google Analytics and unpkg
    "worker-src 'self' blob: https://unpkg.com", // Allow worker from unpkg for PDF.js
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", // Allow Google Fonts stylesheets
    `img-src 'self' data: https: blob:${devOrigins} https://${r2Domain}`, // Allow R2 CDN and images from HTTPS sources
    "font-src 'self' data: https://fonts.gstatic.com", // Allow Google Fonts
    `connect-src 'self' https://*.supabase.co https://*.supabase.in https://www.google-analytics.com https://*.google-analytics.com https://*.googletagmanager.com https://fonts.googleapis.com https://fonts.gstatic.com${devOrigins}`, // Allow Supabase for auth/DB only
    `frame-src 'self' blob: data:${devOrigins}`, // Allow blob PDFs in frames
    "object-src 'self' blob: data:", // Allow blob PDF objects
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

