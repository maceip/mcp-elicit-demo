import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';

interface JsonInputProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    disabled?: boolean;
}

export function JsonInput({ value, onChange, onSubmit, disabled }: JsonInputProps): React.ReactNode {
    const [cursorPos, setCursorPos] = useState(value.length);
    const [isValid, setIsValid] = useState(true);

    const validateJson = (json: string) => {
        try {
            JSON.parse(json);
            setIsValid(true);
        } catch {
            setIsValid(false);
        }
    };

    useInput((input: string, key: any) => {
        if (disabled) return;

        if (key.return) {
            onSubmit();
        } else if (key.leftArrow) {
            setCursorPos(Math.max(0, cursorPos - 1));
        } else if (key.rightArrow) {
            setCursorPos(Math.min(value.length, cursorPos + 1));
        } else if (key.upArrow) {
            setCursorPos(0);
        } else if (key.downArrow) {
            setCursorPos(value.length);
        } else if (key.backspace) {
            const newValue = value.slice(0, cursorPos - 1) + value.slice(cursorPos);
            onChange(newValue);
            validateJson(newValue);
            setCursorPos(Math.max(0, cursorPos - 1));
        } else if (key.delete) {
            const newValue = value.slice(0, cursorPos) + value.slice(cursorPos + 1);
            onChange(newValue);
            validateJson(newValue);
        } else if (key.home) {
            setCursorPos(0);
        } else if (key.end) {
            setCursorPos(value.length);
        } else if (input && !key.ctrl && !key.meta) {
            const newValue = value.slice(0, cursorPos) + input + value.slice(cursorPos);
            onChange(newValue);
            validateJson(newValue);
            setCursorPos(cursorPos + input.length);
        }
    });

    const beforeCursor = value.slice(0, cursorPos);
    const atCursor = value[cursorPos] || ' ';
    const afterCursor = value.slice(cursorPos + 1);

    return (
        <Box flexDirection="column" width="100%">
            <Box borderStyle="single" borderColor={isValid ? 'green' : 'red'} paddingX={1}>
                <Text>
                    {beforeCursor}
                    <Text inverse>{atCursor}</Text>
                    {afterCursor}
                </Text>
            </Box>
            {!isValid && <Text color="red">⚠ Invalid JSON</Text>}
            <Box marginTop={1}>
                <Text dimColor>Enter to submit | Arrows to navigate | Esc to cancel</Text>
            </Box>
        </Box>
    );
}
