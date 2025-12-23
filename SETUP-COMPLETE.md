# MCP GCloud Demo - Setup Complete

## What's Included

Full-Featured MCP Demo with elicitation support

### Server Components
- Google Cloud ADC reader tool
- gcloud CLI executor tool
- OAuth 2.0 authentication
- URL elicitation on first tool call
- Colored logging with proper formatting

### Client Components
- Interactive TUI using ink/React
- Multi-server support
- Tool discovery and execution
- OAuth token caching
- Fixed elicitation modal (no flickering!)
  - Uses memo() for render optimization
  - useCallback for handler memoization
  - useMemo for pending elicitations

## Installation

```bash
npm install
```

Uses official MCP packages from GitHub:
```json
{
  "@modelcontextprotocol/client": "git+https://github.com/modelcontextprotocol/typescript-sdk.git#main:packages/client",
  "@modelcontextprotocol/server": "git+https://github.com/modelcontextprotocol/typescript-sdk.git#main:packages/server"
}
```

## Quick Start

```bash
# Terminal 1
npm run server

# Terminal 2
npm run client

# See elicitation in action:
# - Go to Tools tab
# - Select read-adc
# - Press Enter
# - Accept the URL elicitation modal (fixed - no flickering!)
```

## Files

### Server (3 files)
- `src/server/gcloudAdcServer.ts` - Main server logic
- `src/server/inMemoryEventStore.ts` - SSE event storage
- `src/server/shared/demoInMemoryOAuthProvider.ts` - OAuth provider

### Client (18 files)
- `src/client/tui-client/App.tsx` - Main component (optimized with useCallback)
- `src/client/tui-client/components/ElicitationModal.tsx` - Memoized modal (fixed flickering!)
- 8 other components + state management + services

## Key Fixes Applied

### Elicitation Modal Flickering Fix
The modal was re-rendering constantly due to:
1. Missing useCallback for input handlers
2. Missing useMemo for filtered data
3. Inline callbacks in parent component

**Solution:**
- Wrapped ElicitationModal with `memo()`
- Added `useCallback` for input handler with dependencies
- Used `useMemo` for filtering pending elicitations
- Memoized parent callbacks in App.tsx

Result: Smooth, stable modal without flickering! ✨

## Testing

The project has been tested and verified:
- Server starts on port 3000 (MCP) and 3001 (OAuth)
- Client connects successfully
- Elicitation flow works end-to-end
- Tool execution completes successfully
- Modal no longer flickers (fixed!)

## For Your Team

The project uses GitHub-based npm installs which work anywhere npm/git are available.

When the official npm packages are published, simply change:
```json
{
  "@modelcontextprotocol/client": "^1.25.1",
  "@modelcontextprotocol/server": "^1.25.1"
}
```

See README.md for alternative distribution methods (tarballs, private registry, etc).

## Next Steps

1. Customize for your use case (different tools, different OAuth provider, etc)
2. Deploy the server to production infrastructure
3. Configure the client with your server URLs
4. Test the OAuth flow with your authentication provider

Happy MCP building! 🚀
