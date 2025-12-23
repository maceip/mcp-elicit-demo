import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import type { AppState, ServerState } from '../state/types.js';

interface ServerManagerProps {
    state: AppState;
    onSelectServer: (serverId: string) => void;
    onConnect: (serverId: string) => void;
    onDisconnect: (serverId: string) => void;
    onRemove: (serverId: string) => void;
}

export function ServerManager({
    state,
    onSelectServer,
    onConnect,
    onDisconnect,
    onRemove
}: ServerManagerProps): React.ReactNode {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const servers = Array.from(state.servers.entries());

    useInput((input: string, key: any) => {
        if (key.upArrow) {
            setSelectedIndex(Math.max(0, selectedIndex - 1));
        } else if (key.downArrow) {
            setSelectedIndex(Math.min(servers.length - 1, selectedIndex + 1));
        } else if (key.return && servers[selectedIndex]) {
            const [serverId, server] = servers[selectedIndex];
            if (server.status === 'disconnected') {
                onConnect(serverId);
            } else if (server.status === 'connected') {
                onDisconnect(serverId);
            }
        }
    });

    const getStatusIcon = (status: ServerState['status']): string => {
        switch (status) {
            case 'connected':
                return '🟢';
            case 'connecting':
                return '🟡';
            case 'error':
                return '🔴';
            default:
                return '⚪';
        }
    };

    const getStatusColor = (status: ServerState['status']): string => {
        switch (status) {
            case 'connected':
                return 'green';
            case 'connecting':
                return 'yellow';
            case 'error':
                return 'red';
            default:
                return 'gray';
        }
    };

    return (
        <Box flexDirection="column" width="100%" marginBottom={1}>
            <Text bold>Servers ({state.servers.size})</Text>
            <Box flexDirection="column" marginTop={1}>
                {servers.length === 0 ? (
                    <Text dimColor>No servers configured. Edit ~/.mcp-client/config.json to add servers.</Text>
                ) : (
                    servers.map(([serverId, server], idx) => (
                        <Box key={serverId} flexDirection="column" marginBottom={1} width="100%">
                            <Box flexDirection="row">
                                <Text>{idx === selectedIndex ? '→ ' : '  '}</Text>
                                <Text>{getStatusIcon(server.status)}</Text>
                                <Box marginLeft={1}>
                                    <Text bold>{server.config.name}</Text>
                                </Box>
                                <Box marginLeft={1}>
                                    <Text color="gray">({server.status})</Text>
                                </Box>
                            </Box>
                            <Box marginLeft={4}>
                                <Text dimColor>{server.config.url}</Text>
                            </Box>
                            {server.error && (
                                <Box marginLeft={4}>
                                    <Text color="red">Error: {server.error}</Text>
                                </Box>
                            )}
                            {server.tools && server.tools.length > 0 && (
                                <Box marginLeft={4}>
                                    <Text color="cyan">Tools: {server.tools.length}</Text>
                                </Box>
                            )}
                            {idx === selectedIndex && (
                                <Box marginLeft={4} marginTop={0}>
                                    <Text dimColor>
                                        {server.status === 'disconnected' ? 'Press Enter to connect' : 'Press Enter to disconnect'}
                                    </Text>
                                </Box>
                            )}
                        </Box>
                    ))
                )}
            </Box>
            <Box marginTop={1}>
                <Text dimColor>Use ↑↓ arrows to select, Enter to connect/disconnect</Text>
            </Box>
        </Box>
    );
}
