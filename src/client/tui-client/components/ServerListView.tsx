import React from 'react';
import { Box } from 'ink';
import { ServerManager } from './ServerManager.js';
import type { AppState } from '../state/types.js';

interface ServerListViewProps {
    state: AppState;
    onSelectServer: (serverId: string) => void;
    onConnect: (serverId: string) => Promise<void>;
    onDisconnect: (serverId: string) => void;
    onRemove: (serverId: string) => void;
}

export function ServerListView({
    state,
    onSelectServer,
    onConnect,
    onDisconnect,
    onRemove
}: ServerListViewProps): React.ReactNode {
    const handleConnect = (serverId: string) => {
        onConnect(serverId).catch((e) => {
            console.error('Failed to connect:', e);
        });
    };

    return (
        <Box flexDirection="column" width="100%" marginBottom={1}>
            <ServerManager
                state={state}
                onSelectServer={onSelectServer}
                onConnect={handleConnect}
                onDisconnect={onDisconnect}
                onRemove={onRemove}
            />
        </Box>
    );
}
