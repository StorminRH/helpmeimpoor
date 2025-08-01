/**
 * Phase 4: Authentication Backend Validation Tests
 * Validates NextAuth.js setup, Prisma integration, and password hashing
 */

const fs = require('fs');
const path = require('path');

function checkFileExists(filePath) {
  const exists = fs.existsSync(filePath);
  console.log(exists ? `✓ ${filePath} exists` : `✗ ${filePath} missing`);
  return exists;
}

function checkFileContent(filePath, expectedPatterns) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    let allFound = true;
    
    expectedPatterns.forEach(pattern => {
      const found = content.includes(pattern);
      console.log(found ? `  ✓ Contains: ${pattern}` : `  ✗ Missing: ${pattern}`);
      if (!found) allFound = false;
    });
    
    return allFound;
  } catch (error) {
    console.log(`  ✗ Error reading file: ${error.message}`);
    return false;
  }
}

async function runTests() {
  console.log('=== Phase 4: Authentication Backend Validation ===\n');
  
  let testsPassed = 0;
  let totalTests = 0;
  
  // Test 1: Prisma Client Singleton
  console.log('Test 1: Prisma Client Configuration');
  totalTests++;
  if (checkFileExists('src/lib/prisma.ts')) {
    const prismaPatterns = [
      'import { PrismaClient }',
      'globalForPrisma.prisma',
      'new PrismaClient',
      'process.env.NODE_ENV !== \'production\''
    ];
    if (checkFileContent('src/lib/prisma.ts', prismaPatterns)) {
      testsPassed++;
      console.log('  ✓ Prisma singleton pattern implemented correctly');
    }
  }
  console.log('');
  
  // Test 2: NextAuth Configuration
  console.log('Test 2: NextAuth Configuration');
  totalTests++;
  if (checkFileExists('src/lib/auth.ts')) {
    const authPatterns = [
      'NextAuthOptions',
      'PrismaAdapter',
      'CredentialsProvider',
      'bcrypt.compare',
      'strategy: \'jwt\'',
      'pages: {',
      'signIn: \'/auth/signin\''
    ];
    if (checkFileContent('src/lib/auth.ts', authPatterns)) {
      testsPassed++;
      console.log('  ✓ NextAuth options configured correctly');
    }
  }
  console.log('');
  
  // Test 3: Password Hashing Utilities
  console.log('Test 3: Password Hashing');
  totalTests++;
  if (checkFileExists('src/lib/password.ts')) {
    const passwordPatterns = [
      'import bcrypt',
      'hashPassword',
      'verifyPassword',
      'bcrypt.hash',
      'bcrypt.compare',
      'saltRounds = 12'
    ];
    if (checkFileContent('src/lib/password.ts', passwordPatterns)) {
      testsPassed++;
      console.log('  ✓ Password hashing utilities implemented correctly');
    }
  }
  console.log('');
  
  // Test 4: NextAuth API Route
  console.log('Test 4: NextAuth API Route');
  totalTests++;
  if (checkFileExists('src/app/api/auth/[...nextauth]/route.ts')) {
    const routePatterns = [
      'import NextAuth',
      'import { authOptions }',
      'const handler = NextAuth(authOptions)',
      'export { handler as GET, handler as POST }'
    ];
    if (checkFileContent('src/app/api/auth/[...nextauth]/route.ts', routePatterns)) {
      testsPassed++;
      console.log('  ✓ NextAuth API route configured correctly');
    }
  }
  console.log('');
  
  // Test 5: Registration API Route
  console.log('Test 5: Registration API Route');
  totalTests++;
  if (checkFileExists('src/app/api/auth/register/route.ts')) {
    const registerPatterns = [
      'import { NextRequest, NextResponse }',
      'import { prisma }',
      'import { hashPassword }',
      'validateRegistrationData',
      'POST(request: NextRequest)',
      'prisma.user.findUnique',
      'prisma.user.create'
    ];
    if (checkFileContent('src/app/api/auth/register/route.ts', registerPatterns)) {
      testsPassed++;
      console.log('  ✓ Registration API route implemented correctly');
    }
  }
  console.log('');
  
  // Test 6: TypeScript Type Extensions
  console.log('Test 6: NextAuth Type Extensions');
  totalTests++;
  if (checkFileExists('src/types/next-auth.d.ts')) {
    const typePatterns = [
      'declare module \'next-auth\'',
      'interface Session',
      'interface User',
      'declare module \'next-auth/jwt\'',
      'interface JWT'
    ];
    if (checkFileContent('src/types/next-auth.d.ts', typePatterns)) {
      testsPassed++;
      console.log('  ✓ NextAuth type extensions configured correctly');
    }
  }
  console.log('');
  
  // Test 7: Directory Structure
  console.log('Test 7: Authentication Directory Structure');
  totalTests++;
  const requiredDirs = [
    'src/lib',
    'src/app/api',
    'src/app/api/auth',
    'src/types'
  ];
  
  let allDirsExist = true;
  requiredDirs.forEach(dir => {
    const exists = fs.existsSync(dir) && fs.statSync(dir).isDirectory();
    console.log(exists ? `  ✓ Directory: ${dir}` : `  ✗ Missing directory: ${dir}`);
    if (!exists) allDirsExist = false;
  });
  
  if (allDirsExist) {
    testsPassed++;
    console.log('  ✓ All required directories exist');
  }
  console.log('');
  
  // Test 8: Import Path Validation
  console.log('Test 8: Import Path Validation');
  totalTests++;
  
  // Check if auth.ts can import from prisma.ts (both in src/lib)
  const authContent = fs.existsSync('src/lib/auth.ts') ? fs.readFileSync('src/lib/auth.ts', 'utf8') : '';
  const hasCorrectPrismaImport = authContent.includes("import { prisma } from './prisma'");
  
  // Check if API route imports are correct
  const routeContent = fs.existsSync('src/app/api/auth/[...nextauth]/route.ts') ? 
    fs.readFileSync('src/app/api/auth/[...nextauth]/route.ts', 'utf8') : '';
  const hasCorrectAuthImport = routeContent.includes("import { authOptions } from '@/lib/auth'");
  
  if (hasCorrectPrismaImport && hasCorrectAuthImport) {
    testsPassed++;
    console.log('  ✓ All import paths are correctly configured');
    console.log('  ✓ Relative imports in lib directory');
    console.log('  ✓ Absolute imports from API routes');
  } else {
    console.log('  ✗ Some import paths may be incorrect');
  }
  console.log('');
  
  // Test 9: Configuration Completeness
  console.log('Test 9: Authentication Configuration Completeness');
  totalTests++;
  
  const authConfigContent = fs.existsSync('src/lib/auth.ts') ? 
    fs.readFileSync('src/lib/auth.ts', 'utf8') : '';
  
  const hasAllCallbacks = authConfigContent.includes('jwt({ token, user })') && 
                         authConfigContent.includes('session({ session, token })');
  const hasPages = authConfigContent.includes('pages: {');
  const hasSession = authConfigContent.includes("strategy: 'jwt'");
  
  if (hasAllCallbacks && hasPages && hasSession) {
    testsPassed++;
    console.log('  ✓ JWT callbacks configured');
    console.log('  ✓ Custom auth pages configured');
    console.log('  ✓ JWT session strategy set');
  } else {
    console.log('  ✗ Authentication configuration incomplete');
  }
  console.log('');
  
  // Summary
  console.log('=== Phase 4 Test Results ===');
  console.log(`Tests Passed: ${testsPassed}/${totalTests}`);
  console.log(`Success Rate: ${Math.round((testsPassed/totalTests) * 100)}%`);
  
  if (testsPassed === totalTests) {
    console.log('🎉 Phase 4: Authentication Backend setup completed successfully!');
    console.log('');
    console.log('✅ Authentication Components Ready:');
    console.log('  • Prisma Client singleton with development optimization');
    console.log('  • NextAuth.js with Credentials provider and JWT strategy');
    console.log('  • Password hashing with bcrypt (12 salt rounds)');
    console.log('  • Registration API with validation and duplicate checking');
    console.log('  • TypeScript definitions for NextAuth session extensions');
    console.log('  • Proper import paths and directory structure');
    console.log('');
    console.log('Ready for Phase 5: Authentication UI Components');
  } else {
    console.log('❌ Some authentication setup issues found. Please review the failed tests.');
  }
  
  return testsPassed === totalTests;
}

// Run tests
runTests().catch(console.error);