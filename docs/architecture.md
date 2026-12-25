# Architecture

## Overview

`bookstack-mcp` is a small stdio MCP server built on `@johannes.latzel/llm-chat-mcp`, `@johannes.latzel/llm-chat-tool`, and `@johannes.latzel/llm-chat-bookstack`. The BookStack REST client comes from `@johannes.latzel/bookstack-client` through the tool package; this repo owns only the stdio transport, configuration, and REPL. HTTP is provided externally by `supergateway --stateful`, which starts one stdio child per MCP session.

## Composition

`src/index.ts` exports `main(mode)`, and each bin selects one mode:

1. Creates the config directory and a default file when they are missing, then loads `~/.config/bookstack-mcp/config.json` or `BOOKSTACK_MCP_CONFIG`.
2. Creates a `BookstackClient` from `@johannes.latzel/bookstack-client` with a `BookstackClientConfiguration`.
3. Creates a `BookstackToolConfiguration` from the `bookstackTools` section.
4. Registers `BookstackReadToolPackage` and `BookstackWriteToolPackage` from the same package.
5. Starts the selected mode.

| Bin                     | Mode      | Behavior                                                                 |
| ----------------------- | --------- | ------------------------------------------------------------------------ |
| `bookstack-mcp`         | `stdio`   | `StdioMcpServer` on stdin/stdout                                         |
| `bookstack-mcp-console` | `console` | REPL for config, inspection, and connection testing; no network listener |

The stdio mode writes protocol data to stdout and logs to stderr. The read and write tool packages are registered directly on `StdioMcpServer`. The stdio mode exits with status `1` when the base URL or a token is missing. The console mode loads `.env` from the working directory; the stdio mode does not.

## HTTP Deployment

The package does not open a network port. To connect an HTTP MCP client, run `supergateway --stateful` with `--stdio "npx -y @johannes.latzel/bookstack-mcp"`, `--outputTransport streamableHttp`, and a port. With `--stateful`, supergateway spawns one `bookstack-mcp` child per session and cleans up the child when the session ends.

## Tool Packages

The server registers `BookstackReadToolPackage` and `BookstackWriteToolPackage` from [`@johannes.latzel/llm-chat-bookstack`](https://johanneslatzel.github.io/llm-chat-bookstack/). Both take `(client, toolConfig)` and share one client and one mutable tool config within the stdio process. Console changes persist to the config file and take effect the next time the stdio server starts. `maxExportChars` is configurable through the config file and environment.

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

The config file has three sections: `mcp` for server settings, `bookstack` for the client connection, and `bookstackTools` for tool-level settings. The `mcp` section contains `name`, `version`, and the `disabled` tool denylist; HTTP port and server lifecycle settings are not part of this package. Copy `bookstack-mcp.config.example.json` and see [Environment Variables](env.md) for the fields and defaults.

A legacy `maxChars` field inside the `bookstack` section is migrated to `bookstackTools` on load.

## REPL

The console exposes three command groups. `mcp` shows the server configuration and sets `name` and `version`. `tool` shows, enables and disables registered tools. `bookstack` shows the connection, tests it with `bookstack test`, and sets the URL, token, timeout, retry, concurrency and character limits. `bookstack show` masks the token, and every change is persisted immediately.

## Development Stack

The local BookStack fixture lives under `dev/` and is not part of the published package. See [Development](development.md) for setup, login, API token creation, and local MCP wiring.

## Security Notes

- The BookStack API token inherits the token user's permissions.
- The development nginx proxy forwards all paths to BookStack; it does not expose MariaDB or the MCP server.
- `bookstack-mcp` itself opens no network port and has no authentication layer. When exposing it through supergateway, bind the bridge to localhost or put it behind a trusted proxy and configure authentication as needed.
- Do not commit `.env` or a config file that holds tokens.
