# Environment Variables

These variables configure the server. Most override the corresponding config file values at load time. The development stack has its own env file; see [Development](development.md).

| Variable                           | Default                               | Description                                                                   |
| ---------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| `BOOKSTACK_MCP_CONFIG`             | `~/.config/bookstack-mcp/config.json` | Config file path; set per server entry for multiple instances                 |
| `BOOKSTACK_MCP_PORT`               | `8095`                                | MCP HTTP port                                                                 |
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
| `BOOKSTACK_MCP_NONINTERACTIVE`     | unset                                 | Set to `1` to run the HTTP server from the console entry point                |

The default config path is built from the home directory: `~/.config/bookstack-mcp/config.json`. The directory and a default file are created on first start. Set `BOOKSTACK_MCP_CONFIG` to use another file, and set it per OpenCode server entry when running multiple instances; see [Multiple instances](quickstart.md#multiple-instances).

`.env` is loaded only by the console entry point. The stdio and HTTP bins read the process environment and the config file, and exit with status `1` when the URL or a token is empty.

## Config File

Copy `bookstack-mcp.config.example.json` to `~/.config/bookstack-mcp/config.json` and edit the fields. The table above lists the corresponding environment variables and defaults.
