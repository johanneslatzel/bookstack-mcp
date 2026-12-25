import { arg, command, container } from '@johannes.latzel/terminal';
import type { CommandArguments, CommandContainer, CommandContext } from '@johannes.latzel/terminal';
import { z } from 'zod';
import type { ServerConfigStore } from '../config/server-config.js';

function assertKnown(toolNames: readonly string[], name: string): void {
    if (!toolNames.includes(name)) {
        throw new Error(`unknown tool '${name}'`);
    }
}

function disabledTools(store: ServerConfigStore): string[] {
    return [...new Set(store.config.mcp.disabled)].sort();
}

/** tool config commands. */
export function createToolCommands(
    store: ServerConfigStore,
    toolNames: readonly string[],
): CommandContainer {
    return container('tool', {
        description: 'enable and disable BookStack MCP tools',
        children: [
            command(
                'show',
                (ctx: CommandContext) => {
                    ctx.stdout.write(`config file: ${store.path}\n`);
                    ctx.stdout.write(`tools (${toolNames.length}):\n`);
                    ctx.stdout.write('  enabled:\n');
                    const disabled = new Set(disabledTools(store));
                    const enabled = toolNames.filter((name) => !disabled.has(name));
                    if (enabled.length === 0) ctx.stdout.write('    - (none)\n');
                    for (const name of enabled) ctx.stdout.write(`    - ${name}\n`);
                    ctx.stdout.write('  disabled:\n');
                    const disabledList = disabledTools(store);
                    if (disabledList.length === 0) ctx.stdout.write('    - (none)\n');
                    for (const name of disabledList) ctx.stdout.write(`    - ${name}\n`);
                },
                { description: 'show known tools and their config state' },
            ),
            command(
                'enable',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const name = await args.require<string>('name');
                    assertKnown(toolNames, name);
                    store.config.mcp.disabled = disabledTools(store).filter(
                        (entry) => entry !== name,
                    );
                    await store.save();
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
                    assertKnown(toolNames, name);
                    store.config.mcp.disabled = [
                        ...new Set([...disabledTools(store), name]),
                    ].sort();
                    await store.save();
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
