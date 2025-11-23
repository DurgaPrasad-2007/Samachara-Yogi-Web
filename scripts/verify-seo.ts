/**
 * SEO Verification Script
 * Checks if SEO features are working correctly
 */

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || process.argv[2] || 'http://localhost:3000'

interface TestResult {
  name: string
  passed: boolean
  message: string
  url?: string
}

const results: TestResult[] = []

async function test(name: string, url: string, checkFn: (response: Response, text: string) => boolean): Promise<void> {
  try {
    console.log(`Testing: ${name}...`)
    const response = await fetch(url)
    const text = await response.text()
    const passed = response.ok && checkFn(response, text)
    
    results.push({
      name,
      passed,
      message: passed ? '✅ Passed' : `❌ Failed (Status: ${response.status})`,
      url,
    })
    
    if (passed) {
      console.log(`  ✅ ${name} - OK`)
    } else {
      console.log(`  ❌ ${name} - FAILED (Status: ${response.status})`)
    }
  } catch (error: any) {
    results.push({
      name,
      passed: false,
      message: `❌ Error: ${error.message}`,
      url,
    })
    console.log(`  ❌ ${name} - ERROR: ${error.message}`)
  }
}

async function main() {
  console.log('🔍 SEO Verification Script\n')
  console.log(`Base URL: ${BASE_URL}\n`)
  console.log('='.repeat(60))

  // Test 1: Sitemap
  await test(
    'XML Sitemap',
    `${BASE_URL}/sitemap.xml`,
    (response, text) => {
      return response.headers.get('content-type')?.includes('xml') || false
        && text.includes('<urlset')
        && text.includes('<url>')
    }
  )

  // Test 2: Google News Sitemap
  await test(
    'Google News Sitemap',
    `${BASE_URL}/sitemap-news.xml`,
    (response, text) => {
      return response.headers.get('content-type')?.includes('xml') || false
        && text.includes('xmlns:news=')
    }
  )

  // Test 3: Robots.txt
  await test(
    'Robots.txt',
    `${BASE_URL}/robots.txt`,
    (response, text) => {
      const lowerText = text.toLowerCase()
      return (text.includes('User-agent:') || text.includes('User-Agent:'))
        && text.includes('Sitemap:')
        && lowerText.includes('sitemap.xml')
    }
  )

  // Test 4: Homepage
  await test(
    'Homepage',
    `${BASE_URL}/`,
    (response, text) => {
      return response.ok
        && text.includes('<title>')
        && (text.includes('Organization') || text.includes('@type'))
    }
  )

  // Test 5: Check for structured data on homepage
  await test(
    'Homepage Structured Data',
    `${BASE_URL}/`,
    (response, text) => {
      return text.includes('application/ld+json')
        && (text.includes('"@type":"Organization"') || text.includes('"@type":"WebSite"'))
    }
  )

  // Test 6: Check metadata
  await test(
    'Homepage Metadata',
    `${BASE_URL}/`,
    (response, text) => {
      return text.includes('og:title') || text.includes('property="og:title"')
        && text.includes('twitter:card') || text.includes('name="twitter:card"')
    }
  )

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Test Results Summary:')
  console.log('='.repeat(60))
  
  const passed = results.filter(r => r.passed).length
  const total = results.length

  results.forEach(result => {
    console.log(`${result.message} - ${result.name}`)
    if (result.url) {
      console.log(`   URL: ${result.url}`)
    }
  })

  console.log(`\n${passed}/${total} tests passed`)

  if (passed === total) {
    console.log('\n🎉 All SEO features are working correctly!')
    console.log('\n📋 Next Steps:')
    console.log('1. Submit sitemaps to Google Search Console:')
    console.log(`   - ${BASE_URL}/sitemap.xml`)
    console.log(`   - ${BASE_URL}/sitemap-news.xml`)
    console.log('2. Request indexing for your homepage')
    console.log('3. Wait 1-2 weeks for Google to crawl and index')
  } else {
    console.log('\n⚠️  Some tests failed. Please review the output above.')
    console.log('\nCommon issues:')
    console.log('- Site not deployed yet')
    console.log('- Environment variable NEXT_PUBLIC_SITE_URL not set')
    console.log('- Database connection issues (for sitemap generation)')
  }

  process.exit(passed === total ? 0 : 1)
}

main().catch(console.error)

