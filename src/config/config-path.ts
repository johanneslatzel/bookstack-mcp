import * as os from 'node:os';
import * as path from 'node:path';
import { env } from '../lib/env.js';

/** Directory name under the home config directory. */
const CONFIG_DIR = 'bookstack-mcp';

/** Config file name inside the home config directory. */
const CONFIG_FILE = 'config.json';

/** Default config home under the user's home directory. */
const DEFAULT_CONFIG_HOME = path.join(os.homedir(), '.config');

/** Resolves the config path: BOOKSTACK_MCP_CONFIG or `~/.config/bookstack-mcp/config.json`. */
export function resolveConfigPath(): string {
    return (
        env.optionalString('BOOKSTACK_MCP_CONFIG') ??
        path.join(DEFAULT_CONFIG_HOME, CONFIG_DIR, CONFIG_FILE)
    );
}
