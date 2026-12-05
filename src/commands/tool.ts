import { arg, command, container } from '@johannes.latzel/terminal';
import type { CommandArguments, CommandContainer, CommandContext } from '@johannes.latzel/terminal';
import { z } from 'zod';
import { persistSection } from '../config/server-config.js';
import type { ServerConfigStore } from '../config/server-config.js';
import type { McpServerState } from '../mcp/state.js';

function assertKnown(state: McpServerState, name: string): void {
    if (!state.toolNames.includes(name)) {
        throw new Error(`unknown tool '${name}'`);
    }
}

/** tool REPL commands. */
export function createToolCommands(
    state: McpServerState,
    store: ServerConfigStore,
): CommandContainer {
    return container('tool', {
        description: 'enable and disable BookStack MCP tools',
        children: [
            command(
                'show',
                (ctx: CommandContext) => {
                    ctx.stdout.write(`config file: ${store.path}\n`);
                    ctx.stdout.write(`tools (${state.toolNames.length}):\n`);
                    ctx.stdout.write('  enabled:\n');
                    const enabled = state.toolNames.filter((name) => state.isEnabled(name));
                    if (enabled.length === 0) ctx.stdout.write('    - (none)\n');
                    for (const name of enabled) ctx.stdout.write(`    - ${name}\n`);
                    ctx.stdout.write('  disabled:\n');
                    if (state.disabledTools.length === 0) ctx.stdout.write('    - (none)\n');
                    for (const name of state.disabledTools) ctx.stdout.write(`    - ${name}\n`);
                },
                { description: 'show registered tools and their state' },
            ),
            command(
                'enable',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const name = await args.require<string>('name');
                    assertKnown(state, name);
                    state.enable(name);
                    await persistSection(store, 'mcp', state.config);
                    ctx.stdout.write(`enabled ${name}\n`);
                },
                {
                    description: 'enable a tool',
                    arguments: [arg('name', z.string(), { description: 'tool name', position: 0 })],
                },
            ),
            command(
                'disable',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const name = await args.require<string>('name');
                    assertKnown(state, name);
                    state.disable(name);
                    await persistSection(store, 'mcp', state.config);
                    ctx.stdout.write(`disabled ${name}\n`);
                },
                {
                    description: 'disable a tool',
                    arguments: [arg('name', z.string(), { description: 'tool name', position: 0 })],
                },
            ),
        ],
    });
}
