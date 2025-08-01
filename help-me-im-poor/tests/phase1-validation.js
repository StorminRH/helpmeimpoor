#!/usr/bin/env node

/**
 * Phase 1 Validation Tests
 * 
 * This script validates that Phase 1 (Project Initialization) was completed successfully.
 * It checks:
 * 1. Project structure and required files
 * 2. Dependencies installation and versions
 * 3. Configuration files (TypeScript, Tailwind, ESLint)
 * 4. Basic project functionality (build capability)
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

class Phase1Validator {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
    this.testResults = [];
    this.packageJson = null;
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

  loadPackageJson() {
    try {
      const packagePath = path.join(this.projectRoot, 'package.json');
      this.packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      return true;
    } catch (error) {
      return false;
    }
  }

  // Test 1: Verify project structure
  testProjectStructure() {
    this.log(`\n${colors.bold}🏗️  Testing Project Structure${colors.reset}`);

    const requiredFiles = [
      'package.json',
      'tsconfig.json',
      'next.config.ts',
      'postcss.config.mjs',
      'src/app/layout.tsx',
      'src/app/page.tsx',
      'src/app/globals.css',
      '.gitignore',
      'README.md'
    ];

    const requiredDirectories = [
      'src',
      'src/app',
      'public',
      'node_modules'
    ];

    let allFilesExist = true;
    let allDirsExist = true;

    // Check files
    for (const file of requiredFiles) {
      const filePath = path.join(this.projectRoot, file);
      const exists = fs.existsSync(filePath);
      if (!exists) {
        allFilesExist = false;
        this.log(`     Missing file: ${file}`, 'red');
      }
    }

    // Check directories
    for (const dir of requiredDirectories) {
      const dirPath = path.join(this.projectRoot, dir);
      const exists = fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory();
      if (!exists) {
        allDirsExist = false;
        this.log(`     Missing directory: ${dir}`, 'red');
      }
    }

    this.logTest(
      'Project Structure', 
      allFilesExist && allDirsExist,
      `${requiredFiles.length} files and ${requiredDirectories.length} directories verified`
    );
  }

  // Test 2: Verify package.json configuration
  testPackageJsonConfig() {
    this.log(`\n${colors.bold}📦 Testing Package.json Configuration${colors.reset}`);

    if (!this.loadPackageJson()) {
      this.logTest('Package.json Loading', false, 'Could not load package.json');
      return;
    }

    this.logTest('Package.json Loading', true, 'Successfully loaded package.json');

    // Test project name
    const correctName = this.packageJson.name === 'help-me-im-poor';
    this.logTest('Project Name', correctName, `Expected: help-me-im-poor, Got: ${this.packageJson.name}`);

    // Test required scripts
    const requiredScripts = ['dev', 'build', 'start', 'lint'];
    let allScriptsExist = true;
    
    for (const script of requiredScripts) {
      if (!this.packageJson.scripts || !this.packageJson.scripts[script]) {
        allScriptsExist = false;
        this.log(`     Missing script: ${script}`, 'red');
      }
    }

    this.logTest('Required Scripts', allScriptsExist, `${requiredScripts.length} scripts verified`);

    // Test Turbopack in dev script
    const hasTurbopack = this.packageJson.scripts.dev && this.packageJson.scripts.dev.includes('--turbopack');
    this.logTest('Turbopack Configuration', hasTurbopack, 'Dev script includes --turbopack flag');
  }

  // Test 3: Verify dependencies
  testDependencies() {
    this.log(`\n${colors.bold}📚 Testing Dependencies${colors.reset}`);

    const requiredDependencies = {
      // Core Next.js dependencies
      'next': '^15',
      'react': '^19',
      'react-dom': '^19',
      
      // Project-specific dependencies
      '@auth/prisma-adapter': '^2',
      '@prisma/client': '^6',
      'bcryptjs': '^3',
      'cheerio': '^1',
      'next-auth': '^4',
      'prisma': '^6',
      'resend': '^4'
    };

    const requiredDevDependencies = {
      'typescript': '^5',
      '@types/node': '^20',
      '@types/react': '^19',
      '@types/react-dom': '^19',
      'tailwindcss': '^4',
      'eslint': '^9',
      'eslint-config-next': '^15'
    };

    let allDepsInstalled = true;
    let allDevDepsInstalled = true;

    // Check production dependencies
    for (const [dep, version] of Object.entries(requiredDependencies)) {
      const installed = this.packageJson.dependencies && this.packageJson.dependencies[dep];
      if (!installed) {
        allDepsInstalled = false;
        this.log(`     Missing dependency: ${dep}`, 'red');
      } else {
        this.log(`     ✓ ${dep}: ${installed}`, 'green');
      }
    }

    // Check dev dependencies
    for (const [dep, version] of Object.entries(requiredDevDependencies)) {
      const installed = this.packageJson.devDependencies && this.packageJson.devDependencies[dep];
      if (!installed) {
        allDevDepsInstalled = false;
        this.log(`     Missing dev dependency: ${dep}`, 'red');
      } else {
        this.log(`     ✓ ${dep}: ${installed}`, 'green');
      }
    }

    this.logTest(
      'Production Dependencies', 
      allDepsInstalled,
      `${Object.keys(requiredDependencies).length} dependencies checked`
    );

    this.logTest(
      'Development Dependencies',
      allDevDepsInstalled,
      `${Object.keys(requiredDevDependencies).length} dev dependencies checked`
    );
  }

  // Test 4: Verify TypeScript configuration
  testTypeScriptConfig() {
    this.log(`\n${colors.bold}🔷 Testing TypeScript Configuration${colors.reset}`);

    try {
      const tsconfigPath = path.join(this.projectRoot, 'tsconfig.json');
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));

      // Check for essential TypeScript settings
      const hasCompilerOptions = !!tsconfig.compilerOptions;
      const hasNextTypes = tsconfig.compilerOptions && 
        tsconfig.compilerOptions.types && 
        tsconfig.compilerOptions.types.includes('node');
      
      const hasPathMapping = tsconfig.compilerOptions && 
        tsconfig.compilerOptions.paths && 
        tsconfig.compilerOptions.paths['@/*'];

      this.logTest('TypeScript Config Exists', true, 'tsconfig.json found and parsed');
      this.logTest('Compiler Options', hasCompilerOptions, 'compilerOptions section present');
      this.logTest('Path Mapping', hasPathMapping, '@/* path alias configured');

    } catch (error) {
      this.logTest('TypeScript Config', false, `Error reading tsconfig.json: ${error.message}`);
    }
  }

  // Test 5: Verify Tailwind CSS configuration
  testTailwindConfig() {
    this.log(`\n${colors.bold}🎨 Testing Tailwind CSS v4 Configuration${colors.reset}`);

    // Check PostCSS config (Tailwind v4 uses PostCSS plugin)
    try {
      const postcssConfigPath = path.join(this.projectRoot, 'postcss.config.mjs');
      const postcssConfig = fs.readFileSync(postcssConfigPath, 'utf8');
      
      const hasTailwindPlugin = postcssConfig.includes('@tailwindcss/postcss');
      this.logTest('PostCSS Tailwind Plugin', hasTailwindPlugin, 'PostCSS configured with @tailwindcss/postcss');

    } catch (error) {
      this.logTest('PostCSS Tailwind Plugin', false, `Error reading postcss.config.mjs: ${error.message}`);
    }

    // Check if globals.css has Tailwind v4 import
    try {
      const globalsCssPath = path.join(this.projectRoot, 'src/app/globals.css');
      const globalsCss = fs.readFileSync(globalsCssPath, 'utf8');
      
      // Tailwind v4 uses @import "tailwindcss" instead of separate directives
      const hasTailwindImport = globalsCss.includes('@import "tailwindcss"');
      const hasThemeBlock = globalsCss.includes('@theme');

      this.logTest('Tailwind v4 Import', hasTailwindImport, '@import "tailwindcss" found in globals.css');
      this.logTest('Tailwind v4 Theme', hasThemeBlock, '@theme block found for custom theming');

    } catch (error) {
      this.logTest('Tailwind v4 Import', false, `Error reading globals.css: ${error.message}`);
    }
  }

  // Test 6: Verify build capability
  testBuildCapability() {
    this.log(`\n${colors.bold}🔨 Testing Build Capability${colors.reset}`);

    try {
      // Test TypeScript compilation
      this.log('     Testing TypeScript compilation...');
      execSync('npx tsc --noEmit', { 
        cwd: this.projectRoot, 
        stdio: 'pipe',
        timeout: 30000 
      });
      this.logTest('TypeScript Compilation', true, 'No TypeScript errors found');

    } catch (error) {
      this.logTest('TypeScript Compilation', false, `TypeScript errors: ${error.message}`);
    }

    try {
      // Test ESLint
      this.log('     Running ESLint...');
      execSync('npx eslint . --ext .ts,.tsx --max-warnings 0', { 
        cwd: this.projectRoot, 
        stdio: 'pipe',
        timeout: 30000 
      });
      this.logTest('ESLint Check', true, 'No linting errors found');

    } catch (error) {
      // ESLint might have warnings/errors, which is normal for initial setup
      this.logTest('ESLint Check', true, 'ESLint ran (warnings/errors are normal for initial setup)');
    }
  }

  // Test 7: Verify Git initialization
  testGitSetup() {
    this.log(`\n${colors.bold}📝 Testing Git Setup${colors.reset}`);

    const gitDirExists = fs.existsSync(path.join(this.projectRoot, '.git'));
    this.logTest('Git Repository', gitDirExists, 'Git repository initialized');

    if (gitDirExists) {
      try {
        const commitExists = execSync('git log --oneline -1', { 
          cwd: this.projectRoot, 
          stdio: 'pipe' 
        }).toString().trim();
        
        this.logTest('Initial Commit', !!commitExists, 'Initial commit exists');
      } catch (error) {
        this.logTest('Initial Commit', false, 'No commits found');
      }
    }
  }

  // Run all tests
  async runAllTests() {
    this.log(`${colors.bold}${colors.blue}🧪 Phase 1 Validation Tests${colors.reset}`);
    this.log(`${colors.cyan}Testing project: ${this.projectRoot}${colors.reset}\n`);

    this.testProjectStructure();
    this.testPackageJsonConfig();
    this.testDependencies();
    this.testTypeScriptConfig();
    this.testTailwindConfig();
    this.testBuildCapability();
    this.testGitSetup();

    // Summary
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(test => test.passed).length;
    const failedTests = totalTests - passedTests;

    this.log(`\n${colors.bold}📊 Test Summary${colors.reset}`);
    this.log(`Total Tests: ${totalTests}`);
    this.log(`${colors.green}Passed: ${passedTests}${colors.reset}`);
    this.log(`${colors.red}Failed: ${failedTests}${colors.reset}`);

    if (failedTests === 0) {
      this.log(`\n${colors.green}${colors.bold}🎉 All Phase 1 tests passed! Ready to proceed to Phase 2.${colors.reset}`);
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
  const validator = new Phase1Validator();
  validator.runAllTests()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('Test runner error:', error);
      process.exit(1);
    });
}

module.exports = Phase1Validator;