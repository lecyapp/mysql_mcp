import { spawn } from 'child_process';
import { createInterface } from 'readline';

// Simple MCP client for testing
class MCPTestClient {
  constructor() {
    this.process = null;
    this.messageId = 0;
  }

  async start() {
    console.log('Starting MCP server...');
    this.process = spawn('node', ['dist/index.js'], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    this.process.stderr.on('data', (data) => {
      const msg = data.toString();
      if (msg.includes('MySQL MCP server running')) {
        console.log('✓ MCP server started successfully');
      }
    });

    // Initialize connection
    await this.sendRequest('initialize', {
      protocolVersion: '1.0.0',
      capabilities: {}
    });
  }

  async sendRequest(method, params = {}) {
    const message = {
      jsonrpc: '2.0',
      id: ++this.messageId,
      method,
      params
    };

    const json = JSON.stringify(message);
    this.process.stdin.write(`Content-Length: ${json.length}\r\n\r\n${json}`);

    return new Promise((resolve) => {
      const rl = createInterface({
        input: this.process.stdout,
        crlfDelay: Infinity
      });

      rl.on('line', (line) => {
        if (line.startsWith('{')) {
          try {
            const response = JSON.parse(line);
            console.log('\nResponse:', JSON.stringify(response, null, 2));
            rl.close();
            resolve(response);
          } catch (e) {
            // Continue reading
          }
        }
      });
    });
  }

  async testTools() {
    console.log('\n=== Testing MCP Server Tools ===\n');

    // List available tools
    console.log('1. Listing available tools...');
    await this.sendRequest('tools/list');

    // Connect to database
    console.log('\n2. Connecting to database...');
    await this.sendRequest('tools/call', {
      name: 'connect',
      arguments: {
        host: '127.0.0.1',
        port: 3306,
        user: 'root',
        password: 'root',
        database: 'database_name'
      }
    });

    // List tables
    console.log('\n3. Listing tables...');
    await this.sendRequest('tools/call', {
      name: 'list_tables',
      arguments: {}
    });

    // Execute a query
    console.log('\n4. Executing test query...');
    await this.sendRequest('tools/call', {
      name: 'query',
      arguments: {
        query: 'SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = "database_name"'
      }
    });

    // Describe a table (using first table found)
    console.log('\n5. Describing table "address"...');
    await this.sendRequest('tools/call', {
      name: 'describe_table',
      arguments: {
        table: 'address'
      }
    });

    // Disconnect
    console.log('\n6. Disconnecting...');
    await this.sendRequest('tools/call', {
      name: 'disconnect',
      arguments: {}
    });
  }

  stop() {
    if (this.process) {
      this.process.kill();
      console.log('\n✓ MCP server stopped');
    }
  }
}

async function main() {
  const client = new MCPTestClient();
  
  try {
    await client.start();
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait for server to be ready
    await client.testTools();
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    client.stop();
  }
}

main();