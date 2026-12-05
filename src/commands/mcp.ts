import { arg, command, container } from '@johannes.latzel/terminal';
import type { CommandArguments, CommandContainer, CommandContext } from '@johannes.latzel/terminal';
import { z } from 'zod';
import { MAX_TCP_PORT } from '../config/mcp.js';
import { persistSection } from '../config/server-config.js';
import type { ServerConfigStore } from '../config/server-config.js';
import type { McpServerState } from '../mcp/state.js';

/** mcp REPL commands. */
export function createMcpCommands(
    state: McpServerState,
    store: ServerConfigStore,
): CommandContainer {
    return container('mcp', {
        description: 'manage the BookStack MCP server',
        children: [
            command('start', async () => state.start(), { description: 'start the MCP server' }),
            command('stop', async () => state.stop(), { description: 'stop the MCP server' }),
            command(
                'show',
                (ctx: CommandContext) => {
                    ctx.stdout.write(`name: ${state.config.name}\n`);
                    ctx.stdout.write(`version: ${state.config.version}\n`);
                    ctx.stdout.write(`port: ${state.config.port}\n`);
                    ctx.stdout.write(`running: ${state.running}\n`);
                    ctx.stdout.write(`auto start: ${state.config.autoStart}\n`);
                },
                { description: 'show the MCP server configuration' },
            ),
            command(
                'name',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const name = await args.require<string>('value');
                    await state.updateConfig({ name });
                    await persistSection(store, 'mcp', state.config);
                    ctx.stdout.write(`name set to ${state.config.name}\n`);
                },
                {
                    description: 'set the MCP server name',
                    arguments: [
                        arg('value', z.string(), { description: 'server name', position: 0 }),
                    ],
                },
            ),
            command(
                'version',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const version = await args.require<string>('value');
                    await state.updateConfig({ version });
                    await persistSection(store, 'mcp', state.config);
                    ctx.stdout.write(`version set to ${state.config.version}\n`);
                },
                {
                    description: 'set the MCP server version',
                    arguments: [
                        arg('value', z.string(), { description: 'server version', position: 0 }),
                    ],
                },
            ),
            command(
                'port',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const port = await args.require<number>('value');
                    await state.updateConfig({ port });
                    await persistSection(store, 'mcp', state.config);
                    ctx.stdout.write(`port set to ${state.config.port}\n`);
                },
                {
                    description: 'set the MCP server port',
                    arguments: [
                        arg('value', z.coerce.number().int().positive().max(MAX_TCP_PORT), {
                            description: 'server port',
                            position: 0,
                        }),
                    ],
                },
            ),
            command(
                'auto-start',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const value = await args.require<string>('enabled');
                    const autoStart = value === 'true';
                    await state.updateConfig({ autoStart });
                    await persistSection(store, 'mcp', state.config);
                    ctx.stdout.write(`auto start set to ${autoStart}\n`);
                },
                {
                    description: 'start the server automatically on launch (true|false)',
                    arguments: [
                        arg('enabled', z.enum(['true', 'false']), {
                            description: 'true or false',
                            position: 0,
                        }),
                    ],
                },
            ),
        ],
    });
}
