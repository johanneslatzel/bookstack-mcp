# Overview

`bookstack-mcp` is a standalone stdio and HTTP MCP server for a self-hosted BookStack instance. It exposes read and write tools for books, chapters, pages, and shelves. A separate development fixture under `dev/` runs BookStack, MariaDB, and an nginx reverse proxy.

## Navigation

- [Architecture](architecture.md): server composition, transports, tools, and config
- [API Reference](api-reference.md): tool parameters and BookStack endpoints
- [Environment Variables](env.md): connection, tool, and MCP server settings
- [Quick Start](quickstart.md): connect opencode and run the HTTP server
- [Development](development.md): repository setup, local fixture, and login

## License

MIT. See [LICENSE](https://github.com/johanneslatzel/bookstack-mcp/blob/main/LICENSE).
