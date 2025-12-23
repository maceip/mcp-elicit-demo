import React from 'react';
import { Box, Text } from 'ink';
import type { CallToolResult } from '@modelcontextprotocol/client';

interface ResultDisplayProps {
    result?: CallToolResult;
    error?: string;
}

function formatJson(obj: any, indent: number = 0): string {
    try {
        return JSON.stringify(obj, null, 2);
    } catch {
        return String(obj);
    }
}

function JsonHighlight({ text }: { text: string }): React.ReactNode {
    // Display JSON with line numbers
    const lines = text.split('\n').map((line, idx) => (
        <Box key={idx} flexDirection="row">
            <Text dimColor>{String(idx + 1).padStart(3, ' ')}: </Text>
            <Text>{line}</Text>
        </Box>
    ));

    return <Box flexDirection="column">{lines}</Box>;
}

export function ResultDisplay({ result, error }: ResultDisplayProps): React.ReactNode {
    if (error) {
        return (
            <Box flexDirection="column" borderStyle="round" borderColor="red" paddingX={1} paddingY={0}>
                <Text bold color="red">
                    ❌ Error
                </Text>
                <Text color="red">{error}</Text>
            </Box>
        );
    }

    if (!result) {
        return null;
    }

    return (
        <Box flexDirection="column" borderStyle="round" borderColor="green" paddingX={1} paddingY={0}>
            <Text bold color="green">
                ✅ Result
            </Text>
            <Box flexDirection="column" marginTop={0}>
                {result.content.map((item, idx) => {
                    if (item.type === 'text') {
                        return (
                            <Box key={idx} flexDirection="column">
                                <Text>{item.text}</Text>
                            </Box>
                        );
                    } else if (item.type === 'image') {
                        return (
                            <Box key={idx}>
                                <Text dimColor>[Image: {item.mimeType}]</Text>
                            </Box>
                        );
                    } else if (item.type === 'resource_link') {
                        return (
                            <Box key={idx} flexDirection="column">
                                <Text color="cyan">📁 {item.name}</Text>
                                <Text dimColor>  URI: {item.uri}</Text>
                                {item.mimeType && <Text dimColor>  Type: {item.mimeType}</Text>}
                            </Box>
                        );
                    } else if (item.type === 'resource') {
                        return (
                            <Box key={idx}>
                                <Text dimColor>[Embedded Resource: {item.resource.uri}]</Text>
                            </Box>
                        );
                    }
                    return null;
                })}
            </Box>
            {result.isError && <Text color="red">Error flag set</Text>}
        </Box>
    );
}
