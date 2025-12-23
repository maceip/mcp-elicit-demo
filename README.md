# MCP Google Cloud ADC Demo

## Quick Start

### Prerequisites

- Node.js 20+
- `gcloud` CLI installed (see below)

### Install gcloud CLI

**macOS:**
```bash
brew install google-cloud-sdk
```

See [Google Cloud SDK installation guide](https://cloud.google.com/sdk/docs/install) for other platforms.

### Setup

Configure Application Default Credentials:
```bash
gcloud auth application-default login
```

Or the server will prompt you to use mocked credentials for testing.

### Install

```bash
npm install
```

### Run

**Terminal 1 - Start Server:**
```bash
npm run server
```

**Terminal 2 - Start Client:**
```bash
npm run client
```

### See Elicitation in Action

1. Navigate to **Tools** tab (press Tab or `2`)
2. Select `read-adc` tool
3. Press Enter to execute

**First call triggers URL elicitation:**
- A modal appears asking for authorization
- Press `y` to accept
- Tool executes successfully

**Subsequent calls execute immediately** (no elicitation)
