import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import * as fs from 'node:fs';
import * as net from 'node:net';
import * as os from 'node:os';
import * as path from 'node:path';
import * as readline from 'node:readline';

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
    'BOOKSTACK_MCP_NONINTERACTIVE',
];

const TOOL_NAMES = [
    'bookstack_create',
    'bookstack_delete',
    'bookstack_export',
    'bookstack_get',
    'bookstack_list',
    'bookstack_search',
    'bookstack_update',
];

interface JsonRpcMessage {
    id?: number;
    result?: { tools?: Array<{ name: string }> };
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

async function freePort(): Promise<number> {
    return new Promise((resolve, reject) => {
        const server = net.createServer();
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const address = server.address();
            const port = typeof address === 'object' && address !== null ? address.port : 0;
            server.close(() => resolve(port));
        });
    });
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
        'loads .env in console mode and honors BOOKSTACK_MCP_NONINTERACTIVE',
        async () => {
            const cwd = path.join(dir, 'console-project');
            fs.mkdirSync(cwd);
            const port = await freePort();
            const configPath = path.join(dir, 'console-config.json');
            fs.writeFileSync(
                path.join(cwd, '.env'),
                [
                    'BOOKSTACK_MCP_NONINTERACTIVE=1',
                    `BOOKSTACK_MCP_PORT=${port}`,
                    'BOOKSTACK_URL=http://localhost:6875',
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
            let stderr = '';
            child.stderr.on('data', (chunk: Buffer) => {
                stderr += chunk.toString();
            });
            const closed = new Promise<number | null>((resolve) => {
                child.on('exit', (code) => resolve(code));
            });
            await vi.waitFor(
                () => {
                    expect(stderr).toContain(`listening on port ${port}`);
                },
                { timeout: WAIT_TIMEOUT },
            );
            child.kill('SIGTERM');
            expect(await closed).toBe(0);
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
});
