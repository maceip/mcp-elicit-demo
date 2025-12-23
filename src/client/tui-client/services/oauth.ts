import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { getTokenDir } from './config.js';

export interface TokenStorage {
    serverId: string;
    accessToken?: string;
    refreshToken?: string;
    tokenType?: string;
    clientInformation?: {
        client_id?: string;
        client_secret?: string;
    };
    codeVerifier?: string;
}

export async function loadTokens(serverId: string): Promise<TokenStorage | null> {
    try {
        const tokenDir = getTokenDir();
        const tokenPath = join(tokenDir, `${serverId}.json`);
        const content = await fs.readFile(tokenPath, 'utf-8');
        return JSON.parse(content) as TokenStorage;
    } catch {
        return null;
    }
}

export async function saveTokens(serverId: string, tokens: TokenStorage): Promise<void> {
    try {
        const tokenDir = getTokenDir();
        await fs.mkdir(tokenDir, { recursive: true });
        const tokenPath = join(tokenDir, `${serverId}.json`);
        await fs.writeFile(tokenPath, JSON.stringify(tokens, null, 2));
    } catch (error) {
        console.error(`Failed to save tokens for server ${serverId}:`, error);
    }
}

export async function deleteTokens(serverId: string): Promise<void> {
    try {
        const tokenDir = getTokenDir();
        const tokenPath = join(tokenDir, `${serverId}.json`);
        await fs.unlink(tokenPath);
    } catch {
        // Ignore if file doesn't exist
    }
}

export async function clearAllTokens(): Promise<void> {
    try {
        const tokenDir = getTokenDir();
        const files = await fs.readdir(tokenDir);
        await Promise.all(
            files
                .filter((f) => f.endsWith('.json'))
                .map((f) => fs.unlink(join(tokenDir, f)))
        );
    } catch {
        // Ignore if directory doesn't exist
    }
}
