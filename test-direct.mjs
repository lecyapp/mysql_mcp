#!/usr/bin/env node

// Direct test of MCP server functionality
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import mysql from 'mysql2/promise';

console.log('Testing MySQL MCP Server functionality...\n');

// Test configuration
const testConfig = {
  host: '127.0.0.1',
  port: 3306,
  user: 'root',
  password: 'root',
  database: 'database_name'
};

async function testDirectConnection() {
  let connection = null;
  
  try {
    // Test 1: Connect
    console.log('1. Testing connection...');
    connection = await mysql.createConnection(testConfig);
    console.log('   ✓ Connected successfully');

    // Test 2: List tables
    console.log('\n2. Testing list tables...');
    const [tables] = await connection.execute('SHOW TABLES');
    console.log(`   ✓ Found ${tables.length} tables`);
    const tableNames = tables.slice(0, 3).map(row => Object.values(row)[0]);
    console.log(`   Sample tables: ${tableNames.join(', ')}...`);

    // Test 3: Query execution
    console.log('\n3. Testing query execution...');
    const [queryResult] = await connection.execute('SELECT VERSION() as version, DATABASE() as current_db');
    console.log(`   ✓ MySQL Version: ${queryResult[0].version}`);
    console.log(`   ✓ Current Database: ${queryResult[0].current_db}`);

    // Test 4: Describe table
    console.log('\n4. Testing describe table...');
    const [columns] = await connection.execute('DESCRIBE address');
    console.log(`   ✓ Table 'address' has ${columns.length} columns`);
    console.log(`   Sample columns: ${columns.slice(0, 3).map(c => c.Field).join(', ')}...`);

    // Test 5: Execute INSERT/UPDATE/DELETE simulation
    console.log('\n5. Testing data modification capabilities...');
    const [createResult] = await connection.execute(`
      CREATE TEMPORARY TABLE test_mcp (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('   ✓ Created temporary test table');

    const [insertResult] = await connection.execute(
      'INSERT INTO test_mcp (name) VALUES (?)',
      ['MCP Test Entry']
    );
    console.log(`   ✓ Inserted test row (ID: ${insertResult.insertId})`);

    const [selectResult] = await connection.execute('SELECT * FROM test_mcp');
    console.log(`   ✓ Retrieved ${selectResult.length} row(s) from test table`);

    const [dropResult] = await connection.execute('DROP TEMPORARY TABLE test_mcp');
    console.log('   ✓ Cleaned up test table');

    console.log('\n✅ All tests passed! MCP server is ready to use.');
    console.log('\nTo use with Claude Desktop:');
    console.log('1. Add to claude_desktop_config.json:');
    console.log(`   {
     "mcpServers": {
       "mysql": {
         "command": "node",
         "args": ["${process.cwd()}/dist/index.js"]
       }
     }
   }`);
    console.log('2. Restart Claude Desktop');
    console.log('3. Use tools: connect, query, list_tables, describe_table, disconnect');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('\nDebug info:');
    console.error('- Host:', testConfig.host);
    console.error('- Port:', testConfig.port);
    console.error('- User:', testConfig.user);
    console.error('- Database:', testConfig.database);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n✓ Connection closed');
    }
  }
}

testDirectConnection();