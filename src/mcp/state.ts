import { HttpMcpServer } from '@johannes.latzel/llm-chat-mcp';
import type { McpServerObserver } from '@johannes.latzel/llm-chat-mcp';
import { ToolPackage } from '@johannes.latzel/llm-chat-tool';
import type { Tool } from '@johannes.latzel/llm-chat-tool';
import type { McpConfig } from '../config/mcp.js';
import { createServer } from './server.js';

const LOG_PREFIX = '[bookstack-mcp]';

/** Owns the HTTP MCP server and its registered tools. */
export class McpServerState {
    private _config: McpConfig;
    private _tools: Tool[] = [];
    private _names = new Set<string>();
    private _disabled: Set<string>;
    private _server: HttpMcpServer;
    private _running = false;
    private readonly observer: McpServerObserver | undefined;

    /**
     * @param config - MCP section of the persisted config.
     * @param observer - Optional tool-call observer.
     */
    constructor(config: McpConfig, observer?: McpServerObserver) {
        this._config = { ...config, disabled: [...config.disabled] };
        this._disabled = new Set(config.disabled);
        this.observer = observer;
        this._server = this.build();
    }

    /** Current MCP config; callers get a copy so internal state stays private. */
    get config(): McpConfig {
        return { ...this._config, disabled: [...this._config.disabled] };
    }

    /** Underlying HTTP server instance. */
    get server(): HttpMcpServer {
        return this._server;
    }

    /** Whether the HTTP server is listening. */
    get running(): boolean {
        return this._running;
    }

    /** Registered tool names in registration order. */
    get toolNames(): string[] {
        return this._tools.map((tool) => tool.name);
    }

    /** Sorted disabled tool names. */
    get disabledTools(): string[] {
        return [...this._disabled].sort();
    }

    /** Whether a tool is enabled. */
    isEnabled(name: string): boolean {
        return !this._disabled.has(name);
    }

    /** Enables a tool and pushes the change to the live server. */
    enable(name: string): void {
        this._disabled.delete(name);
        this.syncDisabled();
    }

    /** Disables a tool and pushes the change to the live server. */
    disable(name: string): void {
        this._disabled.add(name);
        this.syncDisabled();
    }

    /** Registers a tool or package. Duplicate names are ignored. */
    register(item: Tool | ToolPackage): void {
        const tools = item instanceof ToolPackage ? item.tools() : [item];
        for (const tool of tools) {
            if (this._names.has(tool.name)) continue;
            this._names.add(tool.name);
            this._tools.push(tool);
            this._server.registerTool(tool);
        }
        this.applyToolState();
    }

    /** Starts the HTTP server if it is not already running. */
    async start(): Promise<void> {
        if (this._running) return;
        await this._server.start();
        this._running = true;
        console.error(`${LOG_PREFIX} listening on port ${this._config.port}`);
    }

    /** Stops the HTTP server if it is running. */
    async stop(): Promise<void> {
        if (!this._running) return;
        await this._server.stop();
        this._running = false;
        console.error(`${LOG_PREFIX} stopped`);
    }

    /** Applies a partial config and restarts the server if it was running. */
    async updateConfig(partial: Partial<McpConfig>): Promise<void> {
        const wasRunning = this._running;
        if (partial.disabled !== undefined) this._disabled = new Set(partial.disabled);
        const disabled =
            partial.disabled === undefined
                ? [...this._config.disabled]
                : [...this._disabled].sort();
        this._config = { ...this._config, ...partial, disabled };
        await this.rebuild();
        if (wasRunning) await this.start();
    }

    /** Stops and rebuilds the HTTP server from the current tools and config. */
    async rebuild(): Promise<void> {
        if (this._running) {
            await this._server.stop();
            this._running = false;
        }
        this._server = this.build();
    }

    private syncDisabled(): void {
        this._config = { ...this._config, disabled: this.disabledTools };
        this.applyToolState();
    }

    private applyToolState(): void {
        this._server.setDisabledTools(this.disabledTools);
    }

    private build(): HttpMcpServer {
        const server = createServer(this._config, this.observer);
        for (const tool of this._tools) server.registerTool(tool);
        server.setDisabledTools(this.disabledTools);
        return server;
    }
}
