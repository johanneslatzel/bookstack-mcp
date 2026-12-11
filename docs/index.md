# Overview

`bookstack-mcp` is a standalone stdio and HTTP MCP server for a self-hosted BookStack instance. It exposes the read and write tool packages from [`@johannes.latzel/llm-chat-bookstack`](https://johanneslatzel.github.io/llm-chat-bookstack/). The tool set and parameters are documented in the [package API Reference](https://johanneslatzel.github.io/llm-chat-bookstack/api-reference/). A separate development fixture under `dev/` runs BookStack, MariaDB, and an nginx reverse proxy.

## Navigation

- [Architecture](architecture.md): server composition, transports, tool packages, and config
- [Tools](api-reference.md): pointer to the llm-chat-bookstack tool reference
- [Environment Variables](env.md): connection, tool, and MCP server settings
- [Quick Start](quickstart.md): connect opencode and run the HTTP server
- [Development](development.md): repository setup, local fixture, and login

## License

MIT. See [LICENSE](https://github.com/johanneslatzel/bookstack-mcp/blob/main/LICENSE).
