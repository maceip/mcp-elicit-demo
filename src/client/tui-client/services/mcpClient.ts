import { createServer } from 'node:http';
import type { Client, StreamableHTTPClientTransport, Tool } from '@modelcontextprotocol/client';
import {
    Client as MCPClient,
    ElicitRequestSchema,
    ElicitationCompleteNotificationSchema,
    ErrorCode,
    ListToolsResultSchema,
    McpError,
    StreamableHTTPClientTransport as MCPStreamableHTTPClientTransport,
    UnauthorizedError
} from '@modelcontextprotocol/client';
import type {
    ElicitRequest,
    ElicitRequestURLParams,
    OAuthClientMetadata
} from '@modelcontextprotocol/client';
import { InMemoryOAuthClientProvider } from '../../shared/simpleOAuthClientProvider.js';
import { loadTokens, saveTokens, deleteTokens } from './oauth.js';
import { openBrowser } from './browser.js';
import type { ServerConfig } from '../state/types.js';

export async function createMCPClient(
    serverConfig: ServerConfig,
    callbackUrl: string,
    onElicitation: (request: ElicitRequest) => Promise<any>,
    onLog: (message: string) => void
): Promise<{ client: Client; transport: StreamableHTTPClientTransport; tools: Tool[] }> {
    onLog(`Connecting to ${serverConfig.name}...`);

    // Load cached tokens
    const tokenCache = await loadTokens(serverConfig.id);

    // Create OAuth provider
    const clientMetadata: OAuthClientMetadata = {
        client_name: serverConfig.clientMetadata?.client_name || 'MCP TUI Client',
        redirect_uris: serverConfig.clientMetadata?.redirect_uris || [callbackUrl],
        grant_types: serverConfig.clientMetadata?.grant_types || ['authorization_code', 'refresh_token'],
        response_types: serverConfig.clientMetadata?.response_types || ['code'],
        token_endpoint_auth_method: serverConfig.clientMetadata?.token_endpoint_auth_method || 'client_secret_post'
    };

    const oauthProvider = new InMemoryOAuthClientProvider(callbackUrl, clientMetadata, (redirectUrl: URL) => {
        onLog(`Opening browser for OAuth: ${redirectUrl}`);
        openBrowser(redirectUrl.toString()).catch(() => {});
    });

    // Restore cached tokens
    if (tokenCache) {
        if (tokenCache.accessToken) {
            oauthProvider.saveTokens({
                access_token: tokenCache.accessToken,
                refresh_token: tokenCache.refreshToken,
                token_type: tokenCache.tokenType || 'Bearer'
            });
        }
        if (tokenCache.clientInformation && tokenCache.clientInformation.client_id) {
            oauthProvider.saveClientInformation(tokenCache.clientInformation as any);
        }
        if (tokenCache.codeVerifier) {
            oauthProvider.saveCodeVerifier(tokenCache.codeVerifier);
        }
    }

    // Create client
    const client = new MCPClient(
        { name: 'mcp-tui-client', version: '1.0.0' },
        {
            capabilities: {
                elicitation: { url: {} }
            }
        }
    );

    // Set up elicitation handler
    client.setRequestHandler(ElicitRequestSchema, onElicitation);

    // Set up notification handler for elicitation completion
    client.setNotificationHandler(ElicitationCompleteNotificationSchema, (notification) => {
        onLog(`Elicitation ${notification.params.elicitationId} completed`);
    });

    // Create transport
    const transport = new MCPStreamableHTTPClientTransport(
        new URL(serverConfig.url),
        {
            authProvider: oauthProvider,
            requestInit: {
                headers: {
                    'Accept': 'application/json, text/event-stream'
                }
            }
        }
    );

    // Attempt connection
    await attemptConnection(client, transport, oauthProvider, serverConfig.id, callbackUrl, onLog);

    // Fetch tools
    const toolsResult = await client.request({ method: 'tools/list', params: {} }, ListToolsResultSchema);

    onLog(`Connected successfully. Found ${toolsResult.tools.length} tools.`);

    return {
        client,
        transport,
        tools: toolsResult.tools
    };
}

async function attemptConnection(
    client: Client,
    transport: StreamableHTTPClientTransport,
    oauthProvider: any,
    serverId: string,
    callbackUrl: string,
    onLog: (message: string) => void
): Promise<void> {
    try {
        await client.connect(transport);

        // Save tokens after successful connection
        const tokens = oauthProvider.tokens();
        const clientInfo = oauthProvider.clientInformation();

        if (tokens || clientInfo) {
            await saveTokens(serverId, {
                serverId,
                accessToken: tokens?.access_token,
                refreshToken: tokens?.refresh_token,
                tokenType: tokens?.token_type,
                clientInformation: clientInfo
            });
        }
    } catch (error) {
        if (error instanceof UnauthorizedError) {
            onLog('OAuth required. Waiting for authorization...');
            const authCode = await waitForOAuthCallback(callbackUrl);
            await transport.finishAuth(authCode);
            onLog('Authorization received. Connection established.');

            // Save tokens after OAuth flow
            const tokens = oauthProvider.tokens();
            const clientInfo = oauthProvider.clientInformation();

            if (tokens || clientInfo) {
                await saveTokens(serverId, {
                    serverId,
                    accessToken: tokens?.access_token,
                    refreshToken: tokens?.refresh_token,
                    tokenType: tokens?.token_type,
                    clientInformation: clientInfo
                });
            }
        } else {
            throw error;
        }
    }
}

function waitForOAuthCallback(callbackUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const url = new URL(callbackUrl);
        const port = parseInt(url.port || '8090', 10);

        const server = createServer((req, res) => {
            if (req.url?.includes('/favicon.ico')) {
                res.writeHead(404);
                res.end();
                return;
            }

            const parsedUrl = new URL(req.url || '', `http://localhost:${port}`);
            const code = parsedUrl.searchParams.get('code');
            const error = parsedUrl.searchParams.get('error');

            if (code) {
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end(`
<html>
<body style="font-family: sans-serif; text-align: center; margin-top: 100px;">
<h1>Authorization Successful!</h1>
<p>You can close this window and return to the MCP client.</p>
<script>setTimeout(() => window.close(), 3000);</script>
</body>
</html>`);
                resolve(code);
                setTimeout(() => server.close(), 5000);
            } else if (error) {
                res.writeHead(400);
                res.end(`<html><body><h1>Error: ${error}</h1></body></html>`);
                reject(new Error(`OAuth error: ${error}`));
            }
        });

        server.listen(port, () => {
            // Server is ready
        });
    });
}

export async function disconnectClient(transport: StreamableHTTPClientTransport): Promise<void> {
    try {
        await transport.close();
    } catch {
        // Ignore errors
    }
}
