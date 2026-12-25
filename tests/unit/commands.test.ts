import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { BookstackClient } from '@johannes.latzel/bookstack-client';
import { CommandArguments } from '@johannes.latzel/terminal';
import type { CommandContainer } from '@johannes.latzel/terminal';
import { createBookstackCommands } from '../../src/commands/bookstack.js';
import { createMcpCommands } from '../../src/commands/mcp.js';
import { createToolCommands } from '../../src/commands/tool.js';
import { defaultBookstackToolConfig } from '../../src/config/tools.js';
import { ServerConfigStore } from '../../src/config/server-config.js';
import { createTempDirectory, findCommand, makeContext, output } from '../helper/index.js';

let dir: string;
let store: ServerConfigStore;

beforeEach(() => {
    dir = createTempDirectory('bookstack-mcp-cmd-');
    store = new ServerConfigStore(path.join(dir, 'config.json'));
});

afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
});

async function run(container: CommandContainer, names: string[], args: Record<string, string>) {
    const [head, ...rest] = names;
    const cmd = findCommand(container, head!, ...rest);
    const { ctx } = makeContext();
    await cmd.execute(ctx, new CommandArguments(args, null, cmd.definitions()));
    return output(ctx);
}

describe('mcp commands', () => {
    it('shows config and persists name and version', async () => {
        const container = createMcpCommands(store);
        const shown = await run(container, ['show'], {});
        expect(shown).toContain('name: bookstack-mcp');
        expect(shown).toContain('version: 0.3.0');
        expect(shown).toContain('disabled: (none)');
        expect(await run(container, ['name'], { value: 'custom' })).toContain('name set to custom');
        expect(await run(container, ['version'], { value: '2.0.0' })).toContain(
            'version set to 2.0.0',
        );
        const saved = JSON.parse(fs.readFileSync(store.path, 'utf8')) as {
            mcp: { name: string; version: string; disabled: string[] };
        };
        expect(saved.mcp).toEqual({
            name: 'custom',
            version: '2.0.0',
            disabled: [],
        });
        const updated = await run(container, ['show'], {});
        expect(updated).toContain('name: custom');
        expect(updated).toContain('version: 2.0.0');
    });
});

describe('bookstack commands', () => {
    function client(fetchFn = vi.fn<typeof fetch>()): BookstackClient {
        return new BookstackClient(
            { ...store.config.bookstack, baseUrl: 'http://wiki.local' },
            fetchFn,
        );
    }

    function commands(bs: BookstackClient): CommandContainer {
        return createBookstackCommands(bs, store.config.bookstackTools, store);
    }

    it('shows masked config and updates it', async () => {
        const bs = client();
        const container = commands(bs);
        const shown = await run(container, ['show'], {});
        expect(shown).toContain('token id: (none)');
        expect(shown).toContain('max retries: 5');
        expect(shown).toContain('retry base delay ms: 1000');
        expect(shown).toContain('retry max delay ms: 30000');
        expect(shown).toContain('concurrency: 3');
        expect(shown).toContain('max chars: 20000');
        expect(shown).toContain('max export chars: 3000000');
        expect(await run(container, ['set-url'], { url: 'http://wiki.local/' })).toContain(
            'http://wiki.local',
        );
        expect(
            await run(container, ['set-token'], { tokenId: 'abcdef', tokenSecret: 'secret' }),
        ).toContain('updated');
        expect(await run(container, ['set-timeout'], { ms: '5000' })).toContain('5000 ms');
        expect(await run(container, ['set-max-retries'], { count: '2' })).toContain(
            'max retries set to 2',
        );
        expect(await run(container, ['set-retry-base-delay'], { ms: '50' })).toContain(
            'retry base delay set to 50 ms',
        );
        expect(await run(container, ['set-retry-max-delay'], { ms: '5000' })).toContain(
            'retry max delay set to 5000 ms',
        );
        expect(await run(container, ['set-concurrency'], { count: '4' })).toContain(
            'concurrency set to 4',
        );
        expect(await run(container, ['set-max-chars'], { chars: '1234' })).toContain('1234');
        const updated = await run(container, ['show'], {});
        expect(updated).toContain('token id: ab****ef');
        expect(updated).toContain('token secret: se****et');
        const saved = JSON.parse(fs.readFileSync(store.path, 'utf8'));
        expect(saved.bookstack).toMatchObject({
            baseUrl: 'http://wiki.local',
            timeoutMs: 5000,
            maxRetries: 2,
            retryBaseDelayMs: 50,
            retryMaxDelayMs: 5000,
            concurrency: 4,
        });
        expect(saved.bookstackTools).toEqual({
            maxChars: 1234,
            maxExportChars: defaultBookstackToolConfig().maxExportChars,
        });
        expect(bs.currentConfig.maxRetries).toBe(2);
        expect(store.config.bookstackTools.maxChars).toBe(1234);
    });

    it('masks short tokens', async () => {
        const bs = client();
        bs.setConfig({ ...bs.currentConfig, tokenId: 'abc', tokenSecret: 'x' });
        const container = commands(bs);
        const shown = await run(container, ['show'], {});
        expect(shown).toContain('token id: ****');
        expect(shown).toContain('token secret: ****');
    });

    it('test reports success and failure', async () => {
        const success = client(
            vi.fn<typeof fetch>().mockImplementation(
                async () =>
                    new Response(JSON.stringify({ name: 'BookStack', version: '1' }), {
                        status: 200,
                        headers: { 'content-type': 'application/json' },
                    }),
            ),
        );
        expect(await run(commands(success), ['test'], {})).toContain('connected to BookStack 1');
        const empty = client(
            vi.fn<typeof fetch>().mockImplementation(
                async () =>
                    new Response('{}', {
                        status: 200,
                        headers: { 'content-type': 'application/json' },
                    }),
            ),
        );
        expect(await run(commands(empty), ['test'], {})).toContain(
            'connected to BookStack unknown',
        );
        const failure = client(vi.fn<typeof fetch>().mockRejectedValue(new Error('down')));
        expect(await run(commands(failure), ['test'], {})).toContain(
            'connection failed: BookStack request failed: down',
        );
    });
});

describe('tool commands', () => {
    const toolNames = ['bookstack_search', 'bookstack_create'];

    it('shows and toggles tools', async () => {
        const container = createToolCommands(store, toolNames);
        const shown = await run(container, ['show'], {});
        expect(shown).toContain('tools (2):');
        expect(shown).toContain('bookstack_search');
        expect(await run(container, ['disable'], { name: 'bookstack_search' })).toContain(
            'disabled',
        );
        expect(store.config.mcp.disabled).toEqual(['bookstack_search']);
        expect(JSON.parse(fs.readFileSync(store.path, 'utf8')).mcp.disabled).toEqual([
            'bookstack_search',
        ]);
        expect(await run(container, ['enable'], { name: 'bookstack_search' })).toContain('enabled');
        expect(store.config.mcp.disabled).toEqual([]);
        expect(JSON.parse(fs.readFileSync(store.path, 'utf8')).mcp.disabled).toEqual([]);
        await run(container, ['disable'], { name: 'bookstack_create' });
        expect(await run(container, ['show'], {})).toContain('disabled:\n    - bookstack_create');
    });

    it('rejects unknown tools', async () => {
        const container = createToolCommands(store, toolNames);
        const cmd = findCommand(container, 'disable');
        const { ctx } = makeContext();
        await expect(
            cmd.execute(ctx, new CommandArguments({ name: 'nope' }, null, cmd.definitions())),
        ).rejects.toThrow('unknown tool');
    });

    it('show handles empty enabled and disabled lists', async () => {
        const container = createToolCommands(store, []);
        const shown = await run(container, ['show'], {});
        expect(shown).toContain('enabled:\n    - (none)');
        expect(shown).toContain('disabled:\n    - (none)');
    });
});
