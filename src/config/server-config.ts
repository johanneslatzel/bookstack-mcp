import * as fs from 'node:fs';
import * as path from 'node:path';
import type { BookstackConfig } from '@johannes.latzel/bookstack-client';
import type { BookstackToolConfig } from '@johannes.latzel/llm-chat-bookstack';
import { env } from '../lib/env.js';
import { errorMessage } from '../lib/errors.js';
import { isRecord, positiveInt } from '../lib/parse.js';
import { defaultBookstackConfig, normalizeBaseUrl, sanitizeBookstackConfig } from './bookstack.js';
import { resolveConfigPath } from './config-path.js';
import { defaultMcpConfig, MAX_TCP_PORT, sanitizeMcpConfig } from './mcp.js';
import type { McpConfig } from './mcp.js';
import { defaultBookstackToolConfig, sanitizeBookstackToolConfig } from './tools.js';

/** Persisted configuration for the standalone BookStack MCP server. */
export interface ServerConfig {
    /** MCP HTTP server settings. */
    mcp: McpConfig;
    /** BookStack client settings. */
    bookstack: BookstackConfig;
    /** BookStack tool settings. */
    bookstackTools: BookstackToolConfig;
}

/** Fresh default configuration. */
export function defaultServerConfig(): ServerConfig {
    return {
        mcp: defaultMcpConfig(),
        bookstack: defaultBookstackConfig(),
        bookstackTools: defaultBookstackToolConfig(),
    };
}

/** Sanitizes the parsed JSON config, falling back per section. */
export function sanitizeServerConfig(parsed: unknown): ServerConfig {
    if (!isRecord(parsed)) return defaultServerConfig();
    const bookstack = isRecord(parsed['bookstack']) ? parsed['bookstack'] : {};
    const legacyMaxChars = positiveInt(bookstack['maxChars']);
    return {
        mcp: sanitizeMcpConfig(parsed['mcp']),
        bookstack: sanitizeBookstackConfig(parsed['bookstack']),
        bookstackTools: sanitizeBookstackToolConfig(parsed['bookstackTools'], legacyMaxChars),
    };
}

/** Reads a secret from a file and trims the trailing newline. */
function readSecretFile(filePath: string): string {
    try {
        return fs.readFileSync(filePath, 'utf8').trim();
    } catch (error) {
        throw new Error(`failed to read ${filePath}: ${errorMessage(error)}`, { cause: error });
    }
}

/** Applies environment overrides without mutating the input config. */
export function applyEnvOverrides(config: ServerConfig): ServerConfig {
    const next: ServerConfig = {
        mcp: { ...config.mcp, disabled: [...config.mcp.disabled] },
        bookstack: { ...config.bookstack },
        bookstackTools: { ...config.bookstackTools },
    };
    const port = env.int('BOOKSTACK_MCP_PORT', undefined, 1, MAX_TCP_PORT);
    if (port !== undefined) next.mcp.port = port;
    const name = env.optionalString('BOOKSTACK_MCP_NAME');
    if (name !== undefined) next.mcp.name = name;
    const baseUrl = env.optionalString('BOOKSTACK_URL');
    if (baseUrl !== undefined) next.bookstack.baseUrl = normalizeBaseUrl(baseUrl);
    const tokenId = env.optionalString('BOOKSTACK_TOKEN_ID');
    if (tokenId !== undefined) {
        next.bookstack.tokenId = tokenId;
    } else {
        const tokenIdFile = env.optionalString('BOOKSTACK_TOKEN_ID_FILE');
        if (tokenIdFile !== undefined) {
            next.bookstack.tokenId = readSecretFile(tokenIdFile);
        }
    }
    const tokenSecret = env.optionalString('BOOKSTACK_TOKEN_SECRET');
    if (tokenSecret !== undefined) {
        next.bookstack.tokenSecret = tokenSecret;
    } else {
        const tokenSecretFile = env.optionalString('BOOKSTACK_TOKEN_SECRET_FILE');
        if (tokenSecretFile !== undefined) {
            next.bookstack.tokenSecret = readSecretFile(tokenSecretFile);
        }
    }
    const timeoutMs = env.int('BOOKSTACK_TIMEOUT_MS', undefined, 1);
    if (timeoutMs !== undefined) next.bookstack.timeoutMs = timeoutMs;
    const maxRetries = env.int('BOOKSTACK_MAX_RETRIES', undefined, 1);
    if (maxRetries !== undefined) next.bookstack.maxRetries = maxRetries;
    const retryBaseDelayMs = env.int('BOOKSTACK_RETRY_BASE_DELAY_MS', undefined, 1);
    if (retryBaseDelayMs !== undefined) next.bookstack.retryBaseDelayMs = retryBaseDelayMs;
    const retryMaxDelayMs = env.int('BOOKSTACK_RETRY_MAX_DELAY_MS', undefined, 1);
    if (retryMaxDelayMs !== undefined) next.bookstack.retryMaxDelayMs = retryMaxDelayMs;
    const concurrency = env.int('BOOKSTACK_CONCURRENCY', undefined, 1);
    if (concurrency !== undefined) next.bookstack.concurrency = concurrency;
    const cacheTtlMs = env.int('BOOKSTACK_CACHE_TTL_MS', undefined, 0);
    if (cacheTtlMs !== undefined) next.bookstack.cacheTtlMs = cacheTtlMs;
    const cacheMaxPageDetails = env.int('BOOKSTACK_CACHE_MAX_PAGE_DETAILS', undefined, 0);
    if (cacheMaxPageDetails !== undefined) {
        next.bookstack.cacheMaxPageDetails = cacheMaxPageDetails;
    }
    const maxChars = env.int('BOOKSTACK_MAX_CHARS', undefined, 1);
    if (maxChars !== undefined) next.bookstackTools.maxChars = maxChars;
    const maxExportChars = env.int('BOOKSTACK_MAX_EXPORT_CHARS', undefined, 1);
    if (maxExportChars !== undefined) next.bookstackTools.maxExportChars = maxExportChars;
    return next;
}

/** Creates the config directory and a default file when they are missing. */
function ensureConfigFile(configPath: string): void {
    try {
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        if (fs.existsSync(configPath)) return;
        fs.writeFileSync(configPath, JSON.stringify(defaultServerConfig(), null, 2), {
            mode: 0o600,
        });
        console.warn(`bookstack-mcp created a default config at ${configPath}`);
    } catch (error) {
        console.warn(
            `bookstack-mcp could not create the config at ${configPath}: ${errorMessage(error)}`,
        );
    }
}

/** Loads and sanitizes the config file, applying environment overrides. */
export function loadServerConfig(configPath: string): ServerConfig {
    let raw: string;
    try {
        raw = fs.readFileSync(configPath, 'utf8');
    } catch {
        console.warn(`bookstack-mcp config not found at ${configPath}, using defaults`);
        return applyEnvOverrides(defaultServerConfig());
    }
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        console.warn(`bookstack-mcp config at ${configPath} is not valid JSON, using defaults`);
        return applyEnvOverrides(defaultServerConfig());
    }
    return applyEnvOverrides(sanitizeServerConfig(parsed));
}

/** Writes the config file with 2-space indentation, creating parent directories. */
export function saveServerConfig(configPath: string, config: ServerConfig): void {
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), { mode: 0o600 });
}

/** In-memory config with immediate persistence. */
export class ServerConfigStore {
    /** Config file path. */
    readonly path: string;
    /** Current config. */
    config: ServerConfig;

    /** @param configPath - Path to the JSON config file. */
    constructor(configPath: string) {
        this.path = configPath;
        ensureConfigFile(configPath);
        this.config = loadServerConfig(configPath);
    }

    /** Persists the current config. */
    async save(): Promise<void> {
        saveServerConfig(this.path, this.config);
    }
}

/** Replaces one config section and persists the whole config. */
export async function persistSection<K extends keyof ServerConfig>(
    store: ServerConfigStore,
    key: K,
    value: ServerConfig[K],
): Promise<void> {
    store.config[key] = value;
    await store.save();
}

export { resolveConfigPath };
