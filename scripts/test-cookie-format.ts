/**
 * Test script to check actual cookie format from Next.js
 * Run this to see how Next.js formats cookies
 */

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

async function testCookieFormat() {
  console.log('Testing cookie format from login endpoint...\n')
  
  // First register a test user
  const testEmail = `test${Date.now()}@example.com`
  const testPassword = 'Test1234'
  
  try {
    // Register
    const registerRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
        name: 'Test User',
      }),
    })
    
    const registerCookies = registerRes.headers.getSetCookie?.() || []
    console.log('Register cookies:', registerCookies)
    console.log('Register Set-Cookie header:', registerRes.headers.get('set-cookie'))
    
    // Login
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    })
    
    const loginCookies = loginRes.headers.getSetCookie?.() || []
    console.log('\nLogin cookies:', loginCookies)
    console.log('Login Set-Cookie header:', loginRes.headers.get('set-cookie'))
    
    // Check each cookie
    loginCookies.forEach((cookie, index) => {
      console.log(`\nCookie ${index + 1}:`)
      console.log('  Raw:', cookie)
      console.log('  Lowercase:', cookie.toLowerCase())
      console.log('  Has HttpOnly:', cookie.toLowerCase().includes('httponly'))
      console.log('  Has SameSite:', cookie.toLowerCase().includes('samesite'))
      console.log('  Has SameSite=Lax:', cookie.toLowerCase().includes('samesite=lax'))
      console.log('  Has Path:', cookie.toLowerCase().includes('path='))
    })
    
  } catch (error) {
    console.error('Error:', error)
  }
}

testCookieFormat()

