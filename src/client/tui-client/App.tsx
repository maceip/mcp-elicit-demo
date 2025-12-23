import React, { useEffect, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import { useAppState } from './state/useAppState.js';
import { useServerConnection } from './state/useServerConnection.js';
import type { ViewType } from './state/types.js';
import { ServerListView } from './components/ServerListView.js';
import { ToolListView } from './components/ToolListView.js';
import { LogsView } from './components/LogsView.js';
import { HelpPanel } from './components/HelpPanel.js';
import { StatusBar } from './components/StatusBar.js';
import { ElicitationModal } from './components/ElicitationModal.js';

export function App(): React.ReactNode {
    const {
        state,
        setView,
        addLog,
        selectServer,
        updateServerStatus,
        updateServerClient,
        selectTool,
        setToolInput,
        setToolExecuting,
        setToolResult,
        setToolError,
        addPendingElicitation,
        updateElicitationStatus,
        removePendingElicitation
    } = useAppState();

    const { connectServer, disconnectServer, executeTool, handleElicitation } = useServerConnection(
        state,
        updateServerStatus,
        updateServerClient,
        setToolExecuting,
        setToolResult,
        setToolError,
        addLog,
        addPendingElicitation,
        updateElicitationStatus
    );

    // Memoized elicitation handlers
    const handleElicitationAccept = useCallback(
        (id: string) => {
            handleElicitation(id, true);
            updateElicitationStatus(id, 'completed');
        },
        [handleElicitation, updateElicitationStatus]
    );

    const handleElicitationDecline = useCallback(
        (id: string) => {
            handleElicitation(id, false);
            updateElicitationStatus(id, 'completed');
        },
        [handleElicitation, updateElicitationStatus]
    );

    // Add welcome log on mount
    useEffect(() => {
        addLog('info', 'Welcome to MCP TUI Client');
        addLog('info', 'Use Tab/Shift+Tab or 1-4 to navigate between views');
    }, [addLog]);

    // Handle keyboard input
    useInput((input: string, key: any) => {
        const views: Array<ViewType> = ['servers', 'tools', 'logs', 'help'];

        // Tab navigation
        if (key.tab && !key.shift) {
            const currentIndex = Math.max(0, views.indexOf(state.currentView));
            const nextIndex = (currentIndex + 1) % views.length;
            setView(views[nextIndex]!);
        }

        if (key.tab && key.shift) {
            const currentIndex = Math.max(0, views.indexOf(state.currentView));
            const prevIndex = (currentIndex - 1 + views.length) % views.length;
            setView(views[prevIndex]!);
        }

        // Number key navigation
        if (input === '1') setView('servers');
        if (input === '2') setView('tools');
        if (input === '3') setView('logs');
        if (input === '4') setView('help');

        // Quit with 'q' (only if not in tool editor)
        if (input === 'q' && !state.selectedToolName) {
            process.exit(0);
        }
    });

    const getViewName = (): string => {
        const viewNames: Record<typeof state.currentView, string> = {
            servers: 'Servers',
            tools: 'Tools',
            logs: 'Logs',
            help: 'Help'
        };
        return viewNames[state.currentView];
    };

    return (
        <Box flexDirection="column" height="100%">
            <Box width="100%">
                <Text bold color="cyan">
                    MCP TUI Client
                </Text>
            </Box>

            <Box width="100%" paddingX={0}>
                <Text>
                    {state.currentView === 'servers' ? '> ' : '  '}Servers
                </Text>
                <Text>
                    {state.currentView === 'tools' ? '> ' : '  '}Tools
                </Text>
                <Text>
                    {state.currentView === 'logs' ? '> ' : '  '}Logs
                </Text>
                <Text>
                    {state.currentView === 'help' ? '> ' : '  '}Help
                </Text>
            </Box>

            <Box width="100%" borderStyle="single" borderColor="gray" paddingX={1} paddingY={0} marginBottom={1}>
                <Text dimColor>{getViewName()}</Text>
            </Box>

            <Box width="100%" flexGrow={1} flexDirection="column" overflow="hidden">
                {state.currentView === 'servers' && (
                    <ServerListView
                        state={state}
                        onSelectServer={selectServer}
                        onConnect={connectServer}
                        onDisconnect={disconnectServer}
                        onRemove={() => {}}
                    />
                )}
                {state.currentView === 'tools' && (
                    <ToolListView
                        state={state}
                        onSelectTool={selectTool}
                        onSetInput={setToolInput}
                        onExecute={() => {
                            if (state.selectedToolName) {
                                return executeTool(
                                    state.selectedServerId || Array.from(state.servers.keys())[0] || '',
                                    state.selectedToolName,
                                    state.toolInput
                                );
                            }
                            return Promise.resolve();
                        }}
                    />
                )}
                {state.currentView === 'logs' && <LogsView state={state} />}
                {state.currentView === 'help' && <HelpPanel />}

                <ElicitationModal
                    elicitations={state.pendingElicitations}
                    onAccept={handleElicitationAccept}
                    onDecline={handleElicitationDecline}
                />
            </Box>

            <StatusBar state={state} />
        </Box>
    );
}
