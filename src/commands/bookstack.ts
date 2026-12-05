import { arg, command, container } from '@johannes.latzel/terminal';
import type { CommandArguments, CommandContainer, CommandContext } from '@johannes.latzel/terminal';
import type { BookstackClient } from '@johannes.latzel/bookstack-client';
import type { BookstackToolConfig } from '@johannes.latzel/llm-chat-bookstack';
import { z } from 'zod';
import type { ServerConfigStore } from '../config/server-config.js';
import { errorMessage } from '../lib/errors.js';

function mask(value: string): string {
    if (!value) return '(none)';
    if (value.length <= 4) return '****';
    return `${value.slice(0, 2)}****${value.slice(-2)}`;
}

/** bookstack REPL commands. */
export function createBookstackCommands(
    client: BookstackClient,
    toolConfig: BookstackToolConfig,
    store: ServerConfigStore,
): CommandContainer {
    async function persist(): Promise<void> {
        store.config.bookstack = { ...client.currentConfig };
        store.config.bookstackTools = toolConfig;
        await store.save();
    }

    return container('bookstack', {
        description: 'manage the BookStack connection',
        children: [
            command(
                'show',
                (ctx: CommandContext) => {
                    const config = client.currentConfig;
                    ctx.stdout.write(`config file: ${store.path}\n`);
                    ctx.stdout.write(`base url: ${config.baseUrl}\n`);
                    ctx.stdout.write(`token id: ${mask(config.tokenId)}\n`);
                    ctx.stdout.write(`token secret: ${mask(config.tokenSecret)}\n`);
                    ctx.stdout.write(`timeout ms: ${config.timeoutMs}\n`);
                    ctx.stdout.write(`max retries: ${config.maxRetries}\n`);
                    ctx.stdout.write(`retry base delay ms: ${config.retryBaseDelayMs}\n`);
                    ctx.stdout.write(`retry max delay ms: ${config.retryMaxDelayMs}\n`);
                    ctx.stdout.write(`concurrency: ${config.concurrency}\n`);
                    ctx.stdout.write(`max chars: ${toolConfig.maxChars}\n`);
                    ctx.stdout.write(`max export chars: ${toolConfig.maxExportChars}\n`);
                },
                { description: 'show the BookStack connection and tool configuration' },
            ),
            command(
                'set-url',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const url = await args.require<string>('url');
                    client.setConfig({
                        ...client.currentConfig,
                        baseUrl: url.trim().replace(/\/+$/, ''),
                    });
                    await persist();
                    ctx.stdout.write(`base url set to ${client.currentConfig.baseUrl}\n`);
                },
                {
                    description: 'set the BookStack base URL',
                    arguments: [
                        arg('url', z.string(), {
                            description: 'e.g. https://bookstack.example.com',
                            position: 0,
                        }),
                    ],
                },
            ),
            command(
                'set-token',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const tokenId = await args.require<string>('tokenId');
                    const tokenSecret = await args.require<string>('tokenSecret');
                    client.setConfig({ ...client.currentConfig, tokenId, tokenSecret });
                    await persist();
                    ctx.stdout.write('BookStack API token updated\n');
                },
                {
                    description: 'set the BookStack API token id and secret',
                    arguments: [
                        arg('tokenId', z.string(), { description: 'token id', position: 0 }),
                        arg('tokenSecret', z.string(), {
                            description: 'token secret',
                            position: 1,
                        }),
                    ],
                },
            ),
            command(
                'set-timeout',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const timeoutMs = await args.require<number>('ms');
                    client.setConfig({ ...client.currentConfig, timeoutMs });
                    await persist();
                    ctx.stdout.write(`timeout set to ${timeoutMs} ms\n`);
                },
                {
                    description: 'set the BookStack request timeout in ms',
                    arguments: [
                        arg('ms', z.coerce.number().int().positive(), {
                            description: 'timeout in milliseconds',
                            position: 0,
                        }),
                    ],
                },
            ),
            command(
                'set-max-retries',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const maxRetries = await args.require<number>('count');
                    client.setConfig({ ...client.currentConfig, maxRetries });
                    await persist();
                    ctx.stdout.write(`max retries set to ${maxRetries}\n`);
                },
                {
                    description: 'set the number of 429 retries',
                    arguments: [
                        arg('count', z.coerce.number().int().positive(), {
                            description: 'retry count',
                            position: 0,
                        }),
                    ],
                },
            ),
            command(
                'set-retry-base-delay',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const retryBaseDelayMs = await args.require<number>('ms');
                    client.setConfig({ ...client.currentConfig, retryBaseDelayMs });
                    await persist();
                    ctx.stdout.write(`retry base delay set to ${retryBaseDelayMs} ms\n`);
                },
                {
                    description: 'set the 429 backoff base delay in ms',
                    arguments: [
                        arg('ms', z.coerce.number().int().positive(), {
                            description: 'base delay in milliseconds',
                            position: 0,
                        }),
                    ],
                },
            ),
            command(
                'set-retry-max-delay',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const retryMaxDelayMs = await args.require<number>('ms');
                    client.setConfig({ ...client.currentConfig, retryMaxDelayMs });
                    await persist();
                    ctx.stdout.write(`retry max delay set to ${retryMaxDelayMs} ms\n`);
                },
                {
                    description: 'set the 429 backoff delay cap in ms',
                    arguments: [
                        arg('ms', z.coerce.number().int().positive(), {
                            description: 'maximum delay in milliseconds',
                            position: 0,
                        }),
                    ],
                },
            ),
            command(
                'set-concurrency',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const concurrency = await args.require<number>('count');
                    client.setConfig({ ...client.currentConfig, concurrency });
                    await persist();
                    ctx.stdout.write(`concurrency set to ${concurrency}\n`);
                },
                {
                    description: 'set the concurrent page detail request count',
                    arguments: [
                        arg('count', z.coerce.number().int().positive(), {
                            description: 'concurrency',
                            position: 0,
                        }),
                    ],
                },
            ),
            command(
                'set-max-chars',
                async (ctx: CommandContext, args: CommandArguments) => {
                    const maxChars = await args.require<number>('chars');
                    toolConfig.maxChars = maxChars;
                    await persist();
                    ctx.stdout.write(`max chars set to ${maxChars}\n`);
                },
                {
                    description: 'set the maximum characters returned by a tool',
                    arguments: [
                        arg('chars', z.coerce.number().int().positive(), {
                            description: 'maximum characters',
                            position: 0,
                        }),
                    ],
                },
            ),
            command(
                'test',
                async (ctx: CommandContext) => {
                    try {
                        const system = await client.testConnection();
                        const name = typeof system.name === 'string' ? system.name : 'BookStack';
                        const version =
                            typeof system.version === 'string' ? system.version : 'unknown';
                        ctx.stdout.write(`connected to ${name} ${version}\n`);
                    } catch (error) {
                        ctx.stdout.write(`connection failed: ${errorMessage(error)}\n`);
                    }
                },
                { description: 'test the BookStack API connection' },
            ),
        ],
    });
}
