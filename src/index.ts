#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { BookstackClient, BookstackClientConfiguration } from '@johannes.latzel/bookstack-client';
import { StdioMcpServer } from '@johannes.latzel/llm-chat-mcp';
import {
    BookstackReadToolPackage,
    BookstackToolConfiguration,
    BookstackWriteToolPackage,
} from '@johannes.latzel/llm-chat-bookstack';
import { Terminal } from '@johannes.latzel/terminal';
import { createBookstackCommands } from './commands/bookstack.js';
import { createMcpCommands } from './commands/mcp.js';
import { createToolCommands } from './commands/tool.js';
import { resolveConfigPath } from './config/config-path.js';
import { ServerConfigStore } from './config/server-config.js';
import { errorMessage } from './lib/errors.js';

/** Mode selected by the bin entry point. */
export enum BookstackMcpMode {
    Stdio = 'stdio',
    Console = 'console',
}

let shuttingDown = false;

async function shutdownAndExit(stop: () => Promise<void>): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
        await stop();
    } catch (error) {
        console.error(`[bookstack-mcp] shutdown failed: ${errorMessage(error)}`);
    }
    process.exit(0);
}

function installShutdown(stop: () => Promise<void>): void {
    process.on('SIGTERM', () => {
        void shutdownAndExit(stop);
    });
    process.on('SIGINT', () => {
        void shutdownAndExit(stop);
    });
}

function createClient(store: ServerConfigStore): BookstackClient {
    return new BookstackClient(new BookstackClientConfiguration(store.config.bookstack));
}

function createToolConfig(store: ServerConfigStore): BookstackToolConfiguration {
    return new BookstackToolConfiguration(store.config.bookstackTools);
}

function collectToolNames(
    client: BookstackClient,
    toolConfig: BookstackToolConfiguration,
): string[] {
    return [
        ...new BookstackReadToolPackage(client, toolConfig).tools(),
        ...new BookstackWriteToolPackage(client, toolConfig).tools(),
    ].map((tool) => tool.name);
}

/** Runs the MCP server over stdio. */
async function runStdio(store: ServerConfigStore): Promise<void> {
    const client = createClient(store);
    const toolConfig = createToolConfig(store);
    const server = new StdioMcpServer({
        name: store.config.mcp.name,
        version: store.config.mcp.version,
    });
    server.registerTool(new BookstackReadToolPackage(client, toolConfig));
    server.registerTool(new BookstackWriteToolPackage(client, toolConfig));
    server.setDisabledTools(store.config.mcp.disabled);
    installShutdown(() => server.stop());
    process.stdin.on('end', () => {
        void shutdownAndExit(() => server.stop());
    });
    await server.start();
}

/** Runs the interactive config and inspection console. */
async function runConsole(store: ServerConfigStore): Promise<void> {
    const client = createClient(store);
    const toolConfig = createToolConfig(store);
    const repl = new Terminal();
    repl.register(createMcpCommands(store));
    repl.register(createBookstackCommands(client, toolConfig, store));
    repl.register(createToolCommands(store, collectToolNames(client, toolConfig)));
    await repl.start();
}

/** Returns false when the stdio server has no BookStack credentials. */
function requireCredentials(store: ServerConfigStore): boolean {
    const { baseUrl, tokenId, tokenSecret } = store.config.bookstack;
    const missing: string[] = [];
    if (baseUrl.length === 0) missing.push('BOOKSTACK_URL');
    if (tokenId.length === 0) missing.push('BOOKSTACK_TOKEN_ID');
    if (tokenSecret.length === 0) missing.push('BOOKSTACK_TOKEN_SECRET');
    if (missing.length === 0) return true;
    console.error(`[bookstack-mcp] missing required settings: ${missing.join(', ')}`);
    console.error(`[bookstack-mcp] set them in the environment or in ${store.path}`);
    process.exitCode = 1;
    return false;
}

/**
 * Runs one mode. Console mode loads `.env` from the working
 * directory; stdio mode reads only the process environment and config file.
 *
 * @param mode - `stdio` or `console`.
 */
export async function main(mode: BookstackMcpMode): Promise<void> {
    if (mode === BookstackMcpMode.Console) loadEnv({ quiet: true });
    const store = new ServerConfigStore(resolveConfigPath());
    if (mode === BookstackMcpMode.Stdio && !requireCredentials(store)) return;
    if (mode === BookstackMcpMode.Stdio) await runStdio(store);
    else await runConsole(store);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
    await main(BookstackMcpMode.Console);
}
