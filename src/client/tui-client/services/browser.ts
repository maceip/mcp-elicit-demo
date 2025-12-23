import { exec } from 'node:child_process';

export async function openBrowser(url: string): Promise<void> {
    return new Promise((resolve) => {
        // Detect platform
        const platform = process.platform;
        let command = '';

        if (platform === 'darwin') {
            // macOS
            command = `open "${url}"`;
        } else if (platform === 'win32') {
            // Windows
            command = `start "${url}"`;
        } else {
            // Linux and others
            command = `xdg-open "${url}"`;
        }

        exec(command, (error) => {
            if (error) {
                console.error(`Failed to open browser: ${error.message}`);
                console.log(`Please manually open: ${url}`);
            }
            resolve();
        });
    });
}
