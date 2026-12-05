import { HttpMcpServer } from '@johannes.latzel/llm-chat-mcp';
import type { McpServerObserver } from '@johannes.latzel/llm-chat-mcp';
import type { McpConfig } from '../config/mcp.js';

/** Creates the HTTP MCP server from the persisted mcp section. */
export function createServer(config: McpConfig, observer?: McpServerObserver): HttpMcpServer {
    return new HttpMcpServer(
        { name: config.name, version: config.version, port: config.port },
        observer,
    );
}
