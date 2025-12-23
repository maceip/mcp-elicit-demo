import React from 'react';
import { Box, Text } from 'ink';
import type { AppState } from '../state/types.js';

interface LogsViewProps {
    state: AppState;
}

export function LogsView({ state }: LogsViewProps): React.ReactNode {
    const recentLogs = state.logs.slice(-20);

    const getLogColor = (level: string): any => {
        switch (level) {
            case 'error':
                return 'red';
            case 'warn':
                return 'yellow';
            case 'info':
                return 'green';
            default:
                return 'white';
        }
    };

    return (
        <Box flexDirection="column" width="100%" marginBottom={1} overflow="hidden">
            <Text bold>Logs (last 20 entries)</Text>
            <Box flexDirection="column" marginTop={0}>
                {recentLogs.length === 0 ? (
                    <Text dimColor>No logs yet</Text>
                ) : (
                    recentLogs.map((log, index) => (
                        <Box key={index} width="100%">
                            <Text color={getLogColor(log.level)} bold>
                                {log.level.toUpperCase().padEnd(5)}
                            </Text>
                            <Text>
                                {' '}
                                {log.serverId ? `[${log.serverId}] ` : ''}
                                {log.message}
                            </Text>
                        </Box>
                    ))
                )}
            </Box>
        </Box>
    );
}
