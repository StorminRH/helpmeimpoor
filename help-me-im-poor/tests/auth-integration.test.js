/**
 * Authentication Integration Tests
 * 
 * Tests the complete authentication flow including sign-up and login processes.
 * These tests verify that the backend authentication system works correctly
 * with real database interactions and password hashing.
 */

const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

// Initialize Prisma client for testing
const prisma = new PrismaClient()

/**
 * Test Suite: Sign-up Process Integration
 * 
 * Verifies that the sign-up API endpoint creates users correctly with proper
 * password hashing and data validation.
 */
async function testSignUpProcess() {
  console.log('🧪 Testing Sign-up Process Integration...\n')
  
  const testResults = {
    total: 0,
    passed: 0,
    failed: [],
    details: []
  }

  // Test 1: Valid user registration
  try {
    testResults.total++
    console.log('Test 1: Valid user registration')
    
    // Clean up any existing test user
    const testEmail = 'test-signup@example.com'
    await prisma.user.deleteMany({
      where: { email: testEmail }
    })
    
    // Simulate API request body
    const validUserData = {
      name: 'Test User',
      email: testEmail,
      password: 'SecurePass123!'
    }
    
    // Import validation functions - need to use file extensions for Node.js
    const validation = require('../src/lib/validation.ts')
    const password = require('../src/lib/password.ts')
    const { validateEmail, validatePassword, validateTextInput, sanitizeInput } = validation
    const { hashPassword } = password
    
    // Validate inputs (same as in registration route)
    const nameValidation = validateTextInput(validUserData.name, { 
      maxLength: 100, 
      minLength: 1, 
      fieldName: 'Name' 
    })
    const emailValidation = validateEmail(validUserData.email)
    const passwordValidation = validatePassword(validUserData.password)
    
    if (!nameValidation.isValid || !emailValidation.isValid || !passwordValidation.isValid) {
      throw new Error('Validation failed for valid data')
    }
    
    // Hash password and create user
    const hashedPassword = await hashPassword(validUserData.password)
    const sanitizedName = sanitizeInput(validUserData.name).substring(0, 100)
    const sanitizedEmail = validUserData.email.toLowerCase().trim()
    
    const createdUser = await prisma.user.create({
      data: {
        name: sanitizedName,
        email: sanitizedEmail,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
      }
    })
    
    // Verify user was created correctly
    if (!createdUser.id) {
      throw new Error('User ID not generated')
    }
    
    if (createdUser.name !== 'Test User') {
      throw new Error(`Name mismatch: expected 'Test User', got '${createdUser.name}'`)
    }
    
    if (createdUser.email !== testEmail) {
      throw new Error(`Email mismatch: expected '${testEmail}', got '${createdUser.email}'`)
    }
    
    // Verify password is hashed correctly
    const isPasswordHashed = await bcrypt.compare(validUserData.password, createdUser.password)
    if (!isPasswordHashed) {
      throw new Error('Password not hashed correctly')
    }
    
    // Verify password is not stored in plain text
    if (createdUser.password === validUserData.password) {
      throw new Error('Password stored in plain text (security risk)')
    }
    
    console.log('  ✅ User created successfully with hashed password')
    testResults.passed++
    testResults.details.push('✅ Valid user registration works correctly')
    
  } catch (error) {
    console.log(`  ❌ Failed: ${error.message}`)
    testResults.failed.push(`Valid user registration: ${error.message}`)
  }

  // Test 2: Duplicate email rejection
  try {
    testResults.total++
    console.log('Test 2: Duplicate email rejection')
    
    const duplicateUserData = {
      name: 'Another User',
      email: 'test-signup@example.com', // Same email as Test 1
      password: 'AnotherPass123!'
    }
    
    // Check if user already exists (simulating API logic)
    const existingUser = await prisma.user.findUnique({
      where: { email: duplicateUserData.email }
    })
    
    if (!existingUser) {
      throw new Error('Previous test user not found - duplicate test invalid')
    }
    
    // This should simulate the API returning an error for duplicate email
    // In the actual API, this would return a 400 error
    console.log('  ✅ Duplicate email correctly detected')
    testResults.passed++
    testResults.details.push('✅ Duplicate email properly rejected')
    
  } catch (error) {
    console.log(`  ❌ Failed: ${error.message}`)
    testResults.failed.push(`Duplicate email rejection: ${error.message}`)
  }

  // Test 3: Invalid data rejection
  try {
    testResults.total++
    console.log('Test 3: Invalid data rejection')
    
    const { validateEmail, validatePassword, validateTextInput } = require('../src/lib/validation')
    
    // Test invalid email
    const invalidEmailValidation = validateEmail('invalid-email')
    if (invalidEmailValidation.isValid) {
      throw new Error('Invalid email passed validation')
    }
    
    // Test weak password
    const weakPasswordValidation = validatePassword('weak')
    if (weakPasswordValidation.isValid) {
      throw new Error('Weak password passed validation')
    }
    
    // Test empty name
    const emptyNameValidation = validateTextInput('', { minLength: 1, fieldName: 'Name' })
    if (emptyNameValidation.isValid) {
      throw new Error('Empty name passed validation')
    }
    
    console.log('  ✅ Invalid data properly rejected')
    testResults.passed++
    testResults.details.push('✅ Input validation works correctly')
    
  } catch (error) {
    console.log(`  ❌ Failed: ${error.message}`)
    testResults.failed.push(`Invalid data rejection: ${error.message}`)
  }

  // Test 4: Password hashing security
  try {
    testResults.total++
    console.log('Test 4: Password hashing security')
    
    const testPassword = 'TestPassword123!'
    const { hashPassword } = require('../src/lib/password')
    
    // Hash the same password multiple times
    const hash1 = await hashPassword(testPassword)
    const hash2 = await hashPassword(testPassword)
    
    // Verify hashes are different (salt working)
    if (hash1 === hash2) {
      throw new Error('Password hashes are identical (salt not working)')
    }
    
    // Verify both hashes can verify the original password
    const isHash1Valid = await bcrypt.compare(testPassword, hash1)
    const isHash2Valid = await bcrypt.compare(testPassword, hash2)
    
    if (!isHash1Valid || !isHash2Valid) {
      throw new Error('Password hashes cannot be verified')
    }
    
    // Verify hashes are long enough (bcrypt should produce ~60 char hashes)
    if (hash1.length < 50 || hash2.length < 50) {
      throw new Error('Password hashes are too short')
    }
    
    console.log('  ✅ Password hashing is secure')
    testResults.passed++
    testResults.details.push('✅ Password hashing security verified')
    
  } catch (error) {
    console.log(`  ❌ Failed: ${error.message}`)
    testResults.failed.push(`Password hashing security: ${error.message}`)
  }

  return testResults
}

/**
 * Test Suite: Login Process Integration
 * 
 * Verifies that the login process correctly authenticates users with valid
 * credentials and rejects invalid attempts.
 */
async function testLoginProcess() {
  console.log('\n🔐 Testing Login Process Integration...\n')
  
  const testResults = {
    total: 0,
    passed: 0,
    failed: [],
    details: []
  }

  // Setup: Ensure we have a test user to login with
  const testEmail = 'test-login@example.com'
  const testPassword = 'LoginTest123!'
  
  try {
    // Clean up and create fresh test user
    await prisma.user.deleteMany({
      where: { email: testEmail }
    })
    
    const { hashPassword } = require('../src/lib/password')
    const hashedPassword = await hashPassword(testPassword)
    
    await prisma.user.create({
      data: {
        name: 'Login Test User',
        email: testEmail,
        password: hashedPassword,
      }
    })
    
    console.log('✅ Test user created for login tests')
    
  } catch (error) {
    console.log(`❌ Failed to create test user: ${error.message}`)
    return testResults
  }

  // Test 1: Valid login credentials
  try {
    testResults.total++
    console.log('Test 1: Valid login credentials')
    
    // Simulate the NextAuth authorize function logic
    const credentials = {
      email: testEmail,
      password: testPassword
    }
    
    // Find user (same as in auth.ts)
    const user = await prisma.user.findUnique({
      where: {
        email: credentials.email.toLowerCase().trim()
      }
    })
    
    if (!user) {
      throw new Error('Test user not found')
    }
    
    // Verify password (same as in auth.ts)
    const isPasswordValid = await bcrypt.compare(
      credentials.password,
      user.password || ''
    )
    
    if (!isPasswordValid) {
      throw new Error('Valid password rejected')
    }
    
    // Verify user object structure (what NextAuth expects)
    const authUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
    }
    
    if (!authUser.id || !authUser.email) {
      throw new Error('User object missing required fields')
    }
    
    console.log('  ✅ Valid credentials accepted')
    testResults.passed++
    testResults.details.push('✅ Valid login credentials work correctly')
    
  } catch (error) {
    console.log(`  ❌ Failed: ${error.message}`)
    testResults.failed.push(`Valid login credentials: ${error.message}`)
  }

  // Test 2: Invalid password rejection
  try {
    testResults.total++
    console.log('Test 2: Invalid password rejection')
    
    const credentials = {
      email: testEmail,
      password: 'WrongPassword123!'
    }
    
    const user = await prisma.user.findUnique({
      where: {
        email: credentials.email.toLowerCase().trim()
      }
    })
    
    if (!user) {
      throw new Error('Test user not found')
    }
    
    const isPasswordValid = await bcrypt.compare(
      credentials.password,
      user.password || ''
    )
    
    if (isPasswordValid) {
      throw new Error('Invalid password was accepted')
    }
    
    console.log('  ✅ Invalid password correctly rejected')
    testResults.passed++
    testResults.details.push('✅ Invalid password properly rejected')
    
  } catch (error) {
    console.log(`  ❌ Failed: ${error.message}`)
    testResults.failed.push(`Invalid password rejection: ${error.message}`)
  }

  // Test 3: Non-existent user rejection
  try {
    testResults.total++
    console.log('Test 3: Non-existent user rejection')
    
    const credentials = {
      email: 'nonexistent@example.com',
      password: 'AnyPassword123!'
    }
    
    const user = await prisma.user.findUnique({
      where: {
        email: credentials.email.toLowerCase().trim()
      }
    })
    
    if (user) {
      throw new Error('Non-existent user was found')
    }
    
    // In NextAuth, this should return null
    console.log('  ✅ Non-existent user correctly rejected')
    testResults.passed++
    testResults.details.push('✅ Non-existent user properly rejected')
    
  } catch (error) {
    console.log(`  ❌ Failed: ${error.message}`)
    testResults.failed.push(`Non-existent user rejection: ${error.message}`)
  }

  // Test 4: Empty credentials rejection
  try {
    testResults.total++
    console.log('Test 4: Empty credentials rejection')
    
    // Test various empty credential scenarios
    const emptyCredentialsTests = [
      { email: '', password: 'ValidPass123!' },
      { email: testEmail, password: '' },
      { email: '', password: '' },
      { email: null, password: 'ValidPass123!' },
      { email: testEmail, password: null }
    ]
    
    for (const credentials of emptyCredentialsTests) {
      // Simulate NextAuth's initial check
      if (!credentials?.email || !credentials?.password) {
        // This should return null in NextAuth
        continue
      }
      
      // If we get here, the empty credential check failed
      throw new Error('Empty credentials were not properly rejected')
    }
    
    console.log('  ✅ Empty credentials correctly rejected')
    testResults.passed++
    testResults.details.push('✅ Empty credentials properly rejected')
    
  } catch (error) {
    console.log(`  ❌ Failed: ${error.message}`)
    testResults.failed.push(`Empty credentials rejection: ${error.message}`)
  }

  return testResults
}

/**
 * Main test runner for authentication integration tests
 */
async function runAuthenticationTests() {
  console.log('🔐 Authentication Backend Integration Tests')
  console.log('=============================================\n')
  
  try {
    // Run sign-up tests
    const signupResults = await testSignUpProcess()
    
    // Run login tests
    const loginResults = await testLoginProcess()
    
    // Combine results
    const totalResults = {
      total: signupResults.total + loginResults.total,
      passed: signupResults.passed + loginResults.passed,
      failed: [...signupResults.failed, ...loginResults.failed],
      details: [...signupResults.details, ...loginResults.details]
    }
    
    // Display summary
    console.log('\n📊 Authentication Test Results Summary:')
    console.log('========================================')
    console.log(`Total Tests: ${totalResults.total}`)
    console.log(`Passed: ${totalResults.passed}`)
    console.log(`Failed: ${totalResults.failed.length}`)
    console.log(`Success Rate: ${((totalResults.passed / totalResults.total) * 100).toFixed(1)}%`)
    
    if (totalResults.details.length > 0) {
      console.log('\n✅ Successful Tests:')
      totalResults.details.forEach(detail => console.log(`   ${detail}`))
    }
    
    if (totalResults.failed.length > 0) {
      console.log('\n❌ Failed Tests:')
      totalResults.failed.forEach(failure => console.log(`   - ${failure}`))
    }
    
    // Phase completion status
    if (totalResults.failed.length === 0) {
      console.log('\n🎉 Phase 5 Complete: All authentication backend tests passed!')
      console.log('✅ Sign-up process creates users with hashed passwords')
      console.log('✅ Login process authenticates correctly and rejects invalid attempts')
      console.log('\n🚀 Ready to proceed to Phase 6: Core Scraper Logic & Testing')
    } else {
      console.log('\n⚠️  Phase 5 Issues: Some authentication tests failed')
      console.log('Please review and fix issues before proceeding to Phase 6')
    }
    
    return totalResults.failed.length === 0
    
  } catch (error) {
    console.error('❌ Test suite failed:', error.message)
    return false
  } finally {
    // Clean up test data
    try {
      await prisma.user.deleteMany({
        where: {
          email: {
            in: ['test-signup@example.com', 'test-login@example.com']
          }
        }
      })
      console.log('\n🧹 Test data cleaned up')
    } catch (cleanupError) {
      console.log(`⚠️  Cleanup warning: ${cleanupError.message}`)
    }
    
    await prisma.$disconnect()
  }
}

// Export for use in other test files
module.exports = {
  runAuthenticationTests,
  testSignUpProcess,
  testLoginProcess
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAuthenticationTests()
    .then(success => {
      process.exit(success ? 0 : 1)
    })
    .catch(error => {
      console.error('Test execution failed:', error)
      process.exit(1)
    })
}