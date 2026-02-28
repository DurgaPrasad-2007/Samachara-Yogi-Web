/**
 * Comprehensive Pre-Deployment Check Script
 * Run this before deploying to Vercel to catch issues early
 */

import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { execSync } from 'child_process'

// Load .env file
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

interface CheckResult {
  name: string
  passed: boolean
  message: string
  critical: boolean
}

const results: CheckResult[] = []

function check(name: string, test: () => boolean | Promise<boolean>, critical: boolean = true, message?: string) {
  const result: CheckResult = {
    name,
    passed: false,
    message: message || '',
    critical,
  }
  
  try {
    const testResult = test()
    if (testResult instanceof Promise) {
      testResult.then(passed => {
        result.passed = passed
        results.push(result)
      }).catch(err => {
        result.passed = false
        result.message = err.message
        results.push(result)
      })
    } else {
      result.passed = testResult
      results.push(result)
    }
  } catch (err: any) {
    result.passed = false
    result.message = err.message || 'Unknown error'
    results.push(result)
  }
}

async function runChecks() {
  console.log('🚀 Starting Pre-Deployment Checks...\n')

  // 1. Check Node.js version
  check('Node.js version >= 18', () => {
    const version = process.version
    const major = parseInt(version.slice(1).split('.')[0])
    return major >= 18
  }, true, `Current: ${process.version}, Required: >= 18`)

  // 2. Check required environment variables
  const requiredEnvVars = [
    'DATABASE_URL',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'NEXTAUTH_SECRET',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
  ]

  requiredEnvVars.forEach(varName => {
    check(`Environment variable: ${varName}`, () => {
      const value = process.env[varName]
      if (!value) return false
      if (value.includes('YOUR_') || value.includes('CHANGE_') || value.includes('PLACEHOLDER')) {
        throw new Error('Contains placeholder value')
      }
      return true
    }, true)
  })

  // 3. Check optional but recommended env vars
  const optionalEnvVars = [
    'STORAGE_PROVIDER',
    'BUCKET_NAME',
  ]

  optionalEnvVars.forEach(varName => {
    check(`Optional env var: ${varName}`, () => {
      return !!process.env[varName]
    }, false)
  })

  // 4. Check DATABASE_URL format
  check('DATABASE_URL format', () => {
    const dbUrl = process.env.DATABASE_URL
    if (!dbUrl) return false
    return dbUrl.startsWith('postgresql://') || dbUrl.startsWith('postgres://')
  }, true, 'Must start with postgresql:// or postgres://')

  // 5. Check JWT secrets are strong enough
  check('JWT_SECRET strength', () => {
    const secret = process.env.JWT_SECRET
    if (!secret) return false
    return secret.length >= 32
  }, true, 'JWT_SECRET should be at least 32 characters')

  check('JWT_REFRESH_SECRET strength', () => {
    const secret = process.env.JWT_REFRESH_SECRET
    if (!secret) return false
    return secret.length >= 32
  }, true, 'JWT_REFRESH_SECRET should be at least 32 characters')

  // 6. Check Supabase URL format
  check('NEXT_PUBLIC_SUPABASE_URL format', () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) return false
    return url.startsWith('https://') && url.includes('.supabase.co')
  }, true, 'Must be a valid Supabase URL (https://*.supabase.co)')

  // 7. Test database connection
  check('Database connection', async () => {
    try {
      const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
      const prisma = new PrismaClient({ adapter })
      await prisma.$connect()
      await prisma.$disconnect()
      return true
    } catch (err: any) {
      throw new Error(`Cannot connect to database: ${err.message}`)
    }
  }, true)

  // 8. Check Prisma schema is valid
  check('Prisma schema validation', () => {
    try {
      execSync('npx prisma validate', { stdio: 'pipe' })
      return true
    } catch (err: any) {
      throw new Error('Prisma schema validation failed')
    }
  }, true)

  // 9. Check if Prisma client is generated
  check('Prisma client generated', () => {
    const clientPath = join(process.cwd(), 'node_modules', '.prisma', 'client', 'index.js')
    return existsSync(clientPath)
  }, false, 'Run: npm run db:generate')

  // 10. Check TypeScript compilation
  check('TypeScript compilation', () => {
    try {
      execSync('npx tsc --noEmit', { stdio: 'pipe' })
      return true
    } catch (err: any) {
      throw new Error('TypeScript errors found')
    }
  }, true)

  // 11. Check Next.js build
  check('Next.js build', () => {
    try {
      execSync('npm run build', { stdio: 'pipe', env: { ...process.env, NODE_ENV: 'production' } })
      return true
    } catch (err: any) {
      throw new Error('Build failed - check errors above')
    }
  }, true)

  // 12. Check for common security issues
  check('No hardcoded secrets in code', () => {
    try {
      const result = execSync('grep -r "password.*=.*[\'\\"]" src/ --include="*.ts" --include="*.tsx" || true', { 
        encoding: 'utf-8',
        stdio: 'pipe'
      })
      if (result.trim().length > 0) {
        throw new Error('Potential hardcoded passwords found')
      }
      return true
    } catch (err: any) {
      if (err.message.includes('Potential hardcoded')) throw err
      return true
    }
  }, false)

  // 13. Check package.json scripts
  check('Required npm scripts', () => {
    const packageJson = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf-8'))
    const required = ['build', 'start', 'dev']
    const missing = required.filter(script => !packageJson.scripts?.[script])
    if (missing.length > 0) {
      throw new Error(`Missing scripts: ${missing.join(', ')}`)
    }
    return true
  }, true)

  // 14. Check next.config.mjs exists
  check('next.config.mjs exists', () => {
    return existsSync(join(process.cwd(), 'next.config.mjs'))
  }, true)

  // Wait for async checks
  await new Promise(resolve => setTimeout(resolve, 2000))

  // Print results
  console.log('\n📊 Check Results:\n')
  
  const critical = results.filter(r => r.critical)
  const nonCritical = results.filter(r => !r.critical)
  
  let allCriticalPassed = true
  let allPassed = true

  if (critical.length > 0) {
    console.log('🔴 Critical Checks:')
    critical.forEach(result => {
      const icon = result.passed ? '✅' : '❌'
      console.log(`  ${icon} ${result.name}`)
      if (!result.passed) {
        console.log(`     ${result.message || 'Failed'}`)
        allCriticalPassed = false
        allPassed = false
      }
    })
    console.log()
  }

  if (nonCritical.length > 0) {
    console.log('🟡 Optional Checks:')
    nonCritical.forEach(result => {
      const icon = result.passed ? '✅' : '⚠️'
      console.log(`  ${icon} ${result.name}`)
      if (!result.passed && result.message) {
        console.log(`     ${result.message}`)
      }
    })
    console.log()
  }

  // Summary
  const passed = results.filter(r => r.passed).length
  const total = results.length
  const criticalPassed = critical.filter(r => r.passed).length
  const criticalTotal = critical.length

  console.log('📈 Summary:')
  console.log(`   Total: ${passed}/${total} passed`)
  console.log(`   Critical: ${criticalPassed}/${criticalTotal} passed`)
  console.log()

  if (!allCriticalPassed) {
    console.log('❌ Deployment blocked: Critical checks failed!')
    console.log('   Fix the issues above before deploying.\n')
    process.exit(1)
  } else if (!allPassed) {
    console.log('⚠️  Some optional checks failed, but deployment can proceed.')
    console.log('   Review warnings above.\n')
  } else {
    console.log('✅ All checks passed! Ready to deploy.\n')
  }

  process.exit(allCriticalPassed ? 0 : 1)
}

runChecks().catch(err => {
  console.error('Fatal error:', err)
  process.exit(1)
})

