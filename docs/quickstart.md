# Quick Start

## Install

```bash
npm install @johannes.latzel/bookstack-mcp
```

## 1. Configure Credentials

Set `BOOKSTACK_URL`, `BOOKSTACK_TOKEN_ID`, and `BOOKSTACK_TOKEN_SECRET`. The values can also live in `~/.config/bookstack-mcp/config.json`, which the server creates on first start.

The base URL is required; an empty value makes requests fail with `BookStack base URL is not configured`. The token user's role needs **Access System API**.

## 2. OpenCode (stdio)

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

### Multiple instances

Each OpenCode server entry can use its own config file and tool set. Set `BOOKSTACK_MCP_CONFIG` per entry and use an absolute path: OpenCode passes the value through without expanding `~`.

```json
{
    "mcp": {
        "servers": {
            "bookstack-read": {
                "type": "local",
                "command": ["npx", "-y", "@johannes.latzel/bookstack-mcp"],
                "environment": {
                    "BOOKSTACK_MCP_CONFIG": "/home/you/.config/bookstack-mcp/read.json"
                }
            },
            "bookstack-write": {
                "type": "local",
                "command": ["npx", "-y", "@johannes.latzel/bookstack-mcp"],
                "environment": {
                    "BOOKSTACK_MCP_CONFIG": "/home/you/.config/bookstack-mcp/write.json"
                }
            }
        }
    }
}
```

Create the config files before starting OpenCode. A read-only instance can disable every write tool:

```json
{
    "mcp": {
        "name": "bookstack-read",
        "disabled": [
            "bookstack_create",
            "bookstack_update",
            "bookstack_delete",
            "bookstack_move",
            "bookstack_page_edit",
            "bookstack_page_append",
            "bookstack_shelf_add_books",
            "bookstack_shelf_remove_books",
            "bookstack_shelf_order_books"
        ]
    },
    "bookstack": {
        "baseUrl": "https://bookstack.example.com",
        "tokenId": "...",
        "tokenSecret": "..."
    },
    "bookstackTools": {
        "maxChars": 20000,
        "maxExportChars": 3000000
    }
}
```

The write instance uses the same shape with a different `mcp.name` and `"disabled": []`. `mcp.disabled` is a denylist; unknown names are harmless, so the list can include tools from newer package versions. Environment variables override config-file values, so if the instances target different BookStack servers, set `BOOKSTACK_URL` and the token variables per entry or avoid global `BOOKSTACK_*` values. Tool gating is not a security boundary; use a read-only BookStack token for the read-only instance. Each stdio instance is independent and does not need a port; each supergateway bridge needs its own `--port`.

## 3. HTTP via supergateway

`bookstack-mcp` is stdio-only. To serve streamable HTTP, run it behind `supergateway --stateful`, which spawns one BookStack MCP child per MCP session:

```bash
npx -y supergateway \
  --stdio "npx -y @johannes.latzel/bookstack-mcp" \
  --outputTransport streamableHttp \
  --stateful \
  --port 8095
```

Point the MCP client at `http://localhost:8095/mcp`. Add `--host 127.0.0.1` to accept local connections only; otherwise configure supergateway authentication or put the bridge behind a trusted proxy. The bridge provides the HTTP endpoint; `bookstack-mcp` itself opens no network port.

## 4. Console

The console provides configuration and inspection commands without starting an MCP transport or HTTP listener:

```bash
npm exec --yes --package=@johannes.latzel/bookstack-mcp -- bookstack-mcp-console
```

Use `bookstack test` to test the configured connection, `bookstack show` to inspect the connection settings, `tool show` to list tools, `tool enable` / `tool disable` to edit the denylist, and `mcp show` / `mcp name` / `mcp version` to inspect or edit MCP metadata. The console loads `.env` from the current working directory.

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
- **Port conflict**: change the `--port` passed to supergateway.

## Full API

See [Tools](api-reference.md) for the package pointer and the [llm-chat-bookstack API Reference](https://johanneslatzel.github.io/llm-chat-bookstack/api-reference/) for tool names, parameters and output control.
