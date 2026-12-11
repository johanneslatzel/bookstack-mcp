# Architecture

## Overview

`bookstack-mcp` is a small stdio and HTTP MCP server built on `@johannes.latzel/llm-chat-mcp`, `@johannes.latzel/llm-chat-tool`, and `@johannes.latzel/llm-chat-bookstack`. The BookStack REST client comes from `@johannes.latzel/bookstack-client` through the tool package; this repo owns only the transports, configuration, and REPL.

## Composition

`src/index.ts` exports `main(mode)`, and each bin selects one mode:

1. Creates the config directory and a default file when they are missing, then loads `~/.config/bookstack-mcp/config.json` or `BOOKSTACK_MCP_CONFIG`.
2. Creates a `BookstackClient` from `@johannes.latzel/bookstack-client` with a `BookstackClientConfiguration`.
3. Creates a `BookstackToolConfiguration` from the `bookstackTools` section.
4. Registers `BookstackReadToolPackage` and `BookstackWriteToolPackage` from the same package.
5. Starts the selected transport.

| Bin                     | Mode      | Behavior                                                               |
| ----------------------- | --------- | ---------------------------------------------------------------------- |
| `bookstack-mcp`         | `stdio`   | `StdioMcpServer` on stdin/stdout                                       |
| `bookstack-mcp-http`    | `http`    | `HttpMcpServer` on `mcp.port`, no REPL                                 |
| `bookstack-mcp-console` | `console` | `HttpMcpServer` plus the REPL, auto-start when `mcp.autoStart` is true |

The stdio mode writes protocol data to stdout and logs to stderr. `McpServerState` owns the `HttpMcpServer`; stdio mode registers tools directly on `StdioMcpServer`. The stdio and HTTP modes exit with status `1` when the base URL or a token is missing. The console mode loads `.env` from the working directory; the other modes do not.

## Tool Packages

The server registers `BookstackReadToolPackage` and `BookstackWriteToolPackage` from [`@johannes.latzel/llm-chat-bookstack`](https://johanneslatzel.github.io/llm-chat-bookstack/). Both take `(client, toolConfig)` and share one client and one mutable tool config, so a REPL change to `maxChars` applies to later calls without rebuilding the server. `maxExportChars` is configurable through the config file and environment.

The tool set, parameters, and output control are documented in the package, not here: [API Reference](https://johanneslatzel.github.io/llm-chat-bookstack/api-reference/).

## BookStack Client

The client from `@johannes.latzel/bookstack-client`:

- sends `Authorization: Token <tokenId>:<tokenSecret>`
- accepts a base URL at the site root or already ending in `/api`
- retries HTTP 429 with `Retry-After` or exponential backoff, up to `maxRetries`
- uses `AbortSignal.timeout` for request timeouts
- caches the book list, page list, and page details with request coalescing, a TTL, and a page-detail bound
- clears those caches when the connection target or cache settings change and after create, update, or delete
- returns `{ data: Buffer, contentType }` for `pdf` and `zip` exports

Supported endpoints are the verified BookStack routes: `/api/system`, `/api/search`, `/api/search/book/{id}`, `/api/search/chapter/{id}`, CRUD on `/api/books`, `/api/chapters`, `/api/pages`, `/api/shelves`, and book/chapter/page exports. Page tools use the page detail fields `html` (rendered), `raw_html` (stored editor source), `markdown` (Markdown pages only), `editor`, `updated_at`, and `revision_count`.

## Configuration

The config file has three sections: `mcp` for server settings, `bookstack` for the client connection, and `bookstackTools` for tool-level settings. Copy `bookstack-mcp.config.example.json` and see [Environment Variables](env.md) for the fields and defaults.

A legacy `maxChars` field inside the `bookstack` section is migrated to `bookstackTools` on load.

## REPL

The console exposes three command groups. `mcp` starts, stops and shows the server and sets `name`, `version`, `port` and `auto-start`. `tool` shows, enables and disables registered tools. `bookstack` shows the connection, tests it with `bookstack test`, and sets the URL, token, timeout, retry, concurrency and character limits. `bookstack show` masks the token, and every change is persisted immediately.

## Development Stack

The local BookStack fixture lives under `dev/` and is not part of the published package. See [Development](development.md) for setup, login, API token creation, and local MCP wiring.

## Security Notes

- The BookStack API token inherits the token user's permissions.
- The development nginx proxy forwards all paths to BookStack; it does not expose MariaDB or the MCP server.
- `bookstack-mcp` itself has no authentication layer. Bind the HTTP modes to localhost or put them behind a trusted proxy if needed. The stdio mode opens no network port.
- Do not commit `.env` or a config file that holds tokens.
