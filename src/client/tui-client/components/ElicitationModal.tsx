import React, { useState, useCallback, useMemo, memo } from 'react';
import { Box, Text, useInput } from 'ink';
import type { ElicitationState } from '../state/types.js';

interface ElicitationModalProps {
    elicitations: Map<string, ElicitationState>;
    onAccept: (elicitationId: string) => void;
    onDecline: (elicitationId: string) => void;
}

function ElicitationModalContent({ elicitations, onAccept, onDecline }: ElicitationModalProps): React.ReactNode {
    const pendingElicitations = useMemo(
        () => Array.from(elicitations.values()).filter((e) => e.status === 'pending'),
        [elicitations]
    );

    if (pendingElicitations.length === 0) {
        return null;
    }

    const elicitation = pendingElicitations[0]!;
    const [selectedOption, setSelectedOption] = useState<'accept' | 'decline'>('accept');

    const handleInput = useCallback(
        (input: string, key: any) => {
            if (key.leftArrow || key.rightArrow) {
                setSelectedOption((prev) => (prev === 'accept' ? 'decline' : 'accept'));
            } else if (key.return) {
                if (selectedOption === 'accept') {
                    onAccept(elicitation.id);
                } else {
                    onDecline(elicitation.id);
                }
            }
        },
        [selectedOption, elicitation.id, onAccept, onDecline]
    );

    useInput(handleInput);

    // Parse URL to show domain
    let domain = 'unknown';
    try {
        const url = new URL(elicitation.url);
        domain = url.hostname;
    } catch {
        domain = 'invalid URL';
    }

    return (
        <Box flexDirection="column" borderStyle="double" borderColor="yellow" paddingX={1} paddingY={1} marginBottom={1}>
            <Box>
                <Text bold color="yellow">
                    🔐 URL Elicitation Required
                </Text>
            </Box>

            <Box marginTop={1} flexDirection="column">
                <Text>Server: {elicitation.serverId}</Text>
                <Box marginTop={1}>
                    <Text>{elicitation.message}</Text>
                </Box>
            </Box>

            <Box marginTop={1} flexDirection="column">
                <Text bold>Security Warning:</Text>
                <Text dimColor>This server is requesting to open an external URL.</Text>
                <Text dimColor>Only proceed if you trust this server.</Text>
            </Box>

            <Box marginTop={1} flexDirection="column">
                <Text>Target Domain: {domain}</Text>
                <Text dimColor>URL: {elicitation.url}</Text>
            </Box>

            <Box marginTop={1} flexDirection="row">
                <Box marginRight={2} borderStyle="round" borderColor={selectedOption === 'accept' ? 'green' : 'gray'} paddingX={1}>
                    <Text color={selectedOption === 'accept' ? 'green' : 'white'}>✅ Accept & Open</Text>
                </Box>
                <Box borderStyle="round" borderColor={selectedOption === 'decline' ? 'red' : 'gray'} paddingX={1}>
                    <Text color={selectedOption === 'decline' ? 'red' : 'white'}>❌ Decline</Text>
                </Box>
            </Box>

            <Box marginTop={1}>
                <Text dimColor>Use ← → arrows to select, Enter to confirm</Text>
            </Box>
        </Box>
    );
}

export const ElicitationModal = memo(ElicitationModalContent);
