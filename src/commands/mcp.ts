import { arg, command, container } from '@johannes.latzel/terminal';
import type { CommandArguments, CommandContainer, CommandContext } from '@johannes.latzel/terminal';
import { z } from 'zod';
import type { ServerConfigStore } from '../config/server-config.js';

/** mcp config commands. */
export function createMcpCommands(store: ServerConfigStore): CommandContainer {
    return container('mcp', {
        description: 'manage the BookStack MCP settings',
        children: [
            command(
                'show',
                (ctx: CommandContext) => {
                    ctx.stdout.write(`config file: ${store.path}\n`);
                    ctx.stdout.write(`name: ${store.config.mcp.name}\n`);
                    ctx.stdout.write(`version: ${store.config.mcp.version}\n`);
                    ctx.stdout.write(
                        `disabled: ${store.config.mcp.disabled.join(', ') || '(none)'}\n`,
                    );
                },
                { description: 'show the MCP server configuration' },
            ),
            command(
                'name',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const name = await args.require<string>('value');
                    store.config.mcp.name = name;
                    await store.save();
                    ctx.stdout.write(`name set to ${store.config.mcp.name}\n`);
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
                    store.config.mcp.version = version;
                    await store.save();
                    ctx.stdout.write(`version set to ${store.config.mcp.version}\n`);
                },
                {
                    description: 'set the MCP server version',
                    arguments: [
                        arg('value', z.string(), { description: 'server version', position: 0 }),
                    ],
                },
            ),
        ],
    });
}
