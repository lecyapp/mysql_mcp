import mysql from 'mysql2/promise';

async function testConnection() {
  const config = {
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: 'root',
    database: 'database',
  };

  console.log('Testing MySQL connection...');
  console.log('Config:', {...config, password: '***'});

  try {
    const connection = await mysql.createConnection(config);
    console.log('✓ Successfully connected to MySQL database');

    // Test listing tables
    const [tables] = await connection.execute('SHOW TABLES');
    console.log(`✓ Found ${tables.length} tables in database`);

    if (tables.length > 0) {
      console.log('Tables:');
      tables.slice(0, 5).forEach((row) => {
        console.log(`  - ${Object.values(row)[0]}`);
      });
      if (tables.length > 5) {
        console.log(`  ... and ${tables.length - 5} more`);
      }
    }

    // Test a simple query
    const [result] = await connection.execute('SELECT 1 as test');
    console.log('✓ Test query executed successfully');

    await connection.end();
    console.log('✓ Connection closed successfully');
    console.log('\nMCP server should work correctly with this database!');
  } catch (error) {
    console.error('✗ Connection failed:', error.message);
    console.error('\nPlease check:');
    console.error('1. MySQL server is running on 127.0.0.1:3306');
    console.error('2. Username/password are correct');
    console.error('3. Database "database_name" exists');
  }
}

testConnection();

