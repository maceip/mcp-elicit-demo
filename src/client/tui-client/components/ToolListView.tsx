import React from 'react';
import { Box, Text } from 'ink';
import { ToolSelector } from './ToolSelector.js';
import type { AppState } from '../state/types.js';
import type { Tool } from '@modelcontextprotocol/client';

interface ToolListViewProps {
    state: AppState;
    onSelectTool: (toolName: string | undefined) => void;
    onSetInput: (input: Record<string, unknown>) => void;
    onExecute: () => Promise<void>;
}

export function ToolListView({
    state,
    onSelectTool,
    onSetInput,
    onExecute
}: ToolListViewProps): React.ReactNode {
    const selectedServer = state.selectedServerId
        ? state.servers.get(state.selectedServerId)
        : Array.from(state.servers.values())[0];

    const tools = selectedServer?.tools || [];

    const handleExecute = () => {
        onExecute().catch((e) => {
            console.error('Tool execution failed:', e);
        });
    };

    if (!selectedServer) {
        return (
            <Box flexDirection="column" marginBottom={1}>
                <Text bold color="yellow">
                    No servers connected
                </Text>
                <Text dimColor>
                    Go to the Servers view to connect to an MCP server
                </Text>
            </Box>
        );
    }

    if (selectedServer.status !== 'connected') {
        return (
            <Box flexDirection="column" marginBottom={1}>
                <Text bold color="yellow">
                    Server not connected: {selectedServer.config.name}
                </Text>
                <Text dimColor>Status: {selectedServer.status}</Text>
                {selectedServer.error && <Text color="red">Error: {selectedServer.error}</Text>}
            </Box>
        );
    }

    return (
        <Box flexDirection="column" width="100%" marginBottom={1}>
            <Box marginBottom={1}>
                <Text dimColor>Server: </Text>
                <Text bold>{selectedServer.config.name}</Text>
            </Box>

            <ToolSelector
                tools={tools}
                selectedTool={state.selectedToolName}
                toolInput={state.toolInput}
                toolResult={state.toolResult}
                toolError={state.toolError}
                toolExecuting={state.toolExecuting}
                onSelectTool={onSelectTool}
                onSetInput={onSetInput}
                onExecute={handleExecute}
                onCancel={() => onSelectTool(undefined)}
            />
        </Box>
    );
}
