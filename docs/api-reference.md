# Tools

`bookstack-mcp` does not document the BookStack tools itself. It registers the read and write tool packages from [`@johannes.latzel/llm-chat-bookstack`](https://github.com/johanneslatzel/llm-chat-bookstack).

The authoritative tool list, parameters, output control, and page-editing behavior live in the package documentation:

- [llm-chat-bookstack documentation](https://johanneslatzel.github.io/llm-chat-bookstack/)
- [API Reference](https://johanneslatzel.github.io/llm-chat-bookstack/api-reference/)
- [Architecture](https://johanneslatzel.github.io/llm-chat-bookstack/architecture/)

The connected server reports the tools it exposes. The `tool show` REPL command lists them; `tool enable` and `tool disable` control which registered tools are visible to sessions.
