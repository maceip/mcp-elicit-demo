import type {
    CallToolResult,
    Client,
    StreamableHTTPClientTransport,
    Tool
} from '@modelcontextprotocol/client';

export type ViewType = 'servers' | 'tools' | 'logs' | 'help';

export interface ServerConfig {
    id: string;
    name: string;
    url: string;
    autoConnect?: boolean;
    clientMetadata?: {
        client_name?: string;
        redirect_uris?: string[];
        grant_types?: string[];
        response_types?: string[];
        token_endpoint_auth_method?: string;
    };
}

export interface ClientConfig {
    version: string;
    servers: ServerConfig[];
    oauth: {
        callbackPort: number;
        callbackPath: string;
    };
    ui: {
        theme?: 'light' | 'dark';
        showHelp?: boolean;
    };
}

export interface ServerState {
    config: ServerConfig;
    status: 'disconnected' | 'connecting' | 'connected' | 'error';
    error?: string;
    client?: Client;
    transport?: StreamableHTTPClientTransport;
    tools?: Tool[];
    oauthProvider?: any;
}

export interface ElicitationState {
    id: string;
    url: string;
    message: string;
    serverId: string;
    timestamp: number;
    status: 'pending' | 'accepted' | 'declined' | 'completed';
}

export interface LogEntry {
    timestamp: number;
    level: 'info' | 'warn' | 'error' | 'debug';
    serverId?: string;
    message: string;
}

export interface AppState {
    currentView: ViewType;
    servers: Map<string, ServerState>;
    selectedServerId?: string;
    selectedToolName?: string;
    toolInput: Record<string, unknown>;
    toolExecuting: boolean;
    toolResult?: CallToolResult;
    toolError?: string;
    pendingElicitations: Map<string, ElicitationState>;
    logs: LogEntry[];
    config: ClientConfig;
}
