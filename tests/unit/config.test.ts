import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { defaultBookstackConfig } from '../../src/config/bookstack.js';
import { defaultMcpConfig } from '../../src/config/mcp.js';
import { defaultBookstackToolConfig } from '../../src/config/tools.js';
import {
    applyEnvOverrides,
    defaultServerConfig,
    loadServerConfig,
    resolveConfigPath,
    sanitizeServerConfig,
    saveServerConfig,
    ServerConfigStore,
} from '../../src/config/server-config.js';

const ENV_KEYS = [
    'BOOKSTACK_MCP_CONFIG',
    'BOOKSTACK_MCP_PORT',
    'BOOKSTACK_MCP_NAME',
    'BOOKSTACK_URL',
    'BOOKSTACK_TOKEN_ID',
    'BOOKSTACK_TOKEN_ID_FILE',
    'BOOKSTACK_TOKEN_SECRET',
    'BOOKSTACK_TOKEN_SECRET_FILE',
    'BOOKSTACK_TIMEOUT_MS',
    'BOOKSTACK_MAX_RETRIES',
    'BOOKSTACK_RETRY_BASE_DELAY_MS',
    'BOOKSTACK_RETRY_MAX_DELAY_MS',
    'BOOKSTACK_CONCURRENCY',
    'BOOKSTACK_CACHE_TTL_MS',
    'BOOKSTACK_CACHE_MAX_PAGE_DETAILS',
    'BOOKSTACK_MAX_CHARS',
    'BOOKSTACK_MAX_EXPORT_CHARS',
];

let dir: string;

beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bookstack-mcp-config-'));
    for (const key of ENV_KEYS) delete process.env[key];
});

afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
});

describe('config defaults', () => {
    it('uses port 8095 and an unset BookStack URL', () => {
        expect(defaultMcpConfig()).toEqual({
            name: 'bookstack-mcp',
            version: '0.1.1',
            port: 8095,
            autoStart: true,
            disabled: [],
        });
        expect(defaultBookstackConfig()).toEqual({
            baseUrl: '',
            tokenId: '',
            tokenSecret: '',
            timeoutMs: 10000,
            maxRetries: 5,
            retryBaseDelayMs: 1000,
            retryMaxDelayMs: 30000,
            concurrency: 3,
            cacheTtlMs: 300000,
            cacheMaxPageDetails: 1000,
        });
        expect(defaultBookstackToolConfig()).toEqual({
            maxChars: 20000,
            maxExportChars: 3000000,
        });
        expect(defaultServerConfig()).toEqual({
            mcp: defaultMcpConfig(),
            bookstack: defaultBookstackConfig(),
            bookstackTools: defaultBookstackToolConfig(),
        });
    });
});

describe('sanitizeServerConfig', () => {
    it('falls back for non-object input', () => {
        expect(sanitizeServerConfig(null)).toEqual(defaultServerConfig());
    });

    it('sanitizes valid values and strips trailing slashes', () => {
        const config = sanitizeServerConfig({
            mcp: {
                name: ' x ',
                version: ' 2 ',
                port: 9000,
                autoStart: false,
                disabled: ['b', 'a', 'b', ''],
            },
            bookstack: {
                baseUrl: ' http://wiki.local/ ',
                tokenId: ' id ',
                tokenSecret: ' secret ',
                timeoutMs: 5000,
                maxRetries: 2,
                retryBaseDelayMs: 50,
                retryMaxDelayMs: 5000,
                concurrency: 4,
                cacheTtlMs: 0,
                cacheMaxPageDetails: 0,
            },
            bookstackTools: { maxChars: 1234, maxExportChars: 5678 },
        });
        expect(config.mcp).toEqual({
            name: 'x',
            version: '2',
            port: 9000,
            autoStart: false,
            disabled: ['b', 'a'],
        });
        expect(config.bookstack).toEqual({
            baseUrl: 'http://wiki.local',
            tokenId: 'id',
            tokenSecret: 'secret',
            timeoutMs: 5000,
            maxRetries: 2,
            retryBaseDelayMs: 50,
            retryMaxDelayMs: 5000,
            concurrency: 4,
            cacheTtlMs: 0,
            cacheMaxPageDetails: 0,
        });
        expect(config.bookstackTools).toEqual({ maxChars: 1234, maxExportChars: 5678 });
    });

    it('rejects missing, empty and string numeric values', () => {
        const config = sanitizeServerConfig({
            mcp: { port: 70000 },
            bookstack: { timeoutMs: ' ', cacheTtlMs: '' },
            bookstackTools: { maxChars: '1234', maxExportChars: '' },
        });
        expect(config.mcp.port).toBe(defaultMcpConfig().port);
        expect(config.bookstack.timeoutMs).toBe(defaultBookstackConfig().timeoutMs);
        expect(config.bookstack.cacheTtlMs).toBe(defaultBookstackConfig().cacheTtlMs);
        expect(config.bookstackTools.maxChars).toBe(defaultBookstackToolConfig().maxChars);
        expect(config.bookstackTools.maxExportChars).toBe(
            defaultBookstackToolConfig().maxExportChars,
        );
    });

    it('accepts numeric cache limits', () => {
        const config = sanitizeServerConfig({
            bookstack: { cacheTtlMs: 0, cacheMaxPageDetails: 0 },
        });
        expect(config.bookstack.cacheTtlMs).toBe(0);
        expect(config.bookstack.cacheMaxPageDetails).toBe(0);
    });

    it('migrates a legacy maxChars field from the bookstack section', () => {
        const config = sanitizeServerConfig({ bookstack: { maxChars: 4321 } });
        expect(config.bookstackTools.maxChars).toBe(4321);
        expect(config.bookstack).not.toHaveProperty('maxChars');
    });

    it('handles non-object sections', () => {
        const config = sanitizeServerConfig({ mcp: 1, bookstack: 2, bookstackTools: 3 });
        expect(config.mcp).toEqual(defaultMcpConfig());
        expect(config.bookstack).toEqual(defaultBookstackConfig());
        expect(config.bookstackTools).toEqual(defaultBookstackToolConfig());
    });

    it('falls back for invalid field types', () => {
        const config = sanitizeServerConfig({
            mcp: { name: '', version: 3, port: -1, autoStart: 'yes', disabled: 'nope' },
            bookstack: {
                baseUrl: '',
                tokenId: 1,
                tokenSecret: null,
                timeoutMs: 0,
                maxRetries: -1,
                retryBaseDelayMs: 0,
                retryMaxDelayMs: -2,
                concurrency: 0,
                cacheTtlMs: null,
                cacheMaxPageDetails: -1,
            },
            bookstackTools: { maxChars: -4, maxExportChars: -5 },
        });
        expect(config).toEqual(defaultServerConfig());
    });
});

describe('applyEnvOverrides', () => {
    it('returns a copy when no env is set', () => {
        const base = defaultServerConfig();
        const next = applyEnvOverrides(base);
        expect(next).toEqual(base);
        expect(next).not.toBe(base);
    });

    it('applies every supported env override', () => {
        process.env.BOOKSTACK_MCP_PORT = '9001';
        process.env.BOOKSTACK_MCP_NAME = 'custom';
        process.env.BOOKSTACK_URL = 'http://env.local/';
        process.env.BOOKSTACK_TOKEN_ID = 'env-id';
        process.env.BOOKSTACK_TOKEN_SECRET = 'env-secret';
        process.env.BOOKSTACK_TIMEOUT_MS = '5000';
        process.env.BOOKSTACK_MAX_RETRIES = '2';
        process.env.BOOKSTACK_RETRY_BASE_DELAY_MS = '50';
        process.env.BOOKSTACK_RETRY_MAX_DELAY_MS = '5000';
        process.env.BOOKSTACK_CONCURRENCY = '4';
        process.env.BOOKSTACK_CACHE_TTL_MS = '60000';
        process.env.BOOKSTACK_CACHE_MAX_PAGE_DETAILS = '50';
        process.env.BOOKSTACK_MAX_CHARS = '1234';
        process.env.BOOKSTACK_MAX_EXPORT_CHARS = '5678';
        const next = applyEnvOverrides(defaultServerConfig());
        expect(next.mcp.port).toBe(9001);
        expect(next.mcp.name).toBe('custom');
        expect(next.bookstack).toEqual({
            baseUrl: 'http://env.local',
            tokenId: 'env-id',
            tokenSecret: 'env-secret',
            timeoutMs: 5000,
            maxRetries: 2,
            retryBaseDelayMs: 50,
            retryMaxDelayMs: 5000,
            concurrency: 4,
            cacheTtlMs: 60000,
            cacheMaxPageDetails: 50,
        });
        expect(next.bookstackTools).toEqual({ maxChars: 1234, maxExportChars: 5678 });
    });

    it('reads token files when the direct env is unset', () => {
        const idFile = path.join(dir, 'token-id');
        const secretFile = path.join(dir, 'token-secret');
        fs.writeFileSync(idFile, ' file-id \n');
        fs.writeFileSync(secretFile, 'file-secret\n');
        process.env.BOOKSTACK_TOKEN_ID_FILE = idFile;
        process.env.BOOKSTACK_TOKEN_SECRET_FILE = secretFile;
        const next = applyEnvOverrides(defaultServerConfig());
        expect(next.bookstack.tokenId).toBe('file-id');
        expect(next.bookstack.tokenSecret).toBe('file-secret');
    });

    it('prefers direct token env over token files', () => {
        const idFile = path.join(dir, 'token-id');
        const secretFile = path.join(dir, 'token-secret');
        fs.writeFileSync(idFile, 'file-id');
        fs.writeFileSync(secretFile, 'file-secret');
        process.env.BOOKSTACK_TOKEN_ID = 'env-id';
        process.env.BOOKSTACK_TOKEN_SECRET = 'env-secret';
        process.env.BOOKSTACK_TOKEN_ID_FILE = idFile;
        process.env.BOOKSTACK_TOKEN_SECRET_FILE = secretFile;
        const next = applyEnvOverrides(defaultServerConfig());
        expect(next.bookstack.tokenId).toBe('env-id');
        expect(next.bookstack.tokenSecret).toBe('env-secret');
    });

    it('throws when a token file cannot be read', () => {
        process.env.BOOKSTACK_TOKEN_SECRET_FILE = path.join(dir, 'missing');
        expect(() => applyEnvOverrides(defaultServerConfig())).toThrow('failed to read');
    });

    it('ignores invalid port and empty name/url', () => {
        process.env.BOOKSTACK_MCP_PORT = 'nope';
        process.env.BOOKSTACK_MCP_NAME = ' ';
        process.env.BOOKSTACK_URL = ' ';
        const next = applyEnvOverrides(defaultServerConfig());
        expect(next.mcp.port).toBe(8095);
        expect(next.mcp.name).toBe('bookstack-mcp');
        expect(next.bookstack.baseUrl).toBe('');
    });
});

describe('load and save', () => {
    it('loads a valid config', () => {
        const file = path.join(dir, 'config.json');
        saveServerConfig(file, defaultServerConfig());
        expect(loadServerConfig(file)).toEqual(defaultServerConfig());
    });

    it('warns and defaults when the file is missing', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(loadServerConfig(path.join(dir, 'missing.json'))).toEqual(defaultServerConfig());
        expect(warn).toHaveBeenCalled();
    });

    it('warns and defaults when JSON is invalid', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const file = path.join(dir, 'bad.json');
        fs.writeFileSync(file, '{');
        expect(loadServerConfig(file)).toEqual(defaultServerConfig());
        expect(warn).toHaveBeenCalled();
    });

    it('creates the config directory and a default file when missing', () => {
        const file = path.join(dir, 'nested', 'config.json');
        expect(fs.existsSync(file)).toBe(false);
        const store = new ServerConfigStore(file);
        expect(fs.existsSync(file)).toBe(true);
        expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual(defaultServerConfig());
        expect(store.config).toEqual(defaultServerConfig());
    });

    it('falls back when the config path cannot be created', () => {
        const blocker = path.join(dir, 'blocker');
        fs.writeFileSync(blocker, 'x');
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const store = new ServerConfigStore(path.join(blocker, 'config.json'));
        expect(store.config).toEqual(defaultServerConfig());
        expect(warn).toHaveBeenCalled();
    });

    it('store saves and reloads', async () => {
        const file = path.join(dir, 'nested', 'config.json');
        const store = new ServerConfigStore(file);
        store.config.mcp.port = 9999;
        await store.save();
        expect(new ServerConfigStore(file).config.mcp.port).toBe(9999);
    });
});

describe('resolveConfigPath', () => {
    it('honors BOOKSTACK_MCP_CONFIG', () => {
        process.env.BOOKSTACK_MCP_CONFIG = '/tmp/custom.json';
        expect(resolveConfigPath()).toBe('/tmp/custom.json');
    });

    it('defaults to the config file under the home directory', () => {
        expect(resolveConfigPath()).toBe(
            path.join(os.homedir(), '.config', 'bookstack-mcp', 'config.json'),
        );
    });
});
