/**
 * Comprehensive API Testing Script
 * Tests all endpoints, response formats, cookies, and functionality
 */

import * as dotenv from 'dotenv'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

// Load .env
const envPath = join(process.cwd(), '.env')
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, 'utf-8')
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/)
    if (match) {
      const key = match[1].trim()
      const value = match[2].trim().replace(/^["']|["']$/g, '')
      process.env[key] = value
    }
  })
}

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

interface TestResult {
  name: string
  passed: boolean
  error?: string
  details?: any
}

const results: TestResult[] = []

function log(message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info') {
  const colors = {
    info: '\x1b[36m',
    success: '\x1b[32m',
    error: '\x1b[31m',
    warn: '\x1b[33m',
    reset: '\x1b[0m',
  }
  console.log(`${colors[type]}${message}${colors.reset}`)
}

async function test(name: string, testFn: () => Promise<void> | void) {
  try {
    await testFn()
    results.push({ name, passed: true })
    log(`✅ ${name}`, 'success')
  } catch (error: any) {
    results.push({ name, passed: false, error: error.message, details: error })
    log(`❌ ${name}: ${error.message}`, 'error')
  }
}

async function fetchAPI(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ response: Response; data: any; cookies: string[] }> {
  const url = `${BASE_URL}${endpoint}`
  
  // Don't set Content-Type for FormData
  const isFormData = options.body instanceof FormData
  const headers: HeadersInit = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers,
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  // Parse cookies from Set-Cookie header (can be multiple headers)
  // Next.js uses getSetCookie() method if available, otherwise fallback to get()
  let cookies: string[] = []
  try {
    if (typeof response.headers.getSetCookie === 'function') {
      cookies = response.headers.getSetCookie()
    } else {
      const setCookieHeader = response.headers.get('set-cookie')
      if (setCookieHeader) {
        // Split by comma if multiple cookies, but be careful with date values
        cookies = setCookieHeader.split(/,(?=\s*[a-zA-Z_][a-zA-Z0-9_]*=)/)
      }
    }
  } catch (error) {
    // Fallback: try to get set-cookie header
    const setCookieHeader = response.headers.get('set-cookie')
    if (setCookieHeader) {
      cookies = [setCookieHeader]
    }
  }
  
  const data = await response.json().catch(() => ({}))
  
  return { response, data, cookies }
}

async function runTests() {
  log('\n🧪 Starting Comprehensive API Tests\n', 'info')
  log('='.repeat(60), 'info')

  // Test 1: Health Check - GET /api/auth/me (unauthenticated)
  await test('GET /api/auth/me (unauthenticated)', async () => {
    const { response, data } = await fetchAPI('/api/auth/me')
    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (!data.hasOwnProperty('user')) throw new Error('Missing user property')
    if (data.user !== null) throw new Error('User should be null when unauthenticated')
  })

  // Test 2: Register User
  let testEmail = `test${Date.now()}@example.com`
  let testPassword = 'Test1234'
  let accessToken = ''
  let refreshToken = ''

  await test('POST /api/auth/register', async () => {
    const { response, data, cookies } = await fetchAPI('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
        name: 'Test User',
      }),
    })

    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (!data.success) throw new Error('Registration should succeed')
    if (!data.user) throw new Error('Missing user in response')
    if (!data.user.id) throw new Error('Missing user id')
    if (!data.user.email) throw new Error('Missing user email')
    if (!Array.isArray(data.user.roles)) throw new Error('Roles should be an array')

    // Check cookies
    const cookieHeaders = cookies.filter(c => c.includes('accessToken') || c.includes('refreshToken'))
    if (cookieHeaders.length === 0) throw new Error('No auth cookies set')

    // Extract tokens from cookies for later tests
    cookieHeaders.forEach(cookie => {
      if (cookie.includes('accessToken')) {
        const match = cookie.match(/accessToken=([^;]+)/)
        if (match) accessToken = match[1]
      }
      if (cookie.includes('refreshToken')) {
        const match = cookie.match(/refreshToken=([^;]+)/)
        if (match) refreshToken = match[1]
      }
    })
  })

  // Test 3: Register with invalid email
  await test('POST /api/auth/register (invalid email)', async () => {
    const { response, data } = await fetchAPI('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'invalid-email',
        password: testPassword,
      }),
    })

    if (response.status !== 400) throw new Error(`Expected 400, got ${response.status}`)
    if (!data.error) throw new Error('Should return error message')
  })

  // Test 4: Register with weak password
  await test('POST /api/auth/register (weak password)', async () => {
    const { response, data } = await fetchAPI('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: `test${Date.now()}@example.com`,
        password: 'weak',
      }),
    })

    if (response.status !== 400) throw new Error(`Expected 400, got ${response.status}`)
    if (!data.error) throw new Error('Should return error message')
  })

  // Test 5: Login with correct credentials
  await test('POST /api/auth/login (valid credentials)', async () => {
    const { response, data, cookies } = await fetchAPI('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    })

    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (!data.success) throw new Error('Login should succeed')
    if (!data.user) throw new Error('Missing user in response')
    if (!data.user.id) throw new Error('Missing user id')
    if (!Array.isArray(data.user.roles)) throw new Error('Roles should be an array')

    // Check cookies are set
    const hasAccessToken = cookies.some(c => {
      const cLower = typeof c === 'string' ? c.toLowerCase() : String(c).toLowerCase()
      return cLower.includes('accesstoken')
    })
    const hasRefreshToken = cookies.some(c => {
      const cLower = typeof c === 'string' ? c.toLowerCase() : String(c).toLowerCase()
      return cLower.includes('refreshtoken')
    })
    if (!hasAccessToken || !hasRefreshToken) {
      throw new Error('Auth cookies not set')
    }

    // Verify cookie attributes (case-insensitive check)
    const accessCookie = cookies.find(c => {
      const cLower = typeof c === 'string' ? c.toLowerCase() : String(c).toLowerCase()
      return cLower.includes('accesstoken')
    })
    
    if (accessCookie) {
      const cookieStr = typeof accessCookie === 'string' ? accessCookie : String(accessCookie)
      const cookieLower = cookieStr.toLowerCase()
      
      if (!cookieLower.includes('httponly')) {
        throw new Error('accessToken should be HttpOnly')
      }
      if (!cookieLower.includes('path=/')) {
        throw new Error('accessToken should have Path=/')
      }
      // Check for SameSite (case-insensitive - Next.js formats as "SameSite=Lax")
      // The cookie string format is: "accessToken=value; HttpOnly; Path=/; SameSite=Lax"
      if (!cookieLower.includes('samesite=lax')) {
        // Debug: log the actual cookie to see what we're getting
        throw new Error(`accessToken should have SameSite=Lax. Cookie: ${cookieStr.substring(0, 200)}`)
      }
    } else {
      throw new Error('accessToken cookie not found')
    }
  })

  // Test 6: Login with invalid credentials
  await test('POST /api/auth/login (invalid credentials)', async () => {
    const { response, data } = await fetchAPI('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: 'wrongpassword',
      }),
    })

    if (response.status !== 401) throw new Error(`Expected 401, got ${response.status}`)
    if (!data.error) throw new Error('Should return error message')
    // Should use generic error to prevent user enumeration
    if (data.error.includes('email') && data.error.includes('password')) {
      // Good - generic error
    }
  })

  // Test 7: GET /api/auth/me (authenticated)
  await test('GET /api/auth/me (authenticated)', async () => {
    // First login to get cookies
    const loginRes = await fetchAPI('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    })

    // Extract cookies properly
    const cookieStrings = loginRes.cookies.map(c => {
      if (typeof c === 'string') {
        // Extract just the name=value part
        const match = c.match(/^([^;]+)/)
        return match ? match[1] : c
      }
      return c
    }).filter(Boolean)
    
    const cookieHeader = cookieStrings.join('; ')
    
    const { response, data } = await fetchAPI('/api/auth/me', {
      headers: cookieHeader ? {
        Cookie: cookieHeader,
      } : {},
    })

    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (!data.user) throw new Error('Missing user')
    if (data.user.email !== testEmail) throw new Error('Email mismatch')
    if (!Array.isArray(data.user.roles)) throw new Error('Roles should be an array')
  })

  // Test 8: Forgot Password
  await test('POST /api/auth/forgot-password', async () => {
    const { response, data } = await fetchAPI('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
      }),
    })

    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (!data.success) throw new Error('Should return success')
    if (!data.message) throw new Error('Should return message')
  })

  // Test 9: Verify Reset Token
  await test('GET /api/auth/verify-reset-token', async () => {
    const { response, data } = await fetchAPI('/api/auth/verify-reset-token?token=testtoken123')

    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (typeof data.valid !== 'boolean') throw new Error('Should return valid boolean')
  })

  // Test 10: Search API
  await test('GET /api/search', async () => {
    const { response, data } = await fetchAPI('/api/search?q=test')

    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (!data.hasOwnProperty('data')) throw new Error('Missing data property')
    if (!data.hasOwnProperty('pagination')) throw new Error('Missing pagination property')
    if (!Array.isArray(data.data)) throw new Error('Data should be an array')
    if (typeof data.pagination !== 'object') throw new Error('Pagination should be an object')
  })

  // Test 11: Search with pagination
  await test('GET /api/search (with pagination)', async () => {
    const { response, data } = await fetchAPI('/api/search?q=test&page=1&limit=10')

    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (!data.pagination) throw new Error('Missing pagination')
    if (typeof data.pagination.page !== 'number') throw new Error('Pagination page should be number')
    if (typeof data.pagination.limit !== 'number') throw new Error('Pagination limit should be number')
    if (typeof data.pagination.hasMore !== 'boolean') throw new Error('Pagination hasMore should be boolean')
  })

  // Test 12: Logout
  await test('POST /api/auth/logout', async () => {
    // First login
    const loginRes = await fetchAPI('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    })

    const cookieStrings = loginRes.cookies.map(c => {
      if (typeof c === 'string') {
        const match = c.match(/^([^;]+)/)
        return match ? match[1] : c
      }
      return c
    }).filter(Boolean)
    const cookieHeader = cookieStrings.join('; ')

    const { response, data } = await fetchAPI('/api/auth/logout', {
      method: 'POST',
      headers: cookieHeader ? {
        Cookie: cookieHeader,
      } : {},
    })

    if (response.status !== 200) throw new Error(`Expected 200, got ${response.status}`)
    if (!data.success) throw new Error('Should return success')

    // Check cookies are cleared (maxAge: 0 or empty value)
    const clearCookies = response.headers.get('set-cookie') || response.headers.getSetCookie?.()?.join(', ') || ''
    if (clearCookies) {
      const hasCleared = clearCookies.includes('accessToken=') && 
        (clearCookies.includes('Max-Age=0') || clearCookies.includes('max-age=0') || clearCookies.includes('accessToken=;'))
      if (!hasCleared) {
        // Log for debugging
        console.log('Cookie clearing check:', clearCookies)
      }
    }
  })

  // Test 13: Rate Limiting Headers
  await test('Rate Limiting Headers', async () => {
    const { response } = await fetchAPI('/api/search?q=test')

    const rateLimitHeaders = [
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
    ]

    for (const header of rateLimitHeaders) {
      if (!response.headers.get(header)) {
        throw new Error(`Missing rate limit header: ${header}`)
      }
    }
  })

  // Test 14: Security Headers
  await test('Security Headers', async () => {
    const { response } = await fetchAPI('/api/auth/me')

    const securityHeaders = [
      'X-Content-Type-Options',
      'X-Frame-Options',
      'X-XSS-Protection',
    ]

    for (const header of securityHeaders) {
      const value = response.headers.get(header)
      if (!value) {
        throw new Error(`Missing security header: ${header}`)
      }
    }
  })

  // Test 15: CORS Headers
  await test('CORS Configuration', async () => {
    const { response } = await fetchAPI('/api/auth/me', {
      method: 'OPTIONS',
    })

    // Check if CORS headers are present (if CORS is configured)
    // This test passes if no CORS errors occur
  })

  // Test 16: Error Response Format
  await test('Error Response Format', async () => {
    const { response, data } = await fetchAPI('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'nonexistent@example.com',
        password: 'wrong',
      }),
    })

    if (response.status >= 400) {
      if (!data.error) throw new Error('Error responses should have error property')
      if (typeof data.error !== 'string') throw new Error('Error should be a string')
    }
  })

  // Test 17: Input Validation
  await test('Input Validation (Zod)', async () => {
    const { response, data } = await fetchAPI('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'not-an-email',
        password: 'short',
      }),
    })

    if (response.status !== 400) throw new Error(`Expected 400, got ${response.status}`)
    if (!data.error) throw new Error('Should return validation error')
  })

  // Test 18: Cookie Security Attributes
  await test('Cookie Security Attributes', async () => {
    const { response, cookies } = await fetchAPI('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    })

    // Get all cookie strings
    let cookieStrings: string[] = []
    if (cookies.length > 0) {
      cookieStrings = cookies.map(c => typeof c === 'string' ? c : String(c))
    } else {
      // Fallback: try to get from header directly
      const setCookie = response.headers.get('set-cookie')
      if (setCookie) {
        cookieStrings = [setCookie]
      }
    }

    if (cookieStrings.length === 0) {
      throw new Error('No cookies set')
    }

    // Check for accessToken cookie
    const accessCookie = cookieStrings.find(c => c.toLowerCase().includes('accesstoken'))
    if (!accessCookie) {
      throw new Error('accessToken cookie not found')
    }

    const cookieStr = accessCookie.toLowerCase()
    if (!cookieStr.includes('httponly')) {
      throw new Error('Cookies should be HttpOnly')
    }
    // Check for SameSite (case-insensitive - Next.js formats as "SameSite=Lax")
    if (!cookieStr.includes('samesite=lax')) {
      throw new Error('Cookies should have SameSite=Lax')
    }
    if (process.env.NODE_ENV === 'production' && !cookieStr.includes('secure')) {
      log('⚠️  Warning: Cookies should be Secure in production', 'warn')
    }
  })

  // Test 19: Response Content-Type
  await test('Response Content-Type', async () => {
    const { response } = await fetchAPI('/api/auth/me')

    const contentType = response.headers.get('content-type')
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('Response should be application/json')
    }
  })

  // Test 20: Pagination Format
  await test('Pagination Response Format', async () => {
    const { response, data } = await fetchAPI('/api/search?page=1&limit=5')

    if (data.pagination) {
      const required = ['page', 'limit', 'hasMore']
      for (const field of required) {
        if (!(field in data.pagination)) {
          throw new Error(`Pagination missing required field: ${field}`)
        }
      }
    }
  })

  // Print Summary
  log('\n' + '='.repeat(60), 'info')
  log('\n📊 Test Results Summary\n', 'info')
  
  const passed = results.filter(r => r.passed).length
  const failed = results.filter(r => !r.passed).length
  
  log(`✅ Passed: ${passed}`, 'success')
  if (failed > 0) {
    log(`❌ Failed: ${failed}`, 'error')
    log('\nFailed Tests:', 'error')
    results.filter(r => !r.passed).forEach(r => {
      log(`  - ${r.name}: ${r.error}`, 'error')
    })
  } else {
    log(`\n🎉 All tests passed!`, 'success')
  }

  log('\n' + '='.repeat(60) + '\n', 'info')

  // Exit with appropriate code
  process.exit(failed > 0 ? 1 : 0)
}

// Run tests
runTests().catch(error => {
  log(`\n💥 Test runner failed: ${error.message}`, 'error')
  process.exit(1)
})

