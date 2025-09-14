# MySQL MCP Server

A Model Context Protocol (MCP) server that allows Claude to interact with MySQL databases.

## Features

- Connect to MySQL databases with custom host/port/username/password/database
- Execute SQL queries
- List tables in the database
- Describe table schemas
- Automatic reconnection on connection loss

## Installation

```bash
pnpm install
pnpm run build
```

## Usage

### Setting up in Claude Desktop

1. Edit your Claude Desktop configuration file:
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
   - Linux: `~/.config/Claude/claude_desktop_config.json`

2. Add the MySQL MCP server to your configuration:

```json
{
  "mcpServers": {
    "mysql": {
      "command": "node",
      "args": ["/path/to/mcp/dist/index.js"]
    }
  }
}
```

3. Restart Claude Desktop

### Using the MySQL MCP Server

Once configured, Claude can interact with MySQL databases using the following tools:

#### 1. Connect to a Database

```
Use the 'connect' tool with:
- host: MySQL server address (e.g., "localhost" or "192.168.1.100")
- port: MySQL port (default: 3306)
- user: Your MySQL username
- password: Your MySQL password
- database: The database name to connect to
```

#### 2. Execute Queries

```
Use the 'query' tool to run any SQL query:
- SELECT * FROM users
- INSERT INTO products (name, price) VALUES ('Widget', 9.99)
- UPDATE orders SET status = 'shipped' WHERE id = 123
- DELETE FROM logs WHERE created_at < '2024-01-01'
```

#### 3. List Tables

```
Use the 'list_tables' tool to see all tables in the current database
```

#### 4. Describe Table Schema

```
Use the 'describe_table' tool with a table name to see its structure
```

#### 5. Disconnect

```
Use the 'disconnect' tool to close the current connection
```

## Security Notes

- Database credentials are passed at connection time
- The server maintains the connection for the duration of the session
- Always use appropriate security measures for production databases
- Consider using read-only database users when possible

## Development

```bash
# Build the TypeScript code
pnpm run build

# Run in development mode
pnpm run dev

# Start the server
pnpm start
```

## Requirements

- Node.js 18 or higher
- MySQL 5.7 or higher (or compatible like MariaDB)

## License

MIT

