/**
 * Quick script to check if dependencies are installed
 * Run with: npx tsx scripts/check-dependencies.ts
 */

import { existsSync } from 'fs'
import { resolve } from 'path'

const nodeModulesPath = resolve(process.cwd(), 'node_modules')
const awsSdkPath = resolve(nodeModulesPath, '@aws-sdk', 'client-s3')

console.log('📦 Dependency Check\n')
console.log('='.repeat(50))

// Check if node_modules exists
if (!existsSync(nodeModulesPath)) {
  console.log('❌ node_modules folder not found!')
  console.log('   Run: npm install')
  process.exit(1)
}

console.log('✅ node_modules folder exists')

// Check for AWS SDK
if (!existsSync(awsSdkPath)) {
  console.log('❌ @aws-sdk/client-s3 not installed!')
  console.log('   Run: npm install')
  console.log('\n   If npm is blocked by PowerShell:')
  console.log('   1. Open Command Prompt (not PowerShell)')
  console.log('   2. Run: npm install')
  console.log('   OR')
  console.log('   1. Open PowerShell as Administrator')
  console.log('   2. Run: Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser')
  console.log('   3. Run: npm install')
  process.exit(1)
}

console.log('✅ @aws-sdk/client-s3 is installed')

// Check package.json
const packageJsonPath = resolve(process.cwd(), 'package.json')
if (existsSync(packageJsonPath)) {
  const pkg = require(packageJsonPath)
  const version = pkg.dependencies?.['@aws-sdk/client-s3']
  if (version) {
    console.log(`✅ Listed in package.json: ${version}`)
  }
}

console.log('\n' + '='.repeat(50))
console.log('✨ All dependencies are installed!')
console.log('   You can now run: npm run test-admin')



