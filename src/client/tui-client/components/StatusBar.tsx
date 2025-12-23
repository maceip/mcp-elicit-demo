import React from 'react';
import { Box, Text } from 'ink';
import type { AppState } from '../state/types.js';

interface StatusBarProps {
    state: AppState;
}

export function StatusBar({ state }: StatusBarProps): React.ReactNode {
    const totalServers = state.servers.size;
    const connectedServers = Array.from(state.servers.values()).filter((s) => s.status === 'connected').length;
    const pendingElicitations = state.pendingElicitations.size;

    const statusText =
        `Servers: ${connectedServers}/${totalServers}` +
        (pendingElicitations > 0 ? ` | Pending Elicitations: ${pendingElicitations}` : '') +
        ` | Press 'q' to quit | Tab to navigate`;

    return (
        <Box width="100%" borderStyle="single" borderColor="gray" paddingX={1} paddingY={0}>
            <Text dimColor>{statusText}</Text>
        </Box>
    );
}
