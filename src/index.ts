#!/usr/bin/env node

import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {CallToolRequestSchema, ListToolsRequestSchema, ErrorCode, McpError} from '@modelcontextprotocol/sdk/types.js';
import mysql from 'mysql2/promise';
import {z} from 'zod';

const QueryParamsSchema = z.object({
  query: z.string().describe('SQL query to execute'),
});

const ConnectionParamsSchema = z.object({
  host: z.string().describe('MySQL host address'),
  port: z.number().optional().default(3306).describe('MySQL port'),
  user: z.string().describe('MySQL username'),
  password: z.string().describe('MySQL password'),
  database: z.string().describe('MySQL database name'),
});

class MySQLMCPServer {
  private server: Server;
  private connection: mysql.Connection | null = null;
  private connectionConfig: mysql.ConnectionOptions | null = null;

  constructor() {
    this.server = new Server(
      {
        name: 'mysql-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      },
    );

    this.setupHandlers();
  }

  private setupHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'connect',
          description: 'Connect to a MySQL database',
          inputSchema: {
            type: 'object',
            properties: {
              host: {
                type: 'string',
                description: 'MySQL host address',
              },
              port: {
                type: 'number',
                description: 'MySQL port (default: 3306)',
                default: 3306,
              },
              user: {
                type: 'string',
                description: 'MySQL username',
              },
              password: {
                type: 'string',
                description: 'MySQL password',
              },
              database: {
                type: 'string',
                description: 'MySQL database name',
              },
            },
            required: ['host', 'user', 'password', 'database'],
          },
        },
        {
          name: 'disconnect',
          description: 'Disconnect from the current MySQL database',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'query',
          description: 'Execute a SQL query',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'SQL query to execute',
              },
            },
            required: ['query'],
          },
        },
        {
          name: 'list_tables',
          description: 'List all tables in the current database',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'describe_table',
          description: 'Get the schema of a specific table',
          inputSchema: {
            type: 'object',
            properties: {
              table: {
                type: 'string',
                description: 'Table name to describe',
              },
            },
            required: ['table'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const {name, arguments: args} = request.params;

      try {
        switch (name) {
          case 'connect':
            return await this.handleConnect(args);
          case 'disconnect':
            return await this.handleDisconnect();
          case 'query':
            return await this.handleQuery(args);
          case 'list_tables':
            return await this.handleListTables();
          case 'describe_table':
            return await this.handleDescribeTable(args);
          default:
            throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
      } catch (error) {
        if (error instanceof McpError) {
          throw error;
        }
        throw new McpError(
          ErrorCode.InternalError,
          `Error executing ${name}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    });
  }

  private async handleConnect(args: unknown) {
    const params = ConnectionParamsSchema.parse(args);

    if (this.connection) {
      await this.connection.end();
    }

    this.connectionConfig = {
      host: params.host,
      port: params.port,
      user: params.user,
      password: params.password,
      database: params.database,
    };

    try {
      this.connection = await mysql.createConnection(this.connectionConfig);
      return {
        content: [
          {
            type: 'text',
            text: `Successfully connected to MySQL database '${params.database}' at ${params.host}:${params.port}`,
          },
        ],
      };
    } catch (error) {
      this.connection = null;
      this.connectionConfig = null;
      throw new McpError(
        ErrorCode.InternalError,
        `Failed to connect to MySQL: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async handleDisconnect() {
    if (!this.connection) {
      return {
        content: [
          {
            type: 'text',
            text: 'No active MySQL connection',
          },
        ],
      };
    }

    await this.connection.end();
    this.connection = null;
    this.connectionConfig = null;

    return {
      content: [
        {
          type: 'text',
          text: 'Successfully disconnected from MySQL database',
        },
      ],
    };
  }

  private async ensureConnection() {
    if (!this.connection) {
      throw new McpError(
        ErrorCode.InvalidRequest,
        "No active MySQL connection. Please connect first using the 'connect' tool.",
      );
    }

    try {
      await this.connection.ping();
    } catch (error) {
      if (this.connectionConfig) {
        try {
          this.connection = await mysql.createConnection(this.connectionConfig);
        } catch (reconnectError) {
          this.connection = null;
          throw new McpError(ErrorCode.InternalError, 'Lost connection to MySQL and failed to reconnect');
        }
      } else {
        throw new McpError(ErrorCode.InternalError, 'Lost connection to MySQL');
      }
    }
  }

  private async handleQuery(args: unknown) {
    await this.ensureConnection();
    const params = QueryParamsSchema.parse(args);

    try {
      const [rows, fields] = await this.connection!.execute(params.query);

      let resultText = '';

      if (Array.isArray(rows)) {
        if (rows.length === 0) {
          resultText = 'Query executed successfully. No rows returned.';
        } else {
          resultText = `Query returned ${rows.length} row(s):\n\n`;
          resultText += JSON.stringify(rows, null, 2);
        }
      } else {
        resultText = `Query executed successfully. Affected rows: ${(rows as any).affectedRows || 0}`;
      }

      return {
        content: [
          {
            type: 'text',
            text: resultText,
          },
        ],
      };
    } catch (error) {
      throw new McpError(
        ErrorCode.InternalError,
        `Query failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async handleListTables() {
    await this.ensureConnection();

    try {
      const [rows] = await this.connection!.execute('SHOW TABLES');

      if (!Array.isArray(rows) || rows.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: 'No tables found in the database',
            },
          ],
        };
      }

      const tables = rows.map((row: any) => Object.values(row)[0]);

      return {
        content: [
          {
            type: 'text',
            text: `Tables in database:\n${tables.map((t) => `- ${t}`).join('\n')}`,
          },
        ],
      };
    } catch (error) {
      throw new McpError(
        ErrorCode.InternalError,
        `Failed to list tables: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async handleDescribeTable(args: unknown) {
    await this.ensureConnection();

    const {table} = z
      .object({
        table: z.string(),
      })
      .parse(args);

    try {
      const [rows] = await this.connection!.execute(`DESCRIBE ${table}`);

      if (!Array.isArray(rows) || rows.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: `Table '${table}' not found or has no columns`,
            },
          ],
        };
      }

      let description = `Schema for table '${table}':\n\n`;
      description += 'Column | Type | Null | Key | Default | Extra\n';
      description += '-------|------|------|-----|---------|-------\n';

      for (const row of rows as any[]) {
        description += `${row.Field} | ${row.Type} | ${row.Null} | ${row.Key || '-'} | ${row.Default || '-'} | ${row.Extra || '-'}\n`;
      }

      return {
        content: [
          {
            type: 'text',
            text: description,
          },
        ],
      };
    } catch (error) {
      throw new McpError(
        ErrorCode.InternalError,
        `Failed to describe table: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('MySQL MCP server running on stdio');
  }
}

const server = new MySQLMCPServer();
server.run().catch(console.error);
