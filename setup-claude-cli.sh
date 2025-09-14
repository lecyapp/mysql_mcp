#!/bin/bash

echo "Setting up MySQL MCP for Claude CLI"
echo "===================================="

# Find Claude CLI config location
if [[ "$OSTYPE" == "darwin"* ]]; then
    CONFIG_DIR="$HOME/Library/Application Support/Claude"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    CONFIG_DIR="$HOME/.config/claude"
else
    CONFIG_DIR="$APPDATA/Claude"
fi

CONFIG_FILE="$CONFIG_DIR/claude_code_config.json"

echo "Config location: $CONFIG_FILE"

# Create config directory if it doesn't exist
mkdir -p "$CONFIG_DIR"

# Check if config file exists
if [ -f "$CONFIG_FILE" ]; then
    echo "Existing config found. Please manually add the MySQL MCP server to your config:"
else
    echo "Creating new config file..."
    cat > "$CONFIG_FILE" << EOF
{
  "mcpServers": {
    "mysql": {
      "command": "node",
      "args": ["$(pwd)/dist/index.js"]
    }
  }
}
EOF
    echo "Config created!"
fi

echo ""
echo "To add MySQL MCP to your Claude CLI config, add this to $CONFIG_FILE:"
echo ""
echo '{
  "mcpServers": {
    "mysql": {
      "command": "node",
      "args": ["'$(pwd)'/dist/index.js"]
    }
  }
}'
echo ""
echo "Then restart your Claude CLI session."
echo ""
echo "Usage in Claude CLI:"
echo "  1. Use 'connect' tool with host, port, user, password, database"
echo "  2. Use 'query' tool to execute SQL queries"
echo "  3. Use 'list_tables' to see all tables"
echo "  4. Use 'describe_table' to see table schema"
echo "  5. Use 'disconnect' when done"