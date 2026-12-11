import { isRecord, positiveInt, sanitizeStringArray, trimmedString } from '../lib/parse.js';

/** Default MCP server name. */
export const DEFAULT_MCP_NAME = 'bookstack-mcp';
/** Default MCP server version. */
export const DEFAULT_MCP_VERSION = '0.1.1';
/** Default MCP HTTP port. */
export const DEFAULT_MCP_PORT = 8095;
/** Highest valid TCP port. */
export const MAX_TCP_PORT = 65_535;

/** MCP HTTP server settings. */
export interface McpConfig {
    /** Server name reported to MCP clients. */
    name: string;
    /** Server version reported to MCP clients. */
    version: string;
    /** HTTP port. */
    port: number;
    /** Whether the server starts automatically in the REPL. */
    autoStart: boolean;
    /** Tool names disabled by the user. */
    disabled: string[];
}

/** Default MCP settings: port 8095 avoids mcp-server (8080) and diagram-mcp (8090). */
export function defaultMcpConfig(): McpConfig {
    return {
        name: DEFAULT_MCP_NAME,
        version: DEFAULT_MCP_VERSION,
        port: DEFAULT_MCP_PORT,
        autoStart: true,
        disabled: [],
    };
}

function port(value: unknown): number | undefined {
    const parsed = positiveInt(value);
    return parsed !== undefined && parsed <= MAX_TCP_PORT ? parsed : undefined;
}

/** Sanitizes the `mcp` config section. */
export function sanitizeMcpConfig(parsed: unknown): McpConfig {
    const defaults = defaultMcpConfig();
    if (!isRecord(parsed)) return defaults;
    return {
        name: trimmedString(parsed['name']) ?? defaults.name,
        version: trimmedString(parsed['version']) ?? defaults.version,
        port: port(parsed['port']) ?? defaults.port,
        autoStart:
            typeof parsed['autoStart'] === 'boolean' ? parsed['autoStart'] : defaults.autoStart,
        disabled: sanitizeStringArray(parsed['disabled']),
    };
}
