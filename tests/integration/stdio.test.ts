import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as readline from 'node:readline';
import { startMockBookstack } from '../helper/mock-bookstack.js';

const TSX_CLI = path.resolve('node_modules/tsx/dist/cli.mjs');
const STDIO_BIN = path.resolve('src/bin/stdio.ts');
const CONSOLE_BIN = path.resolve('src/bin/console.ts');
const TEST_TIMEOUT = 30000;
const WAIT_TIMEOUT = 15000;

const ENV_KEYS = [
    'BOOKSTACK_URL',
    'BOOKSTACK_TOKEN_ID',
    'BOOKSTACK_TOKEN_SECRET',
    'BOOKSTACK_TOKEN_ID_FILE',
    'BOOKSTACK_TOKEN_SECRET_FILE',
    'BOOKSTACK_MCP_CONFIG',
];

const TOOL_NAMES = [
    'bookstack_create',
    'bookstack_delete',
    'bookstack_export',
    'bookstack_get',
    'bookstack_list',
    'bookstack_move',
    'bookstack_page_append',
    'bookstack_page_edit',
    'bookstack_page_outline',
    'bookstack_page_read',
    'bookstack_recent_changes',
    'bookstack_search',
    'bookstack_shelf_add_books',
    'bookstack_shelf_order_books',
    'bookstack_shelf_remove_books',
    'bookstack_update',
];

interface JsonRpcMessage {
    id?: number;
    result?: {
        tools?: Array<{ name: string }>;
        content?: Array<{ type: string; text?: string }>;
    };
    error?: { message?: string };
}

interface StdioProcess {
    child: ChildProcessWithoutNullStreams;
    messages: JsonRpcMessage[];
    invalidLines: string[];
    closed: Promise<{ code: number | null; stderr: string }>;
}

let dir: string;
let running: ChildProcessWithoutNullStreams[];

beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bookstack-mcp-stdio-'));
    running = [];
});

afterEach(() => {
    for (const child of running) {
        if (child.exitCode === null) child.kill('SIGKILL');
    }
    fs.rmSync(dir, { recursive: true, force: true });
});

function cleanEnv(overrides: Record<string, string | undefined>): NodeJS.ProcessEnv {
    const env: NodeJS.ProcessEnv = { ...process.env };
    for (const key of ENV_KEYS) delete env[key];
    for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined) delete env[key];
        else env[key] = value;
    }
    return env;
}

function startStdio(env: NodeJS.ProcessEnv, cwd = process.cwd()): StdioProcess {
    const child = spawn(process.execPath, [TSX_CLI, STDIO_BIN], {
        cwd,
        env,
        stdio: ['pipe', 'pipe', 'pipe'],
    });
    running.push(child);
    const messages: JsonRpcMessage[] = [];
    const invalidLines: string[] = [];
    let stderr = '';
    const reader = readline.createInterface({ input: child.stdout });
    reader.on('line', (line) => {
        try {
            // The stdio transport emits only JSON-RPC messages.
            messages.push(JSON.parse(line) as JsonRpcMessage);
        } catch {
            invalidLines.push(line);
        }
    });
    child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString();
    });
    const closed = new Promise<{ code: number | null; stderr: string }>((resolve) => {
        child.on('exit', (code) => {
            resolve({ code, stderr });
        });
    });
    return { child, messages, invalidLines, closed };
}

function send(child: ChildProcessWithoutNullStreams, message: object): void {
    child.stdin.write(`${JSON.stringify(message)}\n`);
}

async function listTools(proc: StdioProcess): Promise<string[]> {
    send(proc.child, {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
            protocolVersion: '2025-06-18',
            capabilities: {},
            clientInfo: { name: 'integration', version: '1.0.0' },
        },
    });
    await vi.waitFor(
        () => {
            expect(proc.messages.some((message) => message.id === 1)).toBe(true);
        },
        { timeout: WAIT_TIMEOUT },
    );
    send(proc.child, { jsonrpc: '2.0', method: 'notifications/initialized' });
    send(proc.child, { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
    await vi.waitFor(
        () => {
            expect(proc.messages.some((message) => message.id === 2)).toBe(true);
        },
        { timeout: WAIT_TIMEOUT },
    );
    expect(proc.invalidLines).toEqual([]);
    const response = proc.messages.find((message) => message.id === 2);
    return response?.result?.tools?.map((tool) => tool.name) ?? [];
}

async function callTool(
    proc: StdioProcess,
    name: string,
    args: Record<string, unknown>,
): Promise<string> {
    const id = 3 + proc.messages.filter((message) => (message.id ?? 0) >= 3).length;
    send(proc.child, {
        jsonrpc: '2.0',
        id,
        method: 'tools/call',
        params: { name, arguments: args },
    });
    await vi.waitFor(
        () => {
            expect(proc.messages.some((message) => message.id === id)).toBe(true);
        },
        { timeout: WAIT_TIMEOUT },
    );
    const response = proc.messages.find((message) => message.id === id);
    return response?.result?.content?.find((item) => item.type === 'text')?.text ?? '';
}

async function stop(proc: StdioProcess): Promise<{ code: number | null; stderr: string }> {
    proc.child.stdin.end();
    return proc.closed;
}

describe('stdio bin', () => {
    it(
        'initializes and lists the BookStack tools',
        async () => {
            const proc = startStdio(
                cleanEnv({
                    BOOKSTACK_URL: 'http://localhost:6875',
                    BOOKSTACK_TOKEN_ID: 'id',
                    BOOKSTACK_TOKEN_SECRET: 'secret',
                    BOOKSTACK_MCP_CONFIG: path.join(dir, 'config.json'),
                }),
            );
            expect([...(await listTools(proc))].sort()).toEqual(TOOL_NAMES);
            const exit = await stop(proc);
            expect(exit.code).toBe(0);
        },
        TEST_TIMEOUT,
    );

    it(
        'reads the token from files',
        async () => {
            const idFile = path.join(dir, 'token-id');
            const secretFile = path.join(dir, 'token-secret');
            fs.writeFileSync(idFile, 'file-id\n');
            fs.writeFileSync(secretFile, 'file-secret\n');
            const proc = startStdio(
                cleanEnv({
                    BOOKSTACK_URL: 'http://localhost:6875',
                    BOOKSTACK_TOKEN_ID_FILE: idFile,
                    BOOKSTACK_TOKEN_SECRET_FILE: secretFile,
                    BOOKSTACK_MCP_CONFIG: path.join(dir, 'config.json'),
                }),
            );
            expect(await listTools(proc)).toContain('bookstack_search');
            await stop(proc);
        },
        TEST_TIMEOUT,
    );

    it(
        'exits with a clear message when credentials are missing',
        async () => {
            const proc = startStdio(
                cleanEnv({ BOOKSTACK_MCP_CONFIG: path.join(dir, 'missing.json') }),
            );
            const exit = await proc.closed;
            expect(exit.code).toBe(1);
            expect(exit.stderr).toContain('missing required settings');
        },
        TEST_TIMEOUT,
    );

    it(
        'reports a missing token file',
        async () => {
            const proc = startStdio(
                cleanEnv({
                    BOOKSTACK_URL: 'http://localhost:6875',
                    BOOKSTACK_TOKEN_ID: 'id',
                    BOOKSTACK_TOKEN_SECRET_FILE: path.join(dir, 'missing-secret'),
                    BOOKSTACK_MCP_CONFIG: path.join(dir, 'config.json'),
                }),
            );
            const exit = await proc.closed;
            expect(exit.code).toBe(1);
            expect(exit.stderr).toContain('failed to read');
        },
        TEST_TIMEOUT,
    );

    it(
        'loads .env in console mode and provides config and connection commands without a listener',
        async () => {
            const mock = await startMockBookstack({
                'GET /api/system': () => ({ name: 'MockBookStack', version: '2.0' }),
            });
            try {
                const cwd = path.join(dir, 'console-project');
                fs.mkdirSync(cwd);
                const configPath = path.join(dir, 'console-config.json');
                fs.writeFileSync(
                    path.join(cwd, '.env'),
                    [
                        `BOOKSTACK_URL=${mock.baseUrl}`,
                        'BOOKSTACK_TOKEN_ID=id',
                        'BOOKSTACK_TOKEN_SECRET=secret',
                        `BOOKSTACK_MCP_CONFIG=${configPath}`,
                        '',
                    ].join('\n'),
                );
                const child = spawn(process.execPath, [TSX_CLI, CONSOLE_BIN], {
                    cwd,
                    env: cleanEnv({}),
                    stdio: ['pipe', 'pipe', 'pipe'],
                });
                running.push(child);
                let stdout = '';
                let stderr = '';
                child.stdout.on('data', (chunk: Buffer) => {
                    stdout += chunk.toString();
                });
                child.stderr.on('data', (chunk: Buffer) => {
                    stderr += chunk.toString();
                });
                const closed = new Promise<number | null>((resolve) => {
                    child.on('exit', (code) => resolve(code));
                });
                await vi.waitFor(
                    () => {
                        expect(stdout).toContain('> ');
                    },
                    { timeout: WAIT_TIMEOUT },
                );
                child.stdin.write(
                    [
                        'mcp show',
                        'tool show',
                        'bookstack test',
                        'bookstack set-max-retries 2',
                        'tool disable bookstack_delete',
                        'mcp name console-test',
                        'exit',
                        '',
                    ].join('\n'),
                );
                expect(await closed).toBe(0);
                expect(stderr).not.toContain('listening on port');
                expect(stdout).toContain('name: bookstack-mcp');
                expect(stdout).toContain('tools (16):');
                expect(stdout).toContain('connected to MockBookStack 2.0');
                expect(stdout).toContain('max retries set to 2');
                expect(stdout).toContain('disabled bookstack_delete');
                expect(stdout).toContain('name set to console-test');
                const saved = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                expect(saved.bookstack.maxRetries).toBe(2);
                expect(saved.mcp).toMatchObject({
                    name: 'console-test',
                    disabled: ['bookstack_delete'],
                });
                expect(saved.mcp).not.toHaveProperty('port');
                expect(saved.mcp).not.toHaveProperty('autoStart');
                expect(mock.requests.map((request) => `${request.method} ${request.path}`)).toEqual(
                    ['GET /api/system'],
                );
            } finally {
                await mock.close();
            }
        },
        TEST_TIMEOUT,
    );

    it(
        'ignores a project .env in stdio mode',
        async () => {
            const cwd = path.join(dir, 'project');
            fs.mkdirSync(cwd);
            fs.writeFileSync(
                path.join(cwd, '.env'),
                'BOOKSTACK_URL=http://localhost:6875\nBOOKSTACK_TOKEN_ID=id\nBOOKSTACK_TOKEN_SECRET=secret\n',
            );
            const proc = startStdio(
                cleanEnv({ BOOKSTACK_MCP_CONFIG: path.join(dir, 'missing.json') }),
                cwd,
            );
            const exit = await proc.closed;
            expect(exit.code).toBe(1);
            expect(exit.stderr).toContain('missing required settings');
        },
        TEST_TIMEOUT,
    );

    it(
        'calls move and shelf tools through the stdio server',
        async () => {
            const mock = await startMockBookstack({
                'PUT /api/pages/4': (body) => ({ id: 4, name: 'Page', ...(body as object) }),
                'GET /api/shelves/1': () => ({
                    id: 1,
                    name: 'Shelf',
                    books: [{ id: 1 }, { id: 2 }],
                }),
                'PUT /api/shelves/1': (body) => ({
                    id: 1,
                    name: 'Shelf',
                    books: (body as { books: number[] }).books.map((id) => ({ id })),
                }),
            });
            try {
                const proc = startStdio(
                    cleanEnv({
                        BOOKSTACK_URL: mock.baseUrl,
                        BOOKSTACK_TOKEN_ID: 'id',
                        BOOKSTACK_TOKEN_SECRET: 'secret',
                        BOOKSTACK_MCP_CONFIG: path.join(dir, 'api-config.json'),
                    }),
                );
                expect(await listTools(proc)).toContain('bookstack_move');
                const move = await callTool(proc, 'bookstack_move', {
                    entity: 'page',
                    id: 4,
                    book_id: 3,
                });
                expect(move).toContain('"book_id": 3');
                const add = await callTool(proc, 'bookstack_shelf_add_books', {
                    shelf_id: 1,
                    books: [2, 3],
                });
                expect(add).toContain('"books"');
                expect(mock.requests.map((request) => `${request.method} ${request.path}`)).toEqual(
                    ['PUT /api/pages/4', 'GET /api/shelves/1', 'PUT /api/shelves/1'],
                );
                expect(mock.requests[2]?.body).toEqual({ books: [1, 2, 3] });
                const exit = await stop(proc);
                expect(exit.code).toBe(0);
            } finally {
                await mock.close();
            }
        },
        TEST_TIMEOUT,
    );
});
