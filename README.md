# @johannes.latzel/bookstack-mcp

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![NPM](https://nodei.co/npm/@johannes.latzel/bookstack-mcp.svg?style=shields&data=n,v,u,d,s)](https://www.npmjs.com/package/@johannes.latzel/bookstack-mcp)
[![version](https://img.shields.io/github/package-json/v/johanneslatzel/bookstack-mcp)](https://github.com/johanneslatzel/bookstack-mcp/releases)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue)](https://www.typescriptlang.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](https://github.com/johanneslatzel/bookstack-mcp/pulls)
[![Feedback Welcome](https://img.shields.io/badge/feedback-welcome-brightgreen)](https://github.com/johanneslatzel/bookstack-mcp/discussions)
[![codecov](https://codecov.io/gh/johanneslatzel/bookstack-mcp/graph/badge.svg)](https://codecov.io/gh/johanneslatzel/bookstack-mcp)
[![CI](https://github.com/johanneslatzel/bookstack-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/johanneslatzel/bookstack-mcp/actions/workflows/ci.yml)
[![Socket Badge](https://badge.socket.dev/npm/package/@johannes.latzel/bookstack-mcp/latest)](https://socket.dev/npm/package/@johannes.latzel/bookstack-mcp)
[![AI Assisted Yes](https://img.shields.io/badge/AI%20Assisted-Yes-green)](https://github.com/mefengl/made-by-ai)

stdio and HTTP MCP server exposing BookStack read and write tools.

## Features

- BookStack read and write tools over MCP, provided by [`@johannes.latzel/llm-chat-bookstack`](https://johanneslatzel.github.io/llm-chat-bookstack/); the tool set is documented in the [API Reference](https://johanneslatzel.github.io/llm-chat-bookstack/api-reference/)
- stdio transport for `npx` clients, plus HTTP and interactive HTTP modes
- Separate connection and tool configuration
- REPL commands for MCP, BookStack, and tool settings
- Separate development stack under `dev/` with BookStack, MariaDB, and nginx

## Prerequisites

- Node.js >= 22
- ESM

## Installation

```bash
npm install @johannes.latzel/bookstack-mcp
```

## Usage

Set `BOOKSTACK_URL`, `BOOKSTACK_TOKEN_ID`, and `BOOKSTACK_TOKEN_SECRET` in the environment. The values can also live in `~/.config/bookstack-mcp/config.json`, which the server creates with defaults on first start.

### opencode (stdio)

```jsonc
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

The example reads the token values from the environment. To read them from files instead, set `BOOKSTACK_TOKEN_ID_FILE` and `BOOKSTACK_TOKEN_SECRET_FILE` to the file paths. Direct `BOOKSTACK_TOKEN_ID` and `BOOKSTACK_TOKEN_SECRET` take precedence when both are set.

To run multiple instances with separate config files and tool sets, set `BOOKSTACK_MCP_CONFIG` per entry. See the [multiple-instance quickstart](https://johanneslatzel.github.io/bookstack-mcp/quickstart/#multiple-instances).

### HTTP

```bash
npm exec --yes --package=@johannes.latzel/bookstack-mcp -- bookstack-mcp-http
```

Point the MCP client at `http://localhost:8095/mcp`. Set `BOOKSTACK_MCP_PORT` to use another port.

## Documentation

Full documentation at **[johanneslatzel.github.io/bookstack-mcp](https://johanneslatzel.github.io/bookstack-mcp/)**.

## Contributing

Issues and PRs are welcome at [github.com/johanneslatzel/bookstack-mcp](https://github.com/johanneslatzel/bookstack-mcp).

## License

MIT. See [`LICENSE`](LICENSE).
