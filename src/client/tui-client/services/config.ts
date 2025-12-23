import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import type { ClientConfig, ServerConfig } from '../state/types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_CONFIG_FILE = join(__dirname, '../../../mcp-client-config.json');
const CONFIG_DIR = join(homedir(), '.mcp-client');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');
const TOKEN_DIR = join(CONFIG_DIR, 'tokens');

export async function loadConfig(): Promise<ClientConfig> {
    // First try to load from repo config (for development/default setup)
    try {
        const content = await fs.readFile(REPO_CONFIG_FILE, 'utf-8');
        const config = JSON.parse(content) as ClientConfig;
        // Fill in defaults for missing fields
        return {
            version: config.version ?? '1.0.0',
            servers: config.servers ?? [],
            oauth: config.oauth ?? {
                callbackPort: 8090,
                callbackPath: '/callback'
            },
            ui: config.ui ?? {
                theme: 'dark',
                showHelp: true
            }
        };
    } catch {
        // Fall back to home directory config
    }

    try {
        await fs.mkdir(CONFIG_DIR, { recursive: true });
        const content = await fs.readFile(CONFIG_FILE, 'utf-8');
        return JSON.parse(content) as ClientConfig;
    } catch {
        // Return default config if not found
        return {
            version: '1.0.0',
            servers: [],
            oauth: {
                callbackPort: 8090,
                callbackPath: '/callback'
            },
            ui: {
                theme: 'dark',
                showHelp: true
            }
        };
    }
}

export async function saveConfig(config: ClientConfig): Promise<void> {
    await fs.mkdir(CONFIG_DIR, { recursive: true });
    await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2));
}

export async function addServerToConfig(server: ServerConfig): Promise<void> {
    const config = await loadConfig();

    // Remove if exists with same ID
    config.servers = config.servers.filter((s) => s.id !== server.id);

    // Add new server
    config.servers.push(server);
    await saveConfig(config);
}

export async function removeServerFromConfig(serverId: string): Promise<void> {
    const config = await loadConfig();
    config.servers = config.servers.filter((s) => s.id !== serverId);
    await saveConfig(config);
}

export function getConfigDir(): string {
    return CONFIG_DIR;
}

export function getTokenDir(): string {
    return TOKEN_DIR;
}

export function getCallbackUrl(config: ClientConfig): string {
    const port = config.oauth.callbackPort;
    const path = config.oauth.callbackPath || '/callback';
    return `http://localhost:${port}${path}`;
}
