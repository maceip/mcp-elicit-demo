import React from 'react';
import { Box, Text } from 'ink';

export function HelpPanel(): React.ReactNode {
    return (
        <Box flexDirection="column" width="100%" marginBottom={1}>
            <Text bold color="cyan">
                MCP TUI Client Help
            </Text>

            <Box marginTop={1} flexDirection="column">
                <Text bold>Navigation</Text>
                <Text>  Tab / Shift+Tab     - Navigate between views</Text>
                <Text>  1                   - Go to Servers view</Text>
                <Text>  2                   - Go to Tools view</Text>
                <Text>  3                   - Go to Logs view</Text>
                <Text>  4                   - Go to Help view</Text>
                <Text>  q                   - Quit (not in tool editor)</Text>
            </Box>

            <Box marginTop={1} flexDirection="column">
                <Text bold>Server Views</Text>
                <Text>  - Shows all configured MCP servers</Text>
                <Text>  - Auto-connects to servers in ~/.mcp-client/config.json</Text>
                <Text>  - Displays connection status for each server</Text>
            </Box>

            <Box marginTop={1} flexDirection="column">
                <Text bold>Tools View</Text>
                <Text>  - Lists available tools from connected servers</Text>
                <Text>  - Select a tool to execute it</Text>
                <Text>  - Provide tool parameters as JSON objects</Text>
            </Box>

            <Box marginTop={1} flexDirection="column">
                <Text bold>OAuth & URL Elicitation</Text>
                <Text>  - First tool call triggers OAuth if needed</Text>
                <Text>  - Browser automatically opens for authentication</Text>
                <Text>  - OAuth tokens cached in ~/.mcp-client/tokens/</Text>
                <Text>  - URL elicitation shows as modal overlay</Text>
            </Box>

            <Box marginTop={1} flexDirection="column">
                <Text bold>Configuration</Text>
                <Text>  - Edit ~/.mcp-client/config.json to add servers</Text>
                <Text>  - OAuth tokens auto-saved per server</Text>
                <Text>  - Server configs support custom OAuth metadata</Text>
            </Box>

            <Box marginTop={1} flexDirection="column">
                <Text bold>Getting Started</Text>
                <Text>  1. Start gcloud ADC server on localhost:3000</Text>
                <Text>  2. Create ~/.mcp-client/config.json with server entry</Text>
                <Text>  3. Run this client with: pnpm tui-client</Text>
                <Text>  4. Navigate to Tools view</Text>
                <Text>  5. Select read-adc or execute-gcloud tool</Text>
                <Text>  6. First call triggers URL elicitation</Text>
                <Text>  7. Browser opens for authentication</Text>
                <Text>  8. Tool executes after 5 second auto-complete</Text>
            </Box>
        </Box>
    );
}
