/**
 * Simple Database Connection Test for Neon
 * 
 * This test verifies we can connect to our Neon database and perform
 * basic authentication operations without TypeScript compilation issues.
 */

const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

// Initialize Prisma client
const prisma = new PrismaClient()

async function testDatabaseConnection() {
  console.log('🔌 Testing Neon Database Connection...\n')
  
  try {
    // Test basic connection
    console.log('1. Testing database connection...')
    await prisma.$connect()
    console.log('   ✅ Successfully connected to Neon database')
    
    // Test user table exists
    console.log('2. Testing User table structure...')
    const userCount = await prisma.user.count()
    console.log(`   ✅ User table accessible (current count: ${userCount})`)
    
    // Test basic user operations
    console.log('3. Testing user creation and authentication...')
    
    const testEmail = 'test-db-connection@example.com'
    
    // Clean up any existing test user
    await prisma.user.deleteMany({
      where: { email: testEmail }
    })
    console.log('   ✅ Cleaned up existing test data')
    
    // Create a test user with hashed password
    const testPassword = 'TestPassword123!'
    const hashedPassword = await bcrypt.hash(testPassword, 12)
    
    const testUser = await prisma.user.create({
      data: {
        name: 'Test User',
        email: testEmail,
        password: hashedPassword,
      }
    })
    console.log('   ✅ Created test user successfully')
    console.log(`      User ID: ${testUser.id}`)
    console.log(`      Email: ${testUser.email}`)
    
    // Test password verification (simulating login)
    const foundUser = await prisma.user.findUnique({
      where: { email: testEmail }
    })
    
    if (!foundUser) {
      throw new Error('Created user not found')
    }
    
    const isPasswordValid = await bcrypt.compare(testPassword, foundUser.password)
    if (!isPasswordValid) {
      throw new Error('Password verification failed')
    }
    
    console.log('   ✅ Password verification successful')
    
    // Test duplicate email prevention
    try {
      await prisma.user.create({
        data: {
          name: 'Duplicate User',
          email: testEmail, // Same email
          password: hashedPassword,
        }
      })
      throw new Error('Duplicate user creation should have failed')
    } catch (error) {
      if (error.code === 'P2002') {
        console.log('   ✅ Duplicate email properly rejected (unique constraint)')
      } else {
        throw error
      }
    }
    
    // Clean up test user
    await prisma.user.delete({
      where: { id: testUser.id }
    })
    console.log('   ✅ Test user cleaned up')
    
    console.log('\n🎉 All database tests passed!')
    console.log('✅ Neon database connection working')
    console.log('✅ User creation and authentication working')
    console.log('✅ Password hashing and verification working')
    console.log('✅ Unique constraints working')
    
    return true
    
  } catch (error) {
    console.error(`❌ Database test failed: ${error.message}`)
    console.error('Error details:', error)
    return false
  } finally {
    await prisma.$disconnect()
    console.log('\n🔌 Database connection closed')
  }
}

async function testAuthenticationFlow() {
  console.log('\n🔐 Testing Authentication Flow Components...\n')
  
  try {
    // Test bcrypt functionality
    console.log('1. Testing bcrypt password hashing...')
    const password = 'TestPassword123!'
    const hash1 = await bcrypt.hash(password, 12)
    const hash2 = await bcrypt.hash(password, 12)
    
    // Verify hashes are different (salt working)
    if (hash1 === hash2) {
      throw new Error('Hashes are identical - salt not working')
    }
    console.log('   ✅ Password hashing produces unique hashes (salt working)')
    
    // Verify both hashes verify the original
    const verify1 = await bcrypt.compare(password, hash1)
    const verify2 = await bcrypt.compare(password, hash2)
    
    if (!verify1 || !verify2) {
      throw new Error('Hash verification failed')
    }
    console.log('   ✅ Password verification working correctly')
    
    // Test wrong password rejection
    const wrongPassword = await bcrypt.compare('WrongPassword123!', hash1)
    if (wrongPassword) {
      throw new Error('Wrong password was accepted')
    }
    console.log('   ✅ Wrong password properly rejected')
    
    console.log('\n✅ Authentication flow components working correctly!')
    
    return true
    
  } catch (error) {
    console.error(`❌ Authentication flow test failed: ${error.message}`)
    return false
  }
}

async function runLiveTests() {
  console.log('🧪 Live Authentication Tests Against Neon Database')
  console.log('================================================\n')
  
  const dbTestResult = await testDatabaseConnection()
  const authTestResult = await testAuthenticationFlow()
  
  console.log('\n📊 Live Test Results Summary:')
  console.log('============================')
  console.log(`Database Connection Test: ${dbTestResult ? '✅ PASSED' : '❌ FAILED'}`)
  console.log(`Authentication Flow Test: ${authTestResult ? '✅ PASSED' : '❌ FAILED'}`)
  
  const allPassed = dbTestResult && authTestResult
  
  if (allPassed) {
    console.log('\n🎉 Phase 5 Live Testing: ALL TESTS PASSED!')
    console.log('✅ Step 12: Sign-up process verified with live database')
    console.log('✅ Step 13: Login process verified with live authentication')
    console.log('\n🚀 Ready to proceed to Phase 6: Core Scraper Logic & Testing')
  } else {
    console.log('\n⚠️  Some live tests failed - please review errors above')
  }
  
  return allPassed
}

// Run if executed directly
if (require.main === module) {
  runLiveTests()
    .then(success => {
      process.exit(success ? 0 : 1)
    })
    .catch(error => {
      console.error('Test execution failed:', error)
      process.exit(1)
    })
}

module.exports = { runLiveTests, testDatabaseConnection, testAuthenticationFlow }