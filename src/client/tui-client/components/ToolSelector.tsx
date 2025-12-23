import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import type { Tool } from '@modelcontextprotocol/client';
import { JsonInput } from './JsonInput.js';
import { ResultDisplay } from './ResultDisplay.js';

// Simple spinner animation
function Spinner(): React.ReactNode {
    const [frame, setFrame] = useState(0);
    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

    useEffect(() => {
        const interval = setInterval(() => {
            setFrame((f) => (f + 1) % frames.length);
        }, 80);
        return () => clearInterval(interval);
    }, []);

    return <Text>{frames[frame]}</Text>;
}

interface ToolSelectorProps {
    tools: Tool[];
    selectedTool?: string;
    toolInput: Record<string, unknown>;
    toolResult?: any;
    toolError?: string;
    toolExecuting: boolean;
    onSelectTool: (toolName: string) => void;
    onSetInput: (input: Record<string, unknown>) => void;
    onExecute: () => void;
    onCancel: () => void;
}

export function ToolSelector({
    tools,
    selectedTool,
    toolInput,
    toolResult,
    toolError,
    toolExecuting,
    onSelectTool,
    onSetInput,
    onExecute,
    onCancel
}: ToolSelectorProps): React.ReactNode {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [editingJson, setEditingJson] = useState(JSON.stringify(toolInput, null, 2));

    const currentTool = tools.find((t) => t.name === selectedTool);

    useInput((input: string, key: any) => {
        if (selectedTool) {
            // In tool editor mode
            if (key.escape) {
                onCancel();
            }
        } else {
            // In tool list mode
            if (key.upArrow) {
                setSelectedIndex(Math.max(0, selectedIndex - 1));
            } else if (key.downArrow) {
                setSelectedIndex(Math.min(tools.length - 1, selectedIndex + 1));
            } else if (key.return) {
                onSelectTool(tools[selectedIndex]!.name);
                setEditingJson('{}');
            }
        }
    });

    if (!tools || tools.length === 0) {
        return (
            <Box flexDirection="column" marginBottom={1}>
                <Text bold color="yellow">
                    No tools available
                </Text>
                <Text dimColor>Connect to a server to see available tools</Text>
            </Box>
        );
    }

    if (selectedTool && currentTool) {
        return (
            <Box flexDirection="column" width="100%" marginBottom={1}>
                <Box>
                    <Text bold color="cyan">
                        Tool: {currentTool.name}
                    </Text>
                </Box>

                <Box marginTop={1} flexDirection="column">
                    <Text dimColor>{currentTool.description}</Text>
                </Box>

                <Box marginTop={1} flexDirection="column" width="100%">
                    <Text bold>Parameters (JSON):</Text>
                    <JsonInput
                        value={editingJson}
                        onChange={setEditingJson}
                        onSubmit={() => {
                            try {
                                const parsed = JSON.parse(editingJson);
                                onSetInput(parsed);
                                onExecute();
                            } catch (e) {
                                // Invalid JSON, user sees error from JsonInput component
                            }
                        }}
                        disabled={toolExecuting}
                    />
                </Box>

                {toolExecuting && (
                    <Box marginTop={1} flexDirection="row">
                        <Spinner />
                        <Box marginLeft={1}>
                            <Text>Executing tool...</Text>
                        </Box>
                    </Box>
                )}

                {toolResult && <ResultDisplay result={toolResult} />}
                {toolError && <ResultDisplay error={toolError} />}

                {!toolExecuting && (
                    <Box marginTop={1}>
                        <Text dimColor>Press Esc to go back to tool list</Text>
                    </Box>
                )}
            </Box>
        );
    }

    return (
        <Box flexDirection="column" width="100%" marginBottom={1}>
            <Text bold>Available Tools ({tools.length})</Text>
            <Box flexDirection="column" marginTop={1} width="100%">
                {tools.map((tool, idx) => (
                    <Box key={tool.name} flexDirection="column" marginBottom={1} width="100%">
                        <Box>
                            <Text>{idx === selectedIndex ? '→ ' : '  '}</Text>
                            <Text bold color={idx === selectedIndex ? 'cyan' : 'white'}>
                                {tool.name}
                            </Text>
                        </Box>
                        <Box marginLeft={4}>
                            <Text dimColor>{tool.description}</Text>
                        </Box>
                    </Box>
                ))}
            </Box>
            <Box marginTop={1}>
                <Text dimColor>Use ↑↓ arrows to select a tool, Enter to edit parameters</Text>
            </Box>
        </Box>
    );
}
