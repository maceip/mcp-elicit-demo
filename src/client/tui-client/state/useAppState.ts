import { useState, useCallback, useEffect } from 'react';
import type { AppState, ClientConfig, ElicitationState, LogEntry, ServerConfig, ServerState, ViewType } from './types.js';
import { loadConfig, addServerToConfig, removeServerFromConfig } from '../services/config.js';

const initialAppState: AppState = {
    currentView: 'servers',
    servers: new Map(),
    selectedServerId: undefined,
    selectedToolName: undefined,
    toolInput: {},
    toolExecuting: false,
    toolResult: undefined,
    toolError: undefined,
    pendingElicitations: new Map(),
    logs: [],
    config: {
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
    }
};

export function useAppState() {
    const [state, setState] = useState<AppState>(initialAppState);

    // Load config on mount
    useEffect(() => {
        (async () => {
            const config = await loadConfig();
            setState((s) => ({
                ...s,
                config,
                servers: new Map(
                    config.servers.map((serverConfig) => [
                        serverConfig.id,
                        {
                            config: serverConfig,
                            status: 'disconnected',
                            tools: []
                        } as ServerState
                    ])
                )
            }));
        })();
    }, []);

    // Navigation
    const setView = useCallback((view: ViewType) => {
        setState((s) => ({ ...s, currentView: view }));
    }, []);

    // Logging
    const addLog = useCallback((level: LogEntry['level'], message: string, serverId?: string) => {
        setState((s) => ({
            ...s,
            logs: [
                ...s.logs,
                {
                    timestamp: Date.now(),
                    level,
                    message,
                    serverId
                }
            ]
        }));
    }, []);

    // Server management
    const selectServer = useCallback((serverId: string | undefined) => {
        setState((s) => ({
            ...s,
            selectedServerId: serverId,
            selectedToolName: undefined,
            toolInput: {},
            toolResult: undefined,
            toolError: undefined
        }));
    }, []);

    const updateServerStatus = useCallback(
        (serverId: string, status: ServerState['status'], error?: string) => {
            setState((s) => {
                const servers = new Map(s.servers);
                const server = servers.get(serverId);
                if (server) {
                    servers.set(serverId, { ...server, status, error });
                }
                return { ...s, servers };
            });
        },
        []
    );

    const updateServerClient = useCallback(
        (serverId: string, client: ServerState['client'], transport: ServerState['transport'], tools: any[]) => {
            setState((s) => {
                const servers = new Map(s.servers);
                const server = servers.get(serverId);
                if (server) {
                    servers.set(serverId, {
                        ...server,
                        client,
                        transport,
                        tools,
                        status: 'connected',
                        error: undefined
                    });
                }
                return { ...s, servers };
            });
        },
        []
    );

    const addNewServer = useCallback(
        async (config: ServerConfig) => {
            await addServerToConfig(config);
            setState((s) => {
                const servers = new Map(s.servers);
                servers.set(config.id, {
                    config,
                    status: 'disconnected'
                });
                const newConfig = { ...s.config };
                newConfig.servers.push(config);
                return { ...s, servers, config: newConfig };
            });
        },
        []
    );

    const removeServer = useCallback(
        async (serverId: string) => {
            await removeServerFromConfig(serverId);
            setState((s) => {
                const servers = new Map(s.servers);
                const server = servers.get(serverId);
                if (server?.transport) {
                    server.transport.close().catch(() => {});
                }
                servers.delete(serverId);
                const newConfig = { ...s.config };
                newConfig.servers = newConfig.servers.filter((s) => s.id !== serverId);
                return { ...s, servers, config: newConfig };
            });
        },
        []
    );

    // Tool management
    const selectTool = useCallback((toolName: string | undefined) => {
        setState((s) => ({
            ...s,
            selectedToolName: toolName,
            toolInput: {},
            toolResult: undefined,
            toolError: undefined
        }));
    }, []);

    const setToolInput = useCallback((input: Record<string, unknown>) => {
        setState((s) => ({ ...s, toolInput: input }));
    }, []);

    const setToolExecuting = useCallback((executing: boolean) => {
        setState((s) => ({ ...s, toolExecuting: executing }));
    }, []);

    const setToolResult = useCallback((result: any) => {
        setState((s) => ({ ...s, toolResult: result, toolError: undefined }));
    }, []);

    const setToolError = useCallback((error: string) => {
        setState((s) => ({ ...s, toolError: error, toolResult: undefined }));
    }, []);

    // Elicitation management
    const addPendingElicitation = useCallback((elicitation: ElicitationState) => {
        setState((s) => {
            const pending = new Map(s.pendingElicitations);
            pending.set(elicitation.id, elicitation);
            return { ...s, pendingElicitations: pending };
        });
    }, []);

    const updateElicitationStatus = useCallback((elicitationId: string, status: ElicitationState['status']) => {
        setState((s) => {
            const pending = new Map(s.pendingElicitations);
            const elicitation = pending.get(elicitationId);
            if (elicitation) {
                pending.set(elicitationId, { ...elicitation, status });
            }
            return { ...s, pendingElicitations: pending };
        });
    }, []);

    const removePendingElicitation = useCallback((elicitationId: string) => {
        setState((s) => {
            const pending = new Map(s.pendingElicitations);
            pending.delete(elicitationId);
            return { ...s, pendingElicitations: pending };
        });
    }, []);

    return {
        state,
        setState,
        setView,
        addLog,
        selectServer,
        updateServerStatus,
        updateServerClient,
        addNewServer,
        removeServer,
        selectTool,
        setToolInput,
        setToolExecuting,
        setToolResult,
        setToolError,
        addPendingElicitation,
        updateElicitationStatus,
        removePendingElicitation
    };
}
