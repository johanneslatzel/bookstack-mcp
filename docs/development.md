# Development

The repository includes a local BookStack fixture for development and testing. It lives under `dev/` and is not part of the published package. Docker and Docker Compose are required.

## Start the Stack

```bash
cp dev/.env.example dev/.env
```

Generate an app key:

```bash
docker run -it --rm --entrypoint /bin/bash \
  lscr.io/linuxserver/bookstack:latest appkey
```

Put it in `dev/.env` as `BOOKSTACK_APP_KEY`, then start the stack:

```bash
npm run dev:up
```

The stack exposes BookStack through nginx on `http://localhost:6875`. Follow the logs with `npm run dev:logs`. Its data is stored under `dev/data/`, which is gitignored.

If an earlier root-level stack left data in `data/`, migrate it before starting the new layout:

```bash
npm run dev:down
mv data dev/data
```

If the move is refused because the container created root-owned files, run the move with `sudo`.

## Admin Access

| Field    | Value                   |
| -------- | ----------------------- |
| URL      | `http://localhost:6875` |
| Email    | `admin@admin.com`       |
| Password | `password`              |

This is BookStack's initial admin account for a fresh dev database. Change the password after the first login.

After login, create an API token under the user profile. The user's role needs **Access System API** for the MCP server to read and write content.

If the default password no longer works, or the login POST returns HTTP 500, reset the disposable dev data:

```bash
npm run dev:down
rm -rf dev/data
npm run dev:up
```

If the files are container-owned, run the removal with `sudo`.

## Configure the MCP Server

Copy the server config example:

```bash
mkdir -p "$HOME/.config/bookstack-mcp"
cp bookstack-mcp.config.example.json "$HOME/.config/bookstack-mcp/config.json"
```

Set `bookstack.baseUrl` to `http://localhost:6875`, then set the token fields. The values can also be exported instead:

```bash
export BOOKSTACK_URL=http://localhost:6875
export BOOKSTACK_TOKEN_ID=...
export BOOKSTACK_TOKEN_SECRET=...
```

The development stack uses `dev/.env` for Docker Compose. The console entry point loads the root `.env`; the stdio entry point reads the process environment and the config file.

## Run the Server

Build the package, then start one entry point:

```bash
npm install
npm run build
```

Use `npm run prod:stdio` for stdio, or `npm run prod:console` for the config and inspection REPL.

`prod:stdio` speaks MCP over stdin/stdout. `prod:console` starts the REPL and opens no network listener.

The published package exposes the same modes as `bookstack-mcp` and `bookstack-mcp-console`.

For HTTP testing, start the built stdio bin behind supergateway:

```bash
npx -y supergateway \
  --stdio "node dist/bin/stdio.js" \
  --outputTransport streamableHttp \
  --stateful \
  --port 8095
```

## Stop and Reset

Stop the stack:

```bash
npm run dev:down
```

To reset the fixture, remove the generated data after stopping the stack. This deletes the dev database and uploads:

```bash
rm -rf dev/data
```
