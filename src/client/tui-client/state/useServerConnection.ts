import { useCallback } from 'react';
import type { ServerConfig, AppState } from './types.js';
import { createMCPClient, disconnectClient } from '../services/mcpClient.js';
import { deleteTokens } from '../services/oauth.js';
import { getCallbackUrl } from '../services/config.js';
import type { ElicitRequest, CallToolRequest } from '@modelcontextprotocol/client';
import { CallToolResultSchema, ErrorCode, McpError } from '@modelcontextprotocol/client';

export interface ServerConnectionHandlers {
    connectServer: (serverId: string) => Promise<void>;
    disconnectServer: (serverId: string) => void;
    executeTool: (serverId: string, toolName: string, args: Record<string, unknown>) => Promise<void>;
    handleElicitation: (elicitationId: string, accept: boolean) => void;
}

// Map to store elicitation response callbacks
const elicitationCallbacks = new Map<string, {
    resolve: (action: 'accept' | 'decline') => void;
    reject: (error: Error) => void;
}>();

export function registerElicitationResponse(elicitationId: string, action: 'accept' | 'decline') {
    const callback = elicitationCallbacks.get(elicitationId);
    if (callback) {
        callback.resolve(action);
        elicitationCallbacks.delete(elicitationId);
    }
}

export function useServerConnection(
    state: AppState,
    updateServerStatus: (serverId: string, status: any, error?: string) => void,
    updateServerClient: (serverId: string, client: any, transport: any, tools: any[]) => void,
    setToolExecuting: (executing: boolean) => void,
    setToolResult: (result: any) => void,
    setToolError: (error: string) => void,
    addLog: (level: 'info' | 'warn' | 'error' | 'debug', message: string, serverId?: string) => void,
    addPendingElicitation: (elicitation: any) => void,
    updateElicitationStatus: (id: string, status: 'pending' | 'accepted' | 'declined' | 'completed') => void
): ServerConnectionHandlers {
    const connectServer = useCallback(
        async (serverId: string) => {
            const serverConfig = state.config.servers.find((s) => s.id === serverId);
            if (!serverConfig) {
                addLog('error', `Server config not found: ${serverId}`);
                return;
            }

            updateServerStatus(serverId, 'connecting');
            addLog('info', `Connecting to ${serverConfig.name}...`, serverId);

            try {
                const callbackUrl = getCallbackUrl(state.config);

                const { client, transport, tools } = await createMCPClient(
                    serverConfig,
                    callbackUrl,
                    async (request: ElicitRequest) => {
                        // Handle elicitation request
                        const params = request.params as any;
                        const elicitationId = params.elicitationId;
                        addLog('info', `URL Elicitation requested: ${params.message}`, serverId);

                        // Add to pending elicitations
                        addPendingElicitation({
                            id: elicitationId,
                            url: params.url,
                            message: params.message,
                            serverId,
                            timestamp: Date.now(),
                            status: 'pending'
                        });

                        // Wait for user to respond via modal
                        return new Promise<{ action: 'accept' | 'decline' }>((resolve, reject) => {
                            // Store the callback so the modal can call it
                            elicitationCallbacks.set(elicitationId, { resolve: (action) => resolve({ action }), reject });
                            // Set a timeout in case user doesn't respond
                            setTimeout(() => {
                                if (elicitationCallbacks.has(elicitationId)) {
                                    elicitationCallbacks.delete(elicitationId);
                                    reject(new Error('Elicitation timeout'));
                                }
                            }, 300000); // 5 minute timeout
                        });
                    },
                    (message: string) => addLog('info', message, serverId)
                );

                updateServerClient(serverId, client, transport, tools);
                addLog('info', `Connected! Found ${tools.length} tools`, serverId);
            } catch (error) {
                const errorMsg = error instanceof Error ? error.message : String(error);
                updateServerStatus(serverId, 'error', errorMsg);
                addLog('error', `Failed to connect: ${errorMsg}`, serverId);
            }
        },
        [state, updateServerStatus, updateServerClient, addLog, addPendingElicitation]
    );

    const disconnectServer = useCallback(
        (serverId: string) => {
            const server = state.servers.get(serverId);
            if (server?.transport) {
                disconnectClient(server.transport).catch(() => {});
            }
            updateServerStatus(serverId, 'disconnected');
            addLog('info', 'Disconnected', serverId);
        },
        [state, updateServerStatus, addLog]
    );

    const executeTool = useCallback(
        async (serverId: string, toolName: string, args: Record<string, unknown>) => {
            const server = state.servers.get(serverId);
            if (!server?.client) {
                setToolError('Server not connected');
                return;
            }

            setToolExecuting(true);
            addLog('info', `Executing tool: ${toolName}`, serverId);

            try {
                const request: CallToolRequest = {
                    method: 'tools/call',
                    params: {
                        name: toolName,
                        arguments: args
                    }
                };

                const result = await server.client.request(request, CallToolResultSchema);
                setToolResult(result);
                addLog('info', `Tool executed successfully`, serverId);
            } catch (error) {
                const errorMsg = error instanceof Error ? error.message : String(error);
                setToolError(errorMsg);
                addLog('error', `Tool execution failed: ${errorMsg}`, serverId);
            } finally {
                setToolExecuting(false);
            }
        },
        [state, setToolExecuting, setToolResult, setToolError, addLog]
    );

    const handleElicitation = useCallback(
        async (elicitationId: string, accept: boolean) => {
            updateElicitationStatus(elicitationId, accept ? 'accepted' : 'declined');
            addLog('info', `Elicitation ${accept ? 'accepted' : 'declined'}: ${elicitationId}`);
            // Resolve the waiting promise
            registerElicitationResponse(elicitationId, accept ? 'accept' : 'decline');
        },
        [updateElicitationStatus, addLog]
    );

    return {
        connectServer,
        disconnectServer,
        executeTool,
        handleElicitation
    };
}
