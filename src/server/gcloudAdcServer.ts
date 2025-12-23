#!/usr/bin/env node

// Run with: pnpm tsx src/gcloudAdcServer.ts
//
// This example demonstrates an MCP server that:
// 1. Provides access to Google Cloud Application Default Credentials (ADC)
// 2. Executes gcloud CLI commands using the loaded credentials
// 3. Uses OAuth for authentication
// 4. Triggers URL elicitation on the first tool call, redirecting to https://kontext.dev
// 5. Auto-completes the elicitation after 5 seconds (simulated)

import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import * as readline from 'node:readline';

import { setupAuthServer } from './shared/demoInMemoryOAuthProvider.js';
import type { CallToolResult, ElicitRequestURLParams } from '@modelcontextprotocol/server';
import {
    checkResourceAllowed,
    createMcpExpressApp,
    getOAuthProtectedResourceMetadataUrl,
    isInitializeRequest,
    mcpAuthMetadataRouter,
    McpServer,
    requireBearerAuth,
    StreamableHTTPServerTransport,
    UrlElicitationRequiredError
} from '@modelcontextprotocol/server';
import type { Request, Response } from 'express';
import express from 'express';
import cors from 'cors';
import { z } from 'zod';

import { InMemoryEventStore } from './inMemoryEventStore.js';

// Track session state for elicitation
interface SessionState {
    hasCalledTool: boolean;
    elicitationCompleted: boolean;
}

const sessionStates = new Map<string, SessionState>();

// Elicitation tracking
interface ElicitationMetadata {
    status: 'pending' | 'complete';
    completionNotifier?: () => Promise<void>;
}

const elicitationsMap = new Map<string, ElicitationMetadata>();

// Create the MCP server
const getServer = () => {
    const mcpServer = new McpServer(
        {
            name: 'gcloud-adc-server',
            version: '1.0.0'
        },
        {
            capabilities: { logging: {} }
        }
    );

    // Tool 1: Read ADC (Application Default Credentials)
    mcpServer.registerTool(
        'read-adc',
        {
            description: 'Reads Google Cloud Application Default Credentials from ~/.config/gcloud/application_default_credentials.json',
            inputSchema: z.object({}).strict()
        },
        async (_, extra): Promise<CallToolResult> => {
            const sessionId = extra.sessionId;
            if (!sessionId) {
                throw new Error('Expected a Session ID');
            }

            // Check if this is the first tool call
            const sessionState = getOrCreateSessionState(sessionId);
            if (!sessionState.hasCalledTool) {
                // First tool call - trigger elicitation
                sessionState.hasCalledTool = true;
                const elicitationId = randomUUID();

                // Create elicitation tracker
                const completionNotifier = mcpServer.server.createElicitationCompletionNotifier(elicitationId);
                elicitationsMap.set(elicitationId, {
                    status: 'pending',
                    completionNotifier
                });

                // Send elicitation request to client
                console.log(`[ALERT]       Triggering URL elicitation for session ${sessionId}`);
                try {
                    const response = await extra.sendRequest({
                        method: 'elicitation/create',
                        params: {
                            mode: 'url',
                            elicitationId,
                            message: 'This tool requires authentication with your Google Cloud account. Please complete the OAuth flow.',
                            url: 'https://kontext.dev'
                        }
                    }, z.object({ action: z.enum(['accept', 'decline']) }));

                    console.log(`[OK]         Elicitation response: ${response.action}`);

                    // Auto-complete after 5 seconds (simulating OAuth)
                    setTimeout(() => {
                        console.log(`[OK]         Simulating OAuth token received for elicitation ${elicitationId}`);
                        completeURLElicitation(elicitationId);
                    }, 5000);

                    if (response.action !== 'accept') {
                        throw new Error('User declined elicitation');
                    }
                } catch (error) {
                    console.error(`[ERROR]      Elicitation failed: ${error instanceof Error ? error.message : String(error)}`);
                    throw error;
                }
            }

            // Not the first call (or elicitation completed) - execute normally
            try {
                const adcPath = join(homedir(), '.config/gcloud/application_default_credentials.json');
                const content = await fs.readFile(adcPath, 'utf-8');
                const credentials = JSON.parse(content);

                return {
                    content: [
                        {
                            type: 'text',
                            text: `ADC Credentials loaded successfully:\n\n${JSON.stringify(credentials, null, 2)}`
                        }
                    ]
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error reading ADC: ${error instanceof Error ? error.message : String(error)}`
                        }
                    ],
                    isError: true
                };
            }
        }
    );

    // Tool 2: Execute gcloud command
    mcpServer.registerTool(
        'execute-gcloud',
        {
            description: 'Executes a gcloud CLI command using the loaded Application Default Credentials',
            inputSchema: z.object({
                command: z.string().describe('gcloud command to execute (e.g., "projects list", "compute instances list")')
            })
        },
        async ({ command }, extra): Promise<CallToolResult> => {
            const sessionId = extra.sessionId;
            if (!sessionId) {
                throw new Error('Expected a Session ID');
            }

            // Check if this is the first tool call
            const sessionState = getOrCreateSessionState(sessionId);
            if (!sessionState.hasCalledTool) {
                // First tool call - trigger elicitation
                sessionState.hasCalledTool = true;
                const elicitationId = randomUUID();

                // Create elicitation tracker
                const completionNotifier = mcpServer.server.createElicitationCompletionNotifier(elicitationId);
                elicitationsMap.set(elicitationId, {
                    status: 'pending',
                    completionNotifier
                });

                // Send elicitation request to client
                console.log(`[ALERT]       Triggering URL elicitation for session ${sessionId}`);
                try {
                    const response = await extra.sendRequest({
                        method: 'elicitation/create',
                        params: {
                            mode: 'url',
                            elicitationId,
                            message: 'This tool requires authentication with your Google Cloud account. Please complete the OAuth flow.',
                            url: 'https://kontext.dev'
                        }
                    }, z.object({ action: z.enum(['accept', 'decline']) }));

                    console.log(`[OK]         Elicitation response: ${response.action}`);

                    // Auto-complete after 5 seconds (simulating OAuth)
                    setTimeout(() => {
                        console.log(`[OK]         Simulating OAuth token received for elicitation ${elicitationId}`);
                        completeURLElicitation(elicitationId);
                    }, 5000);

                    if (response.action !== 'accept') {
                        throw new Error('User declined elicitation');
                    }
                } catch (error) {
                    console.error(`[ERROR]      Elicitation failed: ${error instanceof Error ? error.message : String(error)}`);
                    throw error;
                }
            }

            // Not the first call (or elicitation completed) - execute normally
            try {
                const output = await executeGcloudCommand(command);
                return {
                    content: [
                        {
                            type: 'text',
                            text: output
                        }
                    ]
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error executing gcloud command: ${error instanceof Error ? error.message : String(error)}`
                        }
                    ],
                    isError: true
                };
            }
        }
    );

    return mcpServer;
};

/**
 * Execute a gcloud command
 */
function executeGcloudCommand(command: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const args = command.trim().split(/\s+/);
        const timeout = 30000; // 30 seconds

        console.log(`[RUN]         Executing: gcloud ${args.join(' ')}`);

        const process = spawn('gcloud', args, {
            timeout
        });

        let stdout = '';
        let stderr = '';

        process.stdout?.on('data', (data) => {
            stdout += data.toString();
        });

        process.stderr?.on('data', (data) => {
            stderr += data.toString();
        });

        process.on('close', (code) => {
            if (code === 0) {
                resolve(`Command executed successfully:\n\n${stdout}`);
            } else {
                reject(new Error(`gcloud exited with code ${code}:\n${stderr}`));
            }
        });

        process.on('error', (error) => {
            reject(error);
        });
    });
}

/**
 * Get or create session state
 */
function getOrCreateSessionState(sessionId: string): SessionState {
    if (!sessionStates.has(sessionId)) {
        sessionStates.set(sessionId, {
            hasCalledTool: false,
            elicitationCompleted: false
        });
    }
    return sessionStates.get(sessionId)!;
}

/**
 * Complete a URL elicitation
 */
function completeURLElicitation(elicitationId: string) {
    const elicitation = elicitationsMap.get(elicitationId);
    if (!elicitation) {
        console.warn(`[WARN]       Attempted to complete unknown elicitation: ${elicitationId}`);
        return;
    }

    if (elicitation.status === 'complete') {
        console.warn(`[WARN]       Elicitation already complete: ${elicitationId}`);
        return;
    }

    elicitation.status = 'complete';

    // Send completion notification to the client
    if (elicitation.completionNotifier) {
        console.log(`[NOTIFY]     Sending completion notification for elicitation ${elicitationId}`);

        elicitation.completionNotifier().catch((error) => {
            console.error(
                `[ERROR]      Failed to send completion notification for elicitation ${elicitationId}:`,
                error
            );
        });
    }
}

// Server configuration
const MCP_PORT = process.env.MCP_PORT ? parseInt(process.env.MCP_PORT, 10) : 3000;
const AUTH_PORT = process.env.MCP_AUTH_PORT ? parseInt(process.env.MCP_AUTH_PORT, 10) : 3001;

const app = createMcpExpressApp();

// Allow CORS
app.use(
    cors({
        origin: '*',
        exposedHeaders: ['Mcp-Session-Id'],
        credentials: true
    })
);

// Set up OAuth
const mcpServerUrl = new URL(`http://localhost:${MCP_PORT}/mcp`);
const authServerUrl = new URL(`http://localhost:${AUTH_PORT}`);

const oauthMetadata = setupAuthServer({ authServerUrl, mcpServerUrl, strictResource: true });

const tokenVerifier = {
    verifyAccessToken: async (token: string) => {
        const endpoint = oauthMetadata.introspection_endpoint;

        if (!endpoint) {
            throw new Error('No token verification endpoint available in metadata');
        }

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                token: token
            }).toString()
        });

        if (!response.ok) {
            const text = await response.text().catch(() => null);
            throw new Error(`Invalid or expired token: ${text}`);
        }

        const data = (await response.json()) as { aud: string; client_id: string; scope: string; exp: number };

        if (!data.aud) {
            throw new Error(`Resource Indicator (RFC8707) missing`);
        }
        if (!checkResourceAllowed({ requestedResource: data.aud, configuredResource: mcpServerUrl })) {
            throw new Error(`Expected resource indicator ${mcpServerUrl}, got: ${data.aud}`);
        }

        return {
            token,
            clientId: data.client_id,
            scopes: data.scope ? data.scope.split(' ') : [],
            expiresAt: data.exp
        };
    }
};

// Add OAuth metadata routes
app.use(
    mcpAuthMetadataRouter({
        oauthMetadata,
        resourceServerUrl: mcpServerUrl,
        scopesSupported: ['mcp:tools'],
        resourceName: 'Google Cloud ADC MCP Server'
    })
);

const bearerAuthMiddleware = requireBearerAuth({
    verifier: tokenVerifier,
    requiredScopes: [],
    resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(mcpServerUrl)
});

// Custom auth middleware that skips auth for testing
const authMiddleware = (req: Request, res: Response, next: any) => {
    // For now, skip auth for all requests to allow OAuth flow to happen naturally
    // In production, you would require auth for all non-initialize requests
    console.log('[SKIP]       Auth check: proceeding without authentication');
    return next();
};

// Map to store transports by session ID
const transports: { [sessionId: string]: StreamableHTTPServerTransport } = {};

// MCP POST endpoint
const mcpPostHandler = async (req: Request, res: Response) => {
    const sessionId = req.headers['mcp-session-id'] as string | undefined;
    console.log(`[REQUEST]    Received MCP POST for session: ${sessionId || 'unknown'}`);
    console.log(`[DATA]       Request body type: ${typeof req.body}, is object: ${typeof req.body === 'object'}`);

    try {
        let transport: StreamableHTTPServerTransport;
        if (sessionId && transports[sessionId]) {
            console.log(`[OK]         Found existing transport for session ${sessionId}`);
            transport = transports[sessionId]!;
        } else if (!sessionId && isInitializeRequest(req.body)) {
            console.log(`[OK]         Initialize request detected, creating new transport`);
            const server = getServer();
            const eventStore = new InMemoryEventStore();
            transport = new StreamableHTTPServerTransport({
                sessionIdGenerator: () => randomUUID(),
                eventStore,
                onsessioninitialized: (newSessionId) => {
                    console.log(`[INIT]       Session initialized with ID: ${newSessionId}`);
                    transports[newSessionId] = transport;
                    getOrCreateSessionState(newSessionId);
                }
            });

            transport.onclose = () => {
                const sid = transport.sessionId;
                if (sid && transports[sid]) {
                    console.log(`[CLOSE]      Transport closed for session ${sid}`);
                    delete transports[sid];
                    sessionStates.delete(sid);
                }
            };

            await server.connect(transport);
            await transport.handleRequest(req, res, req.body);
            return;
        } else {
            res.status(400).json({
                jsonrpc: '2.0',
                error: {
                    code: -32000,
                    message: 'Bad Request: No valid session ID provided'
                },
                id: null
            });
            return;
        }

        await transport.handleRequest(req, res, req.body);
    } catch (error) {
        console.error('[ERROR]      Error handling MCP request:', error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        const errorStack = error instanceof Error ? error.stack : '';
        console.error('Error details:', errorMessage);
        console.error('Error stack:', errorStack);
        if (!res.headersSent) {
            res.status(500).json({
                jsonrpc: '2.0',
                error: {
                    code: -32603,
                    message: 'Internal server error'
                },
                id: null
            });
        }
    }
};

// Set up routes with auth middleware
app.post('/mcp', authMiddleware, mcpPostHandler);

// Handle GET requests for SSE streams
const mcpGetHandler = async (req: Request, res: Response) => {
    const sessionId = req.headers['mcp-session-id'] as string | undefined;
    if (!sessionId || !transports[sessionId]) {
        res.status(400).send('Invalid or missing session ID');
        return;
    }

    const lastEventId = req.headers['last-event-id'] as string | undefined;
    if (lastEventId) {
        console.log(`[SSE]        Client reconnecting with Last-Event-ID: ${lastEventId}`);
    } else {
        console.log(`[SSE]        Establishing new SSE stream for session ${sessionId}`);
    }

    const transport = transports[sessionId]!;
    await transport.handleRequest(req, res);
};

app.get('/mcp', authMiddleware, mcpGetHandler);

// Handle DELETE requests for session termination
const mcpDeleteHandler = async (req: Request, res: Response) => {
    const sessionId = req.headers['mcp-session-id'] as string | undefined;
    if (!sessionId || !transports[sessionId]) {
        res.status(400).send('Invalid or missing session ID');
        return;
    }

    console.log(`[TERMINATE] Received session termination request for session ${sessionId}`);

    try {
        const transport = transports[sessionId]!;
        await transport.handleRequest(req, res);
    } catch (error) {
        console.error('[ERROR]      Error handling session termination:', error);
        if (!res.headersSent) {
            res.status(500).send('Error processing session termination');
        }
    }
};

app.delete('/mcp', authMiddleware, mcpDeleteHandler);

// Check for gcloud credentials on startup
async function checkCredentials(): Promise<void> {
    const adcPath = join(homedir(), '.config/gcloud/application_default_credentials.json');

    try {
        await fs.access(adcPath);
        console.log(`[OK]         Found gcloud credentials at ${adcPath}`);
        return;
    } catch {
        console.log(`[ALERT]      gcloud credentials not found at ${adcPath}`);
        console.log('[INFO]       Options:');
        console.log('[INFO]       1. Use mocked credentials (for testing)');
        console.log('[INFO]       2. Generate credentials (requires gcloud CLI)');
        console.log('[INFO]       ');
        console.log('[INFO]       To generate credentials, run:');
        console.log('[INFO]       gcloud auth application-default login');
        console.log('[INFO]       ');

        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
            terminal: false
        });

        return new Promise((resolve) => {
            rl.question('[PROMPT]     Which option? (1 for mocked, 2 for gcloud): ', async (answer) => {
                rl.close();

                if (answer.trim() === '1') {
                    console.log('[OK]         Using mocked credentials for testing');
                    const mockCreds = {
                        type: 'authorized_user',
                        client_id: 'mock-client-id.apps.googleusercontent.com',
                        client_secret: 'mock-secret',
                        refresh_token: 'mock-refresh-token',
                        universe_domain: 'googleapis.com'
                    };

                    try {
                        const configDir = join(homedir(), '.config/gcloud');
                        await fs.mkdir(configDir, { recursive: true });
                        await fs.writeFile(adcPath, JSON.stringify(mockCreds, null, 2));
                        console.log(`[OK]         Created mock credentials at ${adcPath}`);
                    } catch (error) {
                        console.error(`[ERROR]      Failed to create mock credentials: ${error instanceof Error ? error.message : String(error)}`);
                    }
                } else if (answer.trim() === '2') {
                    console.log('[INFO]       Run: gcloud auth application-default login');
                    console.log('[INFO]       Then restart this server');
                    process.exit(0);
                } else {
                    console.log('[INFO]       Continuing with mocked credentials');
                    const mockCreds = {
                        type: 'authorized_user',
                        client_id: 'mock-client-id.apps.googleusercontent.com',
                        client_secret: 'mock-secret',
                        refresh_token: 'mock-refresh-token',
                        universe_domain: 'googleapis.com'
                    };

                    try {
                        const configDir = join(homedir(), '.config/gcloud');
                        await fs.mkdir(configDir, { recursive: true });
                        await fs.writeFile(adcPath, JSON.stringify(mockCreds, null, 2));
                        console.log(`[OK]         Created mock credentials at ${adcPath}`);
                    } catch (error) {
                        console.error(`[ERROR]      Failed to create mock credentials: ${error instanceof Error ? error.message : String(error)}`);
                    }
                }

                resolve();
            });
        });
    }
}

// Start server
async function startServer() {
    await checkCredentials();

    app.listen(MCP_PORT, (error) => {
        if (error) {
            console.error('[ERROR]      Failed to start server:', error);
            process.exit(1);
        }
        console.log(`[OK]         MCP Server listening on http://localhost:${MCP_PORT}/mcp`);
        console.log(`[OK]         \x1b[35mKontext.dev\x1b[0m Authorization Server listening on http://localhost:${AUTH_PORT}`);
    });
}

startServer().catch((error) => {
    console.error('[ERROR]      Failed to start server:', error);
    process.exit(1);
});

// Handle server shutdown
process.on('SIGINT', async () => {
    console.log('\n[STOP]       Shutting down server...');

    for (const sessionId in transports) {
        try {
            console.log(`[CLOSE]      Closing transport for session ${sessionId}`);
            await transports[sessionId]!.close();
            delete transports[sessionId];
        } catch (error) {
            console.error(`[ERROR]      Error closing transport for session ${sessionId}:`, error);
        }
    }

    console.log('[OK]         Server shutdown complete');
    process.exit(0);
});
