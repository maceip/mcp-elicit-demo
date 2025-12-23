#!/usr/bin/env node

import React from 'react';
import { render } from 'ink';
import { App } from './App.js';

async function main() {
    render(<App />);
}

main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
