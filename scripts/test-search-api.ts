/**
 * Test script for search API
 * Tests various search scenarios to ensure the API works correctly
 */

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000'

interface TestCase {
  name: string
  params: Record<string, string>
  expectedStatus: number
  description: string
}

const testCases: TestCase[] = [
  {
    name: 'Search with date range (newspapers)',
    params: {
      dateFrom: '2025-11-16',
      dateTo: '2025-11-27',
      type: 'newspaper',
      page: '1',
      limit: '50',
    },
    expectedStatus: 200,
    description: 'Should return newspapers within the date range',
  },
  {
    name: 'Search with date range (magazines)',
    params: {
      dateFrom: '2025-11-16',
      dateTo: '2025-11-27',
      type: 'magazine',
      page: '1',
      limit: '50',
    },
    expectedStatus: 200,
    description: 'Should return magazines within the date range',
  },
  {
    name: 'Search with date range (all types)',
    params: {
      dateFrom: '2025-11-16',
      dateTo: '2025-11-27',
      page: '1',
      limit: '50',
    },
    expectedStatus: 200,
    description: 'Should return both newspapers and magazines within the date range',
  },
  {
    name: 'Search with language filter',
    params: {
      language: 'TELUGU',
      page: '1',
      limit: '50',
    },
    expectedStatus: 200,
    description: 'Should return only Telugu content',
  },
  {
    name: 'Search with type filter only',
    params: {
      type: 'newspaper',
      page: '1',
      limit: '50',
    },
    expectedStatus: 200,
    description: 'Should return only newspapers',
  },
  {
    name: 'Search with all filters',
    params: {
      dateFrom: '2025-11-01',
      dateTo: '2025-11-30',
      language: 'TELUGU',
      type: 'magazine',
      page: '1',
      limit: '50',
    },
    expectedStatus: 200,
    description: 'Should return Telugu magazines in November 2025',
  },
  {
    name: 'Search with no filters',
    params: {
      page: '1',
      limit: '50',
    },
    expectedStatus: 200,
    description: 'Should return all published content',
  },
]

async function runTest(testCase: TestCase) {
  const params = new URLSearchParams(testCase.params)
  const url = `${BASE_URL}/api/search?${params.toString()}`
  
  console.log(`\n🧪 Testing: ${testCase.name}`)
  console.log(`   Description: ${testCase.description}`)
  console.log(`   URL: ${url}`)
  
  try {
    const startTime = Date.now()
    const response = await fetch(url)
    const duration = Date.now() - startTime
    
    const data = await response.json().catch(() => ({}))
    
    if (response.status === testCase.expectedStatus) {
      console.log(`   ✅ PASSED (${response.status}) - ${duration}ms`)
      if (data.data && Array.isArray(data.data)) {
        console.log(`   📊 Results: ${data.data.length} items`)
        if (data.pagination) {
          console.log(`   📄 Pagination: Page ${data.pagination.page}, Total: ${data.pagination.total || 'N/A'}`)
        }
      }
    } else {
      console.log(`   ❌ FAILED - Expected ${testCase.expectedStatus}, got ${response.status}`)
      if (data.error) {
        console.log(`   Error: ${data.error}`)
      }
    }
  } catch (error: any) {
    console.log(`   ❌ ERROR: ${error.message}`)
  }
}

async function runAllTests() {
  console.log('🚀 Starting Search API Tests')
  console.log(`📍 Base URL: ${BASE_URL}`)
  console.log('=' .repeat(60))
  
  for (const testCase of testCases) {
    await runTest(testCase)
    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  console.log('\n' + '='.repeat(60))
  console.log('✨ Tests completed!')
}

runAllTests().catch(console.error)

