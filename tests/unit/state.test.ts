import { describe, it, expect, afterEach, vi } from 'vitest';
import { ResultStatus, Tool, ToolPackage, ToolParameters } from '@johannes.latzel/llm-chat-tool';
import type { PartialToolResult } from '@johannes.latzel/llm-chat-tool';
import { defaultMcpConfig } from '../../src/config/mcp.js';
import { McpServerState } from '../../src/mcp/state.js';

class StubTool extends Tool {
    protected async onExecute(): Promise<PartialToolResult> {
        return { result: 'ok', status: ResultStatus.Success };
    }
}

class StubPackage extends ToolPackage {
    constructor() {
        super([new StubTool('pkg-tool', 'pkg', new ToolParameters({}))]);
    }
}

function makeState(): McpServerState {
    return new McpServerState({ ...defaultMcpConfig(), port: 0 });
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('McpServerState', () => {
    it('registers tools once and exposes their names', () => {
        const state = makeState();
        const tool = new StubTool('a', 'a', new ToolParameters({}));
        state.register(tool);
        state.register(tool);
        expect(state.toolNames).toEqual(['a']);
        expect(state.config.name).toBe('bookstack-mcp');
    });

    it('registers every tool in a package', () => {
        const state = makeState();
        state.register(new StubPackage());
        expect(state.toolNames).toEqual(['pkg-tool']);
    });

    it('disables and enables tools while keeping config in sync', () => {
        const state = makeState();
        state.register(new StubTool('a', 'a', new ToolParameters({})));
        state.disable('a');
        expect(state.isEnabled('a')).toBe(false);
        expect(state.disabledTools).toEqual(['a']);
        expect(state.config.disabled).toEqual(['a']);
        state.enable('a');
        expect(state.isEnabled('a')).toBe(true);
        expect(state.config.disabled).toEqual([]);
    });

    it('starts and stops the HTTP server without duplicating lifecycle calls', async () => {
        const state = makeState();
        expect(state.running).toBe(false);
        await state.start();
        await state.start();
        expect(state.running).toBe(true);
        await state.stop();
        await state.stop();
        expect(state.running).toBe(false);
    });

    it('returns copies of the mutable config', () => {
        const state = makeState();
        const config = state.config;
        config.name = 'mutated';
        config.disabled.push('fake');
        expect(state.config.name).toBe('bookstack-mcp');
        expect(state.config.disabled).toEqual([]);
    });

    it('clones disabled tools passed through updateConfig', async () => {
        const state = makeState();
        const disabled = ['a'];
        await state.updateConfig({ disabled });
        disabled.push('b');
        expect(state.config.disabled).toEqual(['a']);
        expect(state.disabledTools).toEqual(['a']);
    });

    it('updates config and rebuilds while stopped', async () => {
        const state = makeState();
        state.register(new StubTool('a', 'a', new ToolParameters({})));
        await state.updateConfig({ name: 'renamed', port: 0 });
        expect(state.config.name).toBe('renamed');
        expect(state.running).toBe(false);
    });

    it('restarts when config changes while running', async () => {
        const state = makeState();
        await state.start();
        await state.updateConfig({ name: 'renamed', port: 0 });
        expect(state.running).toBe(true);
        expect(state.config.name).toBe('renamed');
        await state.stop();
    });

    it('exposes the underlying server', () => {
        const state = makeState();
        expect(state.server).toBeDefined();
    });
});
