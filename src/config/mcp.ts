import { isRecord, sanitizeStringArray, trimmedString } from '../lib/parse.js';

/** Default MCP server name. */
export const DEFAULT_MCP_NAME = 'bookstack-mcp';
/** Default MCP server version. */
export const DEFAULT_MCP_VERSION = '0.3.0';

/** MCP server settings. */
export interface McpConfig {
    /** Server name reported to MCP clients. */
    name: string;
    /** Server version reported to MCP clients. */
    version: string;
    /** Tool names disabled by the user. */
    disabled: string[];
}

/** Default MCP settings. */
export function defaultMcpConfig(): McpConfig {
    return {
        name: DEFAULT_MCP_NAME,
        version: DEFAULT_MCP_VERSION,
        disabled: [],
    };
}

/** Sanitizes the `mcp` config section. */
export function sanitizeMcpConfig(parsed: unknown): McpConfig {
    const defaults = defaultMcpConfig();
    if (!isRecord(parsed)) return defaults;
    return {
        name: trimmedString(parsed['name']) ?? defaults.name,
        version: trimmedString(parsed['version']) ?? defaults.version,
        disabled: sanitizeStringArray(parsed['disabled']),
    };
}
