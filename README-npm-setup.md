# Setting Up MCP Packages for Your Team

The official `@modelcontextprotocol/client` and `@modelcontextprotocol/server` packages are not yet published on npm. Here are your options:

## Option 1: GitHub Direct Install (Recommended)

Update your `package.json` dependencies:

```json
{
  "dependencies": {
    "@modelcontextprotocol/client": "github:modelcontextprotocol/typescript-sdk#main",
    "@modelcontextprotocol/server": "github:modelcontextprotocol/typescript-sdk#main",
    "zod": "^3.22.4"
  }
}
```

Then run:
```bash
npm install
```

**Pros:** Works anywhere git is available, always latest
**Cons:** Requires git, build happens on install

## Option 2: Local npm Tarballs (Best for Teams)

If you want to distribute without GitHub dependency:

```bash
# Build the SDK packages
cd /path/to/typescript-sdk
pnpm install
pnpm build:all

# Create tarballs
cd packages/client && npm pack
cd ../server && npm pack

# You'll get client-*.tgz and server-*.tgz files
```

Then in your project:
```json
{
  "dependencies": {
    "@modelcontextprotocol/client": "file:./packages/client-1.25.1.tgz",
    "@modelcontextprotocol/server": "file:./packages/server-1.25.1.tgz",
    "zod": "^3.22.4"
  }
}
```

**Pros:** No git dependency, stable versions, can be committed
**Cons:** Manual package management

## Option 3: Private npm Registry

Set up a private npm registry (Verdaccio, Artifactory, etc.) and publish the packages there for your organization.

## Current Status

This project currently uses **Option 1 (GitHub install)** which is the most practical for immediate use.

When the official packages are published to npm, simply update to:
```json
{
  "@modelcontextprotocol/client": "^1.25.1",
  "@modelcontextprotocol/server": "^1.25.1"
}
```
