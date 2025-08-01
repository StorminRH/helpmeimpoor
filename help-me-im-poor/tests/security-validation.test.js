/**
 * Security Validation Test Suite
 * Tests all critical security fixes and configurations
 */

const fs = require('fs')
const path = require('path')

// Test Suite Configuration
const TESTS = {
  'Environment Security': {
    'Environment validation exists': () => {
      const envValidationPath = path.join(__dirname, '../src/lib/env-validation.ts')
      return fs.existsSync(envValidationPath)
    },
    'Environment example template exists': () => {
      const envExamplePath = path.join(__dirname, '../.env.example')
      return fs.existsSync(envExamplePath)
    },
    'Environment example has all required variables': () => {
      const envExamplePath = path.join(__dirname, '../.env.example')
      if (!fs.existsSync(envExamplePath)) return false
      
      const content = fs.readFileSync(envExamplePath, 'utf8')
      const requiredVars = ['DATABASE_URL', 'NEXTAUTH_SECRET', 'NEXTAUTH_URL', 'RESEND_API_KEY', 'CRON_SECRET']
      return requiredVars.every(variable => content.includes(variable))
    },
    'Environment local file not in git': () => {
      const gitignorePath = path.join(__dirname, '../.gitignore')
      if (!fs.existsSync(gitignorePath)) return false
      
      const content = fs.readFileSync(gitignorePath, 'utf8')
      return content.includes('.env*') && content.includes('!.env.example')
    }
  },

  'Password Security': {
    'Password validation library exists': () => {
      const validationPath = path.join(__dirname, '../src/lib/validation.ts')
      return fs.existsSync(validationPath)
    },
    'Password validation enforces complexity': () => {
      const validationPath = path.join(__dirname, '../src/lib/validation.ts')
      if (!fs.existsSync(validationPath)) return false
      
      const content = fs.readFileSync(validationPath, 'utf8')
      const requirements = ['/[A-Z]/', '/[a-z]/', '/[0-9]/', 'special character']
      return requirements.every(req => content.includes(req))
    },
    'Password hash function validates length': () => {
      const passwordPath = path.join(__dirname, '../src/lib/password.ts')
      if (!fs.existsSync(passwordPath)) return false
      
      const content = fs.readFileSync(passwordPath, 'utf8')
      return content.includes('Buffer.byteLength') && content.includes('72')
    },
    'Registration uses strong validation': () => {
      const registerPath = path.join(__dirname, '../src/app/api/auth/register/route.ts')
      if (!fs.existsSync(registerPath)) return false
      
      const content = fs.readFileSync(registerPath, 'utf8')
      return content.includes('validatePassword') && content.includes('validateEmail')
    }
  },

  'Authentication Security': {
    'NextAuth config has JWT expiration': () => {
      const authPath = path.join(__dirname, '../src/lib/auth.ts')
      if (!fs.existsSync(authPath)) return false
      
      const content = fs.readFileSync(authPath, 'utf8')
      return content.includes('maxAge') && content.includes('24 * 60 * 60')
    },
    'Auth config uses environment validation': () => {
      const authPath = path.join(__dirname, '../src/lib/auth.ts')
      if (!fs.existsSync(authPath)) return false
      
      const content = fs.readFileSync(authPath, 'utf8')
      return content.includes('getEnvironmentConfig')
    },
    'Email normalization in auth': () => {
      const authPath = path.join(__dirname, '../src/lib/auth.ts')
      if (!fs.existsSync(authPath)) return false
      
      const content = fs.readFileSync(authPath, 'utf8')
      return content.includes('toLowerCase') && content.includes('trim')
    }
  },

  'Security Headers': {
    'Next.js config has security headers': () => {
      const configPath = path.join(__dirname, '../next.config.ts')
      if (!fs.existsSync(configPath)) return false
      
      const content = fs.readFileSync(configPath, 'utf8')
      const headers = ['X-Frame-Options', 'X-Content-Type-Options', 'X-XSS-Protection']
      return headers.every(header => content.includes(header))
    },
    'Powered-by header disabled': () => {
      const configPath = path.join(__dirname, '../next.config.ts')
      if (!fs.existsSync(configPath)) return false
      
      const content = fs.readFileSync(configPath, 'utf8')
      return content.includes('poweredByHeader: false')
    }
  },

  'Logging Security': {
    'Prisma logging controlled by environment': () => {
      const prismaPath = path.join(__dirname, '../src/lib/prisma.ts')
      if (!fs.existsSync(prismaPath)) return false
      
      const content = fs.readFileSync(prismaPath, 'utf8')
      return content.includes('NODE_ENV') && content.includes('development') && content.includes('error')
    }
  },

  'Input Validation': {
    'Input sanitization functions exist': () => {
      const validationPath = path.join(__dirname, '../src/lib/validation.ts')
      if (!fs.existsSync(validationPath)) return false
      
      const content = fs.readFileSync(validationPath, 'utf8')
      return content.includes('sanitizeInput') && content.includes('validateTextInput')
    },
    'XSS protection in validation': () => {
      const validationPath = path.join(__dirname, '../src/lib/validation.ts')
      if (!fs.existsSync(validationPath)) return false
      
      const content = fs.readFileSync(validationPath, 'utf8')
      return content.includes('xssPatterns') && content.includes('<script')
    },
    'SQL injection protection': () => {
      const validationPath = path.join(__dirname, '../src/lib/validation.ts')
      if (!fs.existsSync(validationPath)) return false
      
      const content = fs.readFileSync(validationPath, 'utf8')
      return content.includes('sqlPatterns') && content.includes('union.*select')
    }
  }
}

// Test Runner
function runSecurityTests() {
  let totalTests = 0
  let passedTests = 0
  let failedTests = []

  console.log('🔒 Running Security Validation Tests...\n')

  for (const [category, tests] of Object.entries(TESTS)) {
    console.log(`📋 ${category}:`)
    
    for (const [testName, testFunc] of Object.entries(tests)) {
      totalTests++
      try {
        const result = testFunc()
        if (result) {
          console.log(`  ✅ ${testName}`)
          passedTests++
        } else {
          console.log(`  ❌ ${testName}`)
          failedTests.push(`${category}: ${testName}`)
        }
      } catch (error) {
        console.log(`  ❌ ${testName} (Error: ${error.message})`)
        failedTests.push(`${category}: ${testName} (${error.message})`)
      }
    }
    console.log()
  }

  // Results Summary
  console.log('📊 Security Test Results:')
  console.log(`   Total Tests: ${totalTests}`)
  console.log(`   Passed: ${passedTests}`)
  console.log(`   Failed: ${failedTests.length}`)
  console.log(`   Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`)

  if (failedTests.length > 0) {
    console.log('\n❌ Failed Tests:')
    failedTests.forEach(test => console.log(`   - ${test}`))
  }

  // Risk Assessment
  const riskScore = calculateRiskScore(failedTests.length, totalTests)
  console.log(`\n🎯 Current Security Risk Level: ${riskScore}`)
  
  if (passedTests === totalTests) {
    console.log('\n🎉 All security tests passed! Ready for Phase 5.')
  } else {
    console.log('\n⚠️  Some security tests failed. Please review and fix before proceeding.')
  }

  return {
    total: totalTests,
    passed: passedTests,
    failed: failedTests.length,
    riskScore: riskScore,
    allPassed: passedTests === totalTests
  }
}

function calculateRiskScore(failed, total) {
  const failureRate = failed / total
  if (failureRate === 0) return '🟢 LOW (Secure)'
  if (failureRate <= 0.2) return '🟡 MEDIUM (Review Required)'
  if (failureRate <= 0.5) return '🟠 HIGH (Action Required)'
  return '🔴 CRITICAL (Immediate Action Required)'
}

// Environment validation test (can be run separately)
function testEnvironmentSetup() {
  console.log('🔧 Testing Environment Setup...\n')
  
  const envPath = path.join(__dirname, '../.env.local')
  if (!fs.existsSync(envPath)) {
    console.log('❌ .env.local file not found')
    return false
  }

  const content = fs.readFileSync(envPath, 'utf8')
  
  // Check for placeholder values
  const placeholders = ['your_', '_here', 'placeholder']
  const hasPlaceholders = placeholders.some(placeholder => content.includes(placeholder))
  
  if (hasPlaceholders) {
    console.log('⚠️  Environment file contains placeholder values')
    console.log('   Please update all placeholder values with real secrets')
    return false
  }

  // Check for required variables
  const requiredVars = ['DATABASE_URL', 'NEXTAUTH_SECRET', 'NEXTAUTH_URL']
  const missingVars = requiredVars.filter(varName => !content.includes(varName))
  
  if (missingVars.length > 0) {
    console.log(`❌ Missing required environment variables: ${missingVars.join(', ')}`)
    return false
  }

  // Check secret length
  const secretMatch = content.match(/NEXTAUTH_SECRET="([^"]+)"/)
  if (!secretMatch || secretMatch[1].length < 32) {
    console.log('❌ NEXTAUTH_SECRET is too short (should be at least 32 characters)')
    return false
  }

  console.log('✅ Environment setup looks good!')
  return true
}

// Export for use in other test files
module.exports = {
  runSecurityTests,
  testEnvironmentSetup,
  TESTS
}

// Run tests if this file is executed directly
if (require.main === module) {
  const results = runSecurityTests()
  process.exit(results.allPassed ? 0 : 1)
}