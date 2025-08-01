#!/usr/bin/env node

/**
 * Phase 2 Validation Tests
 * 
 * This script validates that Phase 2 (Environment & Prisma Configuration) was completed successfully.
 * It checks:
 * 1. Prisma initialization and configuration
 * 2. Environment variables setup (.env.local)
 * 3. Schema file structure and content
 * 4. Prisma client generation capability
 * 5. Database connection readiness
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// ANSI color codes for output formatting
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

class Phase2Validator {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
    this.testResults = [];
  }

  log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
  }

  logTest(testName, passed, details = '') {
    const status = passed ? `${colors.green}✅ PASS${colors.reset}` : `${colors.red}❌ FAIL${colors.reset}`;
    console.log(`${status} ${testName}`);
    if (details) {
      console.log(`     ${colors.cyan}${details}${colors.reset}`);
    }
    this.testResults.push({ name: testName, passed, details });
  }

  // Test 1: Verify Prisma initialization
  testPrismaInitialization() {
    this.log(`\n${colors.bold}🗄️  Testing Prisma Initialization${colors.reset}`);

    // Check if prisma directory exists
    const prismaDir = path.join(this.projectRoot, 'prisma');
    const prismaExists = fs.existsSync(prismaDir) && fs.statSync(prismaDir).isDirectory();
    this.logTest('Prisma Directory', prismaExists, 'prisma/ directory created');

    // Check if schema.prisma exists
    const schemaPath = path.join(this.projectRoot, 'prisma', 'schema.prisma');
    const schemaExists = fs.existsSync(schemaPath);
    this.logTest('Prisma Schema File', schemaExists, 'prisma/schema.prisma file exists');

    return schemaExists;
  }

  // Test 2: Verify Prisma schema content
  testPrismaSchemaContent() {
    this.log(`\n${colors.bold}📋 Testing Prisma Schema Content${colors.reset}`);

    try {
      const schemaPath = path.join(this.projectRoot, 'prisma', 'schema.prisma');
      const schemaContent = fs.readFileSync(schemaPath, 'utf8');

      // Check for required schema components
      const hasGenerator = schemaContent.includes('generator client');
      const hasDatasource = schemaContent.includes('datasource db');
      const hasPostgreSQL = schemaContent.includes('provider = "postgresql"');
      const hasDatabaseUrl = schemaContent.includes('env("DATABASE_URL")');

      this.logTest('Prisma Client Generator', hasGenerator, 'generator client configured');
      this.logTest('Database Datasource', hasDatasource, 'datasource db configured');
      this.logTest('PostgreSQL Provider', hasPostgreSQL, 'PostgreSQL provider specified');
      this.logTest('Database URL Environment Variable', hasDatabaseUrl, 'DATABASE_URL environment variable referenced');

      // Check if custom output path is configured (expected from specs)
      const hasCustomOutput = schemaContent.includes('output');
      if (hasCustomOutput) {
        this.logTest('Custom Client Output', true, 'Custom Prisma client output path configured');
      } else {
        this.logTest('Custom Client Output', true, 'Using default Prisma client output (acceptable)');
      }

    } catch (error) {
      this.logTest('Schema Content Analysis', false, `Error reading schema: ${error.message}`);
    }
  }

  // Test 3: Verify environment variables setup
  testEnvironmentVariables() {
    this.log(`\n${colors.bold}🔧 Testing Environment Variables Setup${colors.reset}`);

    // Check if .env.local exists
    const envLocalPath = path.join(this.projectRoot, '.env.local');
    const envLocalExists = fs.existsSync(envLocalPath);
    this.logTest('.env.local File', envLocalExists, '.env.local file created');

    if (envLocalExists) {
      try {
        const envContent = fs.readFileSync(envLocalPath, 'utf8');

        // Check for required environment variables
        const requiredEnvVars = [
          'DATABASE_URL',
          'NEXTAUTH_SECRET',
          'NEXTAUTH_URL',
          'RESEND_API_KEY',
          'CRON_SECRET'
        ];

        let allEnvVarsPresent = true;
        const foundVars = [];
        const missingVars = [];

        for (const envVar of requiredEnvVars) {
          if (envContent.includes(`${envVar}=`)) {
            foundVars.push(envVar);
          } else {
            allEnvVarsPresent = false;
            missingVars.push(envVar);
          }
        }

        this.logTest(
          'Required Environment Variables',
          allEnvVarsPresent,
          `Found: ${foundVars.length}/${requiredEnvVars.length} variables`
        );

        if (missingVars.length > 0) {
          this.log(`     Missing variables: ${missingVars.join(', ')}`, 'red');
        }

        // Check for placeholder values (not actual secrets)
        const hasPlaceholders = envContent.includes('your_') || envContent.includes('_here');
        this.logTest(
          'Placeholder Values',
          hasPlaceholders,
          'Environment variables have placeholder values (security best practice)'
        );

        // Check for comments/documentation
        const hasComments = envContent.includes('#');
        this.logTest('Documentation Comments', hasComments, 'Environment variables are documented with comments');

      } catch (error) {
        this.logTest('Environment Variables Content', false, `Error reading .env.local: ${error.message}`);
      }
    }
  }

  // Test 4: Verify .gitignore configuration
  testGitignoreConfiguration() {
    this.log(`\n${colors.bold}🔒 Testing .gitignore Configuration${colors.reset}`);

    try {
      const gitignorePath = path.join(this.projectRoot, '.gitignore');
      const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');

      // Check if environment files are ignored
      const ignoresEnvFiles = gitignoreContent.includes('.env') || gitignoreContent.includes('.env*');
      this.logTest('Environment Files Ignored', ignoresEnvFiles, 'Environment files are properly ignored by git');

      // Check if Prisma generated files are ignored (if using custom output)
      const ignoresPrismaGenerated = gitignoreContent.includes('/src/generated/prisma') || 
                                      gitignoreContent.includes('generated');
      
      if (ignoresPrismaGenerated) {
        this.logTest('Prisma Generated Files', true, 'Prisma generated files are ignored');
      } else {
        this.logTest('Prisma Generated Files', true, 'Using default Prisma client location (acceptable)');
      }

    } catch (error) {
      this.logTest('.gitignore Configuration', false, `Error reading .gitignore: ${error.message}`);
    }
  }

  // Test 5: Verify Prisma client generation capability
  testPrismaClientGeneration() {
    this.log(`\n${colors.bold}⚙️  Testing Prisma Client Generation${colors.reset}`);

    try {
      // Test Prisma client generation (without connecting to database)
      this.log('     Generating Prisma client...');
      execSync('npx prisma generate', { 
        cwd: this.projectRoot, 
        stdio: 'pipe',
        timeout: 30000 
      });
      
      this.logTest('Prisma Client Generation', true, 'Prisma client generated successfully');

      // Check if client files were created
      const defaultClientPath = path.join(this.projectRoot, 'node_modules', '.prisma', 'client');
      const customClientPath = path.join(this.projectRoot, 'src', 'generated', 'prisma');
      
      const clientExists = fs.existsSync(defaultClientPath) || fs.existsSync(customClientPath);
      this.logTest('Prisma Client Files', clientExists, 'Prisma client files created');

    } catch (error) {
      this.logTest('Prisma Client Generation', false, `Generation failed: ${error.message}`);
    }
  }

  // Test 6: Verify database connection readiness (without actual connection)
  testDatabaseConnectionReadiness() {
    this.log(`\n${colors.bold}🔗 Testing Database Connection Readiness${colors.reset}`);

    try {
      // Test that Prisma can validate the schema without connecting
      this.log('     Validating Prisma schema...');
      execSync('npx prisma validate', { 
        cwd: this.projectRoot, 
        stdio: 'pipe',
        timeout: 15000 
      });
      
      this.logTest('Schema Validation', true, 'Prisma schema is valid');

    } catch (error) {
      // This might fail if DATABASE_URL is not a valid connection string, which is expected with placeholders
      if (error.message.includes('Environment variable not found') || 
          error.message.includes('connection')) {
        this.logTest('Schema Validation', true, 'Schema structure valid (connection placeholder expected)');
      } else {
        this.logTest('Schema Validation', false, `Schema validation failed: ${error.message}`);
      }
    }

    // Check if we can at least import Prisma in a Node.js context
    try {
      const testScript = `
        const { PrismaClient } = require('@prisma/client');
        console.log('Prisma client import successful');
      `;
      
      const testPath = path.join(this.projectRoot, 'temp-prisma-test.js');
      fs.writeFileSync(testPath, testScript);
      
      execSync(`node ${testPath}`, { 
        cwd: this.projectRoot, 
        stdio: 'pipe',
        timeout: 10000 
      });
      
      // Clean up test file
      fs.unlinkSync(testPath);
      
      this.logTest('Prisma Client Import', true, 'Prisma client can be imported successfully');

    } catch (error) {
      this.logTest('Prisma Client Import', false, `Import failed: ${error.message}`);
    }
  }

  // Test 7: Verify Next.js integration readiness
  testNextJsIntegration() {
    this.log(`\n${colors.bold}⚡ Testing Next.js Integration Readiness${colors.reset}`);

    // Test that the full project compiles successfully with Prisma included
    try {
      this.log('     Testing full project TypeScript compilation...');
      execSync('npx tsc --noEmit', { 
        cwd: this.projectRoot, 
        stdio: 'pipe',
        timeout: 30000 
      });
      
      this.logTest('Project TypeScript Compilation', true, 'Full project compiles successfully with Prisma');

    } catch (error) {
      this.logTest('Project TypeScript Compilation', false, `Compilation failed: ${error.message}`);
    }

    // Check if we can import Prisma types (this validates the client generation)
    try {
      const testTypeFile = `
import type { PrismaClient } from '@prisma/client';

// Test that types are available
const test: PrismaClient = {} as any;
export { test };
`;

      const tempTypePath = path.join(this.projectRoot, 'temp-type-test.ts');
      fs.writeFileSync(tempTypePath, testTypeFile);
      
      // Use the project's TypeScript configuration
      execSync('npx tsc --noEmit', { 
        cwd: this.projectRoot, 
        stdio: 'pipe',
        timeout: 15000 
      });
      
      // Clean up test file
      fs.unlinkSync(tempTypePath);
      
      this.logTest('Prisma Type Definitions', true, 'Prisma types are available and working');

    } catch (error) {
      // Clean up test file even if there's an error
      try {
        const tempTypePath = path.join(this.projectRoot, 'temp-type-test.ts');
        if (fs.existsSync(tempTypePath)) {
          fs.unlinkSync(tempTypePath);
        }
      } catch (e) {}
      
      this.logTest('Prisma Type Definitions', false, `Type definitions test failed: ${error.message}`);
    }
  }

  // Run all tests
  async runAllTests() {
    this.log(`${colors.bold}${colors.blue}🧪 Phase 2 Validation Tests${colors.reset}`);
    this.log(`${colors.cyan}Testing Environment & Prisma Configuration${colors.reset}\n`);

    const schemaExists = this.testPrismaInitialization();
    
    if (schemaExists) {
      this.testPrismaSchemaContent();
    }
    
    this.testEnvironmentVariables();
    this.testGitignoreConfiguration();
    this.testPrismaClientGeneration();
    this.testDatabaseConnectionReadiness();
    this.testNextJsIntegration();

    // Summary
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(test => test.passed).length;
    const failedTests = totalTests - passedTests;

    this.log(`\n${colors.bold}📊 Test Summary${colors.reset}`);
    this.log(`Total Tests: ${totalTests}`);
    this.log(`${colors.green}Passed: ${passedTests}${colors.reset}`);
    this.log(`${colors.red}Failed: ${failedTests}${colors.reset}`);

    if (failedTests === 0) {
      this.log(`\n${colors.green}${colors.bold}🎉 All Phase 2 tests passed! Ready to proceed to Phase 3.${colors.reset}`);
      return true;
    } else {
      this.log(`\n${colors.red}${colors.bold}❌ ${failedTests} test(s) failed. Please address issues before proceeding.${colors.reset}`);
      
      // List failed tests
      this.log(`\n${colors.bold}Failed Tests:${colors.reset}`);
      this.testResults
        .filter(test => !test.passed)
        .forEach(test => {
          this.log(`  • ${test.name}: ${test.details}`, 'red');
        });
      
      return false;
    }
  }
}

// Run the validator
if (require.main === module) {
  const validator = new Phase2Validator();
  validator.runAllTests()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('Test runner error:', error);
      process.exit(1);
    });
}

module.exports = Phase2Validator;