<a id="readme-top"></a>

<h1 align="center">@johannes.latzel/bookstack-mcp</h1>

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![NPM](https://nodei.co/npm/@johannes.latzel/bookstack-mcp.svg?style=shields&data=n,v,u,d,s)](https://www.npmjs.com/package/@johannes.latzel/bookstack-mcp)
[![version](https://img.shields.io/github/package-json/v/johanneslatzel/bookstack-mcp)](https://github.com/johanneslatzel/bookstack-mcp/releases)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/node/v/@johannes.latzel/bookstack-mcp.svg)](https://www.npmjs.com/package/@johannes.latzel/bookstack-mcp)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](https://github.com/johanneslatzel/bookstack-mcp/pulls)
[![Feedback Welcome](https://img.shields.io/badge/feedback-welcome-brightgreen)](https://github.com/johanneslatzel/bookstack-mcp/discussions)
[![codecov](https://codecov.io/gh/johanneslatzel/bookstack-mcp/graph/badge.svg)](https://codecov.io/gh/johanneslatzel/bookstack-mcp)
[![CI](https://github.com/johanneslatzel/bookstack-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/johanneslatzel/bookstack-mcp/actions/workflows/ci.yml)
[![Socket Badge](https://badge.socket.dev/npm/package/@johannes.latzel/bookstack-mcp/latest)](https://socket.dev/npm/package/@johannes.latzel/bookstack-mcp)
[![AI Assisted Yes](https://img.shields.io/badge/AI%20Assisted-Yes-green)](https://github.com/mefengl/made-by-ai)

<p align="center">
stdio MCP server for BookStack read and write tools with an interactive configuration console.
</p>

<p align="center">
<a href="https://www.npmjs.com/package/@johannes.latzel/bookstack-mcp">npm</a>
&middot;
<a href="https://github.com/johanneslatzel/bookstack-mcp">GitHub</a>
&middot;
<a href="https://johanneslatzel.github.io/bookstack-mcp/">Docs</a>
&middot;
<a href="#quick-start">Quick start</a>
&middot;
<a href="https://github.com/johanneslatzel/bookstack-mcp/issues">Issues</a>
&middot;
<a href="https://github.com/johanneslatzel/bookstack-mcp/releases">Releases</a>
</p>

<details>
<summary>Table of Contents</summary>

- [When to Use bookstack-mcp](#when-to-use-bookstack-mcp)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Packages](#packages)
- [Installation](#installation)
- [Quick Start](#quick-start)
    - [Configure credentials](#configure-credentials)
    - [Run over stdio with opencode](#run-over-stdio-with-opencode)
    - [Run with other stdio clients](#run-with-other-stdio-clients)
    - [Use the console](#use-the-console)
    - [HTTP Deployment with an External Bridge](#http-deployment-with-an-external-bridge)
    - [Run multiple instances](#run-multiple-instances)
- [Tools](#tools)
    - [Read tools](#read-tools)
    - [Write tools](#write-tools)
    - [Output control](#output-control)
- [Configuration](#configuration)
    - [Config file](#config-file)
    - [Environment variables](#environment-variables)
- [Console Commands](#console-commands)
- [Troubleshooting](#troubleshooting)
- [Support](#support)
- [Documentation](#documentation)
- [Development](#development)
- [Security](#security)
- [Maintainer](#maintainer)
- [License](#license)
- [Contributing](#contributing)
- [Ecosystem](#ecosystem)

</details>

## When to Use bookstack-mcp

Use `bookstack-mcp` when BookStack tools should run in the `llm-chat` ecosystem:

- an `llm-chat` host or another stdio MCP client needs the `@johannes.latzel/llm-chat-bookstack` tool contract;
- the content surface of 7 read and 9 write tools is sufficient;
- configuration, tool denylists, and multiple instances should live in JSON config files;
- HTTP, when needed, should be delegated to an external stdio-to-HTTP bridge, while the console stays listener-free. The package does not ship or maintain an HTTP server.

Other BookStack MCP servers cover different scopes. The summaries below reflect
the linked project READMEs.

- [ttpears/bookstack-mcp](https://github.com/ttpears/bookstack-mcp) ([npm](https://www.npmjs.com/package/bookstack-mcp)) is read-only by default with opt-in write tools, client plugins and extensions, Docker, remote HTTP, and OAuth deployment. Use it for a standalone installation with built-in client integrations or a read-only default.
- [pnocera/bookstack-mcp-server](https://github.com/pnocera/bookstack-mcp-server) ([npm](https://www.npmjs.com/package/bookstack-mcp-server)) exposes 59 tools and 11 resources across books, pages, chapters, shelves, search, users, roles, permissions, attachments, images, recycle bin, audit log, and system info. It requires Bun and defaults to HTTP. Use it for broader API and administration coverage.
- [drbelt27/bookstack-mcp](https://github.com/drbelt27/bookstack-mcp) is a Rust server with optional semantic and hybrid search, multi-user OAuth, and Docker SSE/Streamable HTTP deployment. Use it for semantic search or per-user OAuth deployments.

The unscoped npm package `bookstack-mcp` belongs to ttpears/bookstack-mcp. This
package is `@johannes.latzel/bookstack-mcp`.

`bookstack-mcp` does not expose user, role, permission, attachment, image,
recycle-bin, audit-log, or import tools. Tool gating through `mcp.disabled` is
configuration, not a security boundary.

[Back to top](#readme-top)

## Features

- 7 read tools and 9 write tools from `@johannes.latzel/llm-chat-bookstack`
- search with text previews, list, get, export, chunked page reading, outlines, and recent changes
- create, update, delete, move, exact-match page editing, section-aware page insertion, and shelf ordering
- shared output control with `view`, `fields`, `omit`, `format`, `pretty`, and `max_items`
- output caps through `maxChars` and `maxExportChars`
- stdio-only transport (no HTTP listener) and listener-free configuration console
- credentials from the environment, token files, or the config file
- retry, backoff, timeout, concurrency, and cache controls for the BookStack client
- multiple config files and persisted tool denylists

## Prerequisites

| Requirement  | Value                                                        |
| ------------ | ------------------------------------------------------------ |
| Node.js      | >= 22                                                        |
| Module format | ESM-only (no CommonJS build)                                |
| BookStack    | Reachable instance with an API token whose role has **Access System API** |
| TypeScript   | Not required to run; compiled ESM and `.d.ts` files are included |

## Packages

`bookstack-mcp` is the stdio MCP host for the BookStack tool packages. It owns
the config file, environment overrides, credential checks, console, and
`StdioMcpServer` registration. Tool contracts and REST behavior stay in the
linked packages.

| Package                                                                                       | Description                                                         |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [`@johannes.latzel/llm-chat-bookstack`](https://johanneslatzel.github.io/llm-chat-bookstack/) | BookStack read and write MCP tool packages                          |
| [`@johannes.latzel/bookstack-client`](https://johanneslatzel.github.io/bookstack-client/)     | BookStack REST client used by the tool packages                     |
| [`@johannes.latzel/llm-chat-mcp`](https://johanneslatzel.github.io/llm-chat-mcp/)             | MCP stdio server used by `bookstack-mcp`                            |
| [`@johannes.latzel/llm-chat-tool`](https://johanneslatzel.github.io/llm-chat-tool/)           | Tool, result, and package primitives                               |
| [`@johannes.latzel/env`](https://johanneslatzel.github.io/env/)                               | Typed environment readers used for server settings                  |

## Installation

```bash
npm install @johannes.latzel/bookstack-mcp
```

## Quick Start

### Configure credentials

Set `BOOKSTACK_URL`, `BOOKSTACK_TOKEN_ID`, and `BOOKSTACK_TOKEN_SECRET`:

```bash
export BOOKSTACK_URL='https://bookstack.example.com'
export BOOKSTACK_TOKEN_ID='your-token-id'
export BOOKSTACK_TOKEN_SECRET='your-token-secret'
```

The same values may live in `~/.config/bookstack-mcp/config.json`; a default
file is created on first start. The base URL may be the site root or end in
`/api`; trailing slashes are trimmed. The token user's role needs **Access
System API**, and the token inherits that user's permissions.

Set `BOOKSTACK_TOKEN_ID_FILE` and `BOOKSTACK_TOKEN_SECRET_FILE` to read tokens
from files. Direct token variables take precedence when both are set.

### Run over stdio with opencode

Add the server to an opencode configuration:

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

Set the variables on the shared opencode service:

```bash
opencode service set env BOOKSTACK_URL 'https://bookstack.example.com'
opencode service set env BOOKSTACK_TOKEN_ID 'your-token-id'
opencode service set env BOOKSTACK_TOKEN_SECRET 'your-token-secret'
opencode service start
```

### Run with other stdio clients

Launch the binary directly and pass the same credentials in the process
environment:

```bash
npx -y @johannes.latzel/bookstack-mcp
```

The stdio process writes MCP protocol data to stdout and logs to stderr. It
exits with status `1` when the base URL or a token is missing. Stdio reads the
process environment and config file only; it does not load a project `.env`
file.

### Use the console

The console provides configuration, inspection, and connection test commands
without starting a transport or network listener:

```bash
npm exec --yes --package=@johannes.latzel/bookstack-mcp -- bookstack-mcp-console
```

```text
bookstack show
bookstack test
tool show
mcp show
```

`bookstack test` calls the BookStack system endpoint and prints the server
name and version. `bookstack show` masks token values. The console loads
`.env` from the current working directory and persists changes immediately; a
running stdio server does not reload them.

[Back to top](#readme-top)

### HTTP Deployment with an External Bridge

`bookstack-mcp` opens no network port and does not ship or maintain an HTTP
server. To serve Streamable HTTP, wrap the stdio process with a third-party
stdio-to-HTTP bridge. `supergateway --stateful` is one such bridge and is not a
dependency or maintained component of this package:

```bash
npx -y supergateway \
  --stdio "npx -y @johannes.latzel/bookstack-mcp" \
  --outputTransport streamableHttp \
  --stateful \
  --port 8095
```

The bridge owns the HTTP endpoint, session lifecycle, and any authentication.
With `--stateful`, supergateway starts one `bookstack-mcp` child per MCP
session and terminates it when the session ends. Point the MCP client at
`http://localhost:8095/mcp`. Add `--host 127.0.0.1` to accept local connections
only; otherwise configure the bridge's authentication or place it behind a
trusted proxy.

### Run multiple instances

Set `BOOKSTACK_MCP_CONFIG` per server entry and use an absolute path: OpenCode
passes the value through without expanding `~`. Each config file can have its
own credentials, name, and tool denylist. A read-only instance can disable all
write tools:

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
    }
}
```

Environment variables override config-file values at load time. Set
`BOOKSTACK_URL` and the token variables per entry when instances target
different BookStack servers. Each stdio instance needs no port; each
external HTTP bridge instance needs its own configured port.

[Back to top](#readme-top)

## Tools

The server registers all 16 tools from `@johannes.latzel/llm-chat-bookstack`.
Each tool name, parameter, output field, and pagination rule is defined in the
[llm-chat-bookstack API Reference](https://johanneslatzel.github.io/llm-chat-bookstack/api-reference/).
`tool show` lists the registered tool names and their enabled or disabled
state.

### Read tools

| Tool                       | Purpose                                                           |
| -------------------------- | ----------------------------------------------------------------- |
| `bookstack_search`         | Search books, chapters, and pages with plain-text previews        |
| `bookstack_list`           | List books, chapters, pages, or shelves                           |
| `bookstack_get`            | Read one book, chapter, page, or shelf                            |
| `bookstack_export`         | Export a book, chapter, or page as text, HTML, Markdown, PDF, or ZIP |
| `bookstack_page_read`      | Read page source in character ranges with continuation metadata   |
| `bookstack_page_outline`   | List page headings with offsets and section sizes                 |
| `bookstack_recent_changes` | List recently updated content within a rolling day window         |

### Write tools

| Tool                           | Purpose                                                             |
| ------------------------------ | ------------------------------------------------------------------- |
| `bookstack_create`             | Create a book, chapter, page, or shelf                              |
| `bookstack_update`             | Update entity fields or replace a shelf assignment                  |
| `bookstack_delete`             | Delete a book, chapter, page, or shelf                              |
| `bookstack_move`               | Move a page or chapter to a new parent                              |
| `bookstack_page_edit`          | Replace exact text in page source, with optional dry run and guard  |
| `bookstack_page_append`        | Insert content at the start or end of a page or heading section     |
| `bookstack_shelf_add_books`    | Add books to a shelf without removing existing books                |
| `bookstack_shelf_remove_books` | Remove books from a shelf without reordering the remaining books    |
| `bookstack_shelf_order_books`  | Set the exact book order of a shelf                                 |

### Output control

`bookstack_search`, `bookstack_list`, `bookstack_get`, and
`bookstack_recent_changes` accept `view`, `fields`, `omit`, `format`, and
`pretty`. `bookstack_search` and `bookstack_list` also accept `max_items`.
Structured responses use a `meta` and `items` envelope; `jsonl`, `csv`, and
`table` formats include the metadata separately.

`bookstack_page_read` uses `offset` and `limit` for character-range
pagination. `bookstack_export` text formats return full text; `pdf` and `zip`
return base64 data. Exports are capped by `maxExportChars` and fail when the
result is too large instead of being truncated.

[Back to top](#readme-top)

## Configuration

The config file has three sections: `mcp`, `bookstack`, and
`bookstackTools`. It is created with mode `0600`; missing or invalid JSON falls
back to defaults with a warning.

### Config file

The default path is `~/.config/bookstack-mcp/config.json`. Set
`BOOKSTACK_MCP_CONFIG` to use another path.

```json
{
    "mcp": {
        "name": "bookstack-mcp",
        "version": "0.3.0",
        "disabled": []
    },
    "bookstack": {
        "baseUrl": "",
        "tokenId": "",
        "tokenSecret": "",
        "timeoutMs": 10000,
        "maxRetries": 5,
        "retryBaseDelayMs": 1000,
        "retryMaxDelayMs": 30000,
        "concurrency": 3,
        "cacheTtlMs": 300000,
        "cacheMaxPageDetails": 1000
    },
    "bookstackTools": {
        "maxChars": 20000,
        "maxExportChars": 3000000
    }
}
```

A legacy `maxChars` field inside `bookstack` is migrated to `bookstackTools`
on load. `mcp.disabled` is a denylist; unknown names are harmless.
`mcp.version` is server metadata and defaults to `0.3.0` in this package
version.

### Environment variables

Environment values override config-file values at load time.

| Variable                           | Default                               | Description                                                                   |
| ---------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| `BOOKSTACK_MCP_CONFIG`             | `~/.config/bookstack-mcp/config.json` | Config file path; set per server entry for multiple instances                 |
| `BOOKSTACK_MCP_NAME`               | `bookstack-mcp`                       | MCP server name                                                               |
| `BOOKSTACK_URL`                    | empty                                 | BookStack base URL (root or `/api`)                                           |
| `BOOKSTACK_TOKEN_ID`               | empty                                 | BookStack API token id                                                        |
| `BOOKSTACK_TOKEN_SECRET`           | empty                                 | BookStack API token secret                                                    |
| `BOOKSTACK_TOKEN_ID_FILE`          | unset                                 | File containing the token id; used when `BOOKSTACK_TOKEN_ID` is unset         |
| `BOOKSTACK_TOKEN_SECRET_FILE`      | unset                                 | File containing the token secret; used when `BOOKSTACK_TOKEN_SECRET` is unset |
| `BOOKSTACK_TIMEOUT_MS`             | `10000`                               | Request timeout                                                               |
| `BOOKSTACK_MAX_RETRIES`            | `5`                                   | 429 retries                                                                   |
| `BOOKSTACK_RETRY_BASE_DELAY_MS`    | `1000`                                | 429 backoff base delay (doubles)                                              |
| `BOOKSTACK_RETRY_MAX_DELAY_MS`     | `30000`                               | 429 backoff delay cap                                                         |
| `BOOKSTACK_CONCURRENCY`            | `3`                                   | Concurrent page detail requests                                               |
| `BOOKSTACK_CACHE_TTL_MS`           | `300000`                              | Cached read TTL; `0` disables expiry                                          |
| `BOOKSTACK_CACHE_MAX_PAGE_DETAILS` | `1000`                                | Maximum cached page details; `0` is unlimited                                 |
| `BOOKSTACK_MAX_CHARS`              | `20000`                               | Maximum characters returned by a non-export tool                              |
| `BOOKSTACK_MAX_EXPORT_CHARS`       | `3000000`                             | Maximum characters returned by an export                                      |

`.env` is loaded only by the console entry point. The stdio bin reads the
process environment and the config file. External bridge settings such as
`--port` and `--host` belong to that bridge process.

## Console Commands

Every change is persisted immediately to the config file. The console opens no
transport and no network listener; changes take effect the next time the stdio
server starts.

| Command                                                     | Purpose                                           |
| ----------------------------------------------------------- | ------------------------------------------------- |
| `mcp show`                                                  | Show config path, name, version, and denylist     |
| `mcp name <value>`                                          | Set the MCP server name                           |
| `mcp version <value>`                                       | Set the MCP server version metadata               |
| `tool show`                                                 | List known tools and enabled/disabled state       |
| `tool enable <name>`                                        | Remove one tool from the denylist                 |
| `tool disable <name>`                                       | Add one tool to the denylist                      |
| `bookstack show`                                            | Show connection settings with masked tokens       |
| `bookstack test`                                            | Test the BookStack API connection                 |
| `bookstack set-url <url>`                                   | Set the BookStack base URL                        |
| `bookstack set-token <tokenId> <tokenSecret>`               | Set the API token id and secret                   |
| `bookstack set-timeout <ms>`                                | Set the request timeout                           |
| `bookstack set-max-retries <count>`                         | Set the 429 retry count                           |
| `bookstack set-retry-base-delay <ms>`                       | Set the 429 backoff base delay                    |
| `bookstack set-retry-max-delay <ms>`                        | Set the 429 backoff delay cap                     |
| `bookstack set-concurrency <count>`                         | Set concurrent page detail requests               |
| `bookstack set-max-chars <chars>`                           | Set the non-export output limit                   |

[Back to top](#readme-top)

## Troubleshooting

### Missing credentials

The stdio process exits with status `1` and reports
`missing required settings` when `BOOKSTACK_URL`, `BOOKSTACK_TOKEN_ID`, or
`BOOKSTACK_TOKEN_SECRET` is empty. Set the variables in the environment or in
the config file.

### Empty base URL

A request fails with `BookStack base URL is not configured` when
`BOOKSTACK_URL` and `bookstack.baseUrl` are both empty. Set `BOOKSTACK_URL` or
`bookstack set-url` in the console.

### 401 or 403 errors

Check the token values and the BookStack user's role. The role needs **Access
System API**. Direct token variables take precedence over token files when
both are set.

### Invalid token file

The stdio process reports `failed to read <path>` when a configured
`BOOKSTACK_TOKEN_ID_FILE` or `BOOKSTACK_TOKEN_SECRET_FILE` cannot be read.
Check the path and file permissions.

### Connection refused

Check that BookStack is reachable from the host running the MCP server. The
base URL may point to the site root or to `/api`.

### Port conflict

`bookstack-mcp` opens no port. Change the port option passed to the external
bridge when the bridge port is already in use.

### Config changes not visible

The console writes the config file immediately, but a running stdio server
does not reload it. Start a new stdio process or HTTP session after changing
credentials or disabled tools.

## Support

- Bugs and feature requests: [GitHub Issues](https://github.com/johanneslatzel/bookstack-mcp/issues)
- Questions and discussion: [GitHub Discussions](https://github.com/johanneslatzel/bookstack-mcp/discussions)

## Documentation

Full documentation at **[johanneslatzel.github.io/bookstack-mcp](https://johanneslatzel.github.io/bookstack-mcp/)**.

| Page                                                            | Covers                                                          |
| --------------------------------------------------------------- | --------------------------------------------------------------- |
| [Overview](https://johanneslatzel.github.io/bookstack-mcp/)      | Package purpose and navigation                                  |
| [Quick Start](https://johanneslatzel.github.io/bookstack-mcp/quickstart/) | Credentials, opencode, HTTP, console, multiple instances |
| [Architecture](https://johanneslatzel.github.io/bookstack-mcp/architecture/) | Composition, BookStack client, config, console, and security |
| [Tools](https://johanneslatzel.github.io/bookstack-mcp/api-reference/) | Pointer to the llm-chat-bookstack tool reference and console gating |
| [Environment Variables](https://johanneslatzel.github.io/bookstack-mcp/env/) | Settings, defaults, and config file shape                 |
| [Development](https://johanneslatzel.github.io/bookstack-mcp/development/) | Repository setup, local BookStack fixture, and entry points |

Additional references:

- [llm-chat-bookstack API Reference](https://johanneslatzel.github.io/llm-chat-bookstack/api-reference/)
- [llm-chat-bookstack Architecture](https://johanneslatzel.github.io/llm-chat-bookstack/architecture/)
- [bookstack-client documentation](https://johanneslatzel.github.io/bookstack-client/)
- [llm-chat-mcp documentation](https://johanneslatzel.github.io/llm-chat-mcp/)

[Back to top](#readme-top)

## Development

```bash
git clone https://github.com/johanneslatzel/bookstack-mcp.git
cd bookstack-mcp
npm install
npm run verify
```

`npm run verify` runs the type check, ESLint, Prettier format check, line-limit
check, MkDocs navigation and link check, and Vitest with 100% coverage.
Useful subsets include `npm run test:unit` for the Vitest run and
`npm run check:mkdocs` for the documentation structure check.

The repository includes a local BookStack fixture under `dev/` with BookStack,
MariaDB, and nginx. Copy `dev/.env.example` to `dev/.env`, add an application
key, and run `npm run dev:up`. The local fixture is not part of the published
package.

## Security

- The BookStack API token inherits the permissions of its BookStack user.
- Use a read-only BookStack token for read-only instances. `mcp.disabled` is not a security boundary.
- Config files are written with mode `0600`. Do not commit `.env` or config files that contain tokens.
- `bookstack show` masks token values in console output.
- `bookstack-mcp` opens no network port and has no authentication layer. When exposing it through an external HTTP bridge, bind the bridge to localhost or put it behind a trusted proxy and configure authentication as needed.
- The development nginx proxy forwards paths to BookStack and does not expose MariaDB or the MCP server.

[Back to top](#readme-top)

## Maintainer

Johannes B. Latzel ([@johanneslatzel](https://github.com/johanneslatzel)).

## License

MIT © Johannes B. Latzel. See [LICENSE](LICENSE).

## Contributing

Issues and pull requests are welcome.

1. Fork the repository and create a feature branch.
2. Run `npm install`.
3. Make the change and add tests.
4. Run `npm run verify`.
5. Open a pull request.

Use conventional commit messages.

## Ecosystem

### Packages

| Project                                                                 | Docs                                                              | npm                                                                                | Description                                              |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------- |
| [bookstack-mcp](https://github.com/johanneslatzel/bookstack-mcp)         | [docs](https://johanneslatzel.github.io/bookstack-mcp/)            | [npm](https://www.npmjs.com/package/@johannes.latzel/bookstack-mcp)                 | stdio MCP server for BookStack read and write tools      |
| [llm-chat-bookstack](https://github.com/johanneslatzel/llm-chat-bookstack) | [docs](https://johanneslatzel.github.io/llm-chat-bookstack/)      | [npm](https://www.npmjs.com/package/@johannes.latzel/llm-chat-bookstack)            | BookStack read and write MCP tool packages               |
| [bookstack-client](https://github.com/johanneslatzel/bookstack-client)   | [docs](https://johanneslatzel.github.io/bookstack-client/)         | [npm](https://www.npmjs.com/package/@johannes.latzel/bookstack-client)              | BookStack REST client                                    |
| [llm-chat-mcp](https://github.com/johanneslatzel/llm-chat-mcp)           | [docs](https://johanneslatzel.github.io/llm-chat-mcp/)             | [npm](https://www.npmjs.com/package/@johannes.latzel/llm-chat-mcp)                  | MCP stdio/HTTP server for tools and documents            |
| [llm-chat-tool](https://github.com/johanneslatzel/llm-chat-tool)         | [docs](https://johanneslatzel.github.io/llm-chat-tool/)            | [npm](https://www.npmjs.com/package/@johannes.latzel/llm-chat-tool)                 | Tool, result, and package primitives                     |
| [llm-chat](https://github.com/johanneslatzel/llm-chat)                   | [docs](https://johanneslatzel.github.io/llm-chat/)                 | [npm](https://www.npmjs.com/package/@johannes.latzel/llm-chat)                      | Provider-neutral chat engine with tools and hooks        |
| [env](https://github.com/johanneslatzel/env)                             | [docs](https://johanneslatzel.github.io/env/)                      | [npm](https://www.npmjs.com/package/@johannes.latzel/env)                           | Typed environment variable readers                       |

[Back to top](#readme-top)
