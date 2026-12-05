# Quick Start

## 1. Configure Credentials

Set `BOOKSTACK_URL`, `BOOKSTACK_TOKEN_ID`, and `BOOKSTACK_TOKEN_SECRET`. The values can also live in `~/.config/bookstack-mcp/config.json`, which the server creates on first start.

The base URL is required; an empty value makes requests fail with `BookStack base URL is not configured`. The token user's role needs **Access System API**.

## 2. opencode (stdio)

Add the server to `opencode.json`:

```json
{
    "mcp": {
        "servers": {
            "bookstack": {
                "type": "local",
                "command": ["npx", "-y", "@johannes.latzel/bookstack-mcp"],
                "environment": {
                    "BOOKSTACK_URL": "{env:BOOKSTACK_URL}",
                    "BOOKSTACK_TOKEN_ID": "{env:BOOKSTACK_TOKEN_ID}",
                    "BOOKSTACK_TOKEN_SECRET": "{env:BOOKSTACK_TOKEN_SECRET}"
                }
            }
        }
    }
}
```

For the shared opencode service, set the variables before starting it:

```bash
opencode service set env BOOKSTACK_URL 'https://bookstack.example.com'
opencode service set env BOOKSTACK_TOKEN_ID 'your-token-id'
opencode service set env BOOKSTACK_TOKEN_SECRET 'your-token-secret'
opencode service start
```

The environment overrides values from the config file. Set `BOOKSTACK_MCP_CONFIG` to use another config file.

## 3. HTTP

Run the HTTP server:

```bash
npm exec --yes --package=@johannes.latzel/bookstack-mcp -- bookstack-mcp-http
```

Point the MCP client at `http://localhost:8095/mcp`. Set `BOOKSTACK_MCP_PORT` to use another port. The server exposes streamable HTTP and does not provide OAuth.

## Other Clients

Run the stdio server with:

```bash
npx -y @johannes.latzel/bookstack-mcp
```

## Development

See [Development](development.md) for repository setup, the local BookStack fixture, and the development entry points.

## Troubleshooting

- **Empty base URL**: set `BOOKSTACK_URL` or `bookstack.baseUrl`.
- **401/403**: check the token and the user role's `Access System API` permission.
- **Connection refused**: check that BookStack is reachable from the host running the MCP server.
- **Port conflict**: change `BOOKSTACK_MCP_PORT`.
