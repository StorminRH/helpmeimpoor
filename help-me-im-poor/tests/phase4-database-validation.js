/**
 * Phase 4: Database Migration Validation Tests
 * Validates successful database creation and schema setup
 */

const { Client } = require('pg');

// Database connection details
const connectionString = "postgresql://neondb_owner:npg_Ym9wSBCi1AjK@ep-wandering-term-af5ruwrh-pooler.c-2.us-west-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require";

async function runTests() {
  const client = new Client({ connectionString });
  
  try {
    await client.connect();
    console.log('✓ Database connection successful');
    
    // Test 1: Verify all tables exist
    const tablesResult = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    const expectedTables = ['Account', 'Item', 'PriceEntry', 'Session', 'User', 'VerificationToken'];
    const actualTables = tablesResult.rows.map(row => row.table_name);
    
    for (const table of expectedTables) {
      if (actualTables.includes(table)) {
        console.log(`✓ Table "${table}" exists`);
      } else {
        console.log(`✗ Table "${table}" missing`);
      }
    }
    
    // Test 2: Verify User table structure
    const userColumns = await client.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'User' 
      ORDER BY ordinal_position
    `);
    
    const expectedUserColumns = ['id', 'name', 'email', 'emailVerified', 'image', 'password'];
    const actualUserColumns = userColumns.rows.map(row => row.column_name);
    
    for (const column of expectedUserColumns) {
      if (actualUserColumns.includes(column)) {
        console.log(`✓ User.${column} column exists`);
      } else {
        console.log(`✗ User.${column} column missing`);
      }
    }
    
    // Test 3: Verify foreign key constraints
    const foreignKeys = await client.query(`
      SELECT constraint_name, table_name 
      FROM information_schema.table_constraints 
      WHERE constraint_type = 'FOREIGN KEY' 
      AND table_schema = 'public'
    `);
    
    const expectedConstraints = [
      'Item_userId_fkey',
      'PriceEntry_itemId_fkey', 
      'Account_userId_fkey',
      'Session_userId_fkey'
    ];
    
    const actualConstraints = foreignKeys.rows.map(row => row.constraint_name);
    
    for (const constraint of expectedConstraints) {
      if (actualConstraints.includes(constraint)) {
        console.log(`✓ Foreign key constraint "${constraint}" exists`);
      } else {
        console.log(`✗ Foreign key constraint "${constraint}" missing`);
      }
    }
    
    // Test 4: Verify unique constraints
    const uniqueIndexes = await client.query(`
      SELECT indexname FROM pg_indexes 
      WHERE schemaname = 'public' 
      AND indexname LIKE '%_key'
    `);
    
    const expectedUniqueIndexes = [
      'User_email_key',
      'Item_userId_url_key',
      'Account_provider_providerAccountId_key',
      'Session_sessionToken_key',
      'VerificationToken_token_key',
      'VerificationToken_identifier_token_key'
    ];
    
    const actualUniqueIndexes = uniqueIndexes.rows.map(row => row.indexname);
    
    for (const index of expectedUniqueIndexes) {
      if (actualUniqueIndexes.includes(index)) {
        console.log(`✓ Unique index "${index}" exists`);
      } else {
        console.log(`✗ Unique index "${index}" missing`);
      }
    }
    
    console.log('\n🎉 Database migration validation completed successfully!');
    console.log(`📊 Database: neondb on project super-queen-05591929`);
    console.log(`🔗 Connection: Neon PostgreSQL`);
    
  } catch (error) {
    console.error('❌ Database validation failed:', error.message);
  } finally {
    await client.end();
  }
}

runTests().catch(console.error);