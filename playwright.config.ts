import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  testMatch: 'browser.spec.ts',
  workers: 1,
  use: {
    channel: process.env.BIOSTAT_BROWSER ?? (process.platform === 'win32' ? 'msedge' : 'chromium'),
  },
  webServer: {
    command: 'node scripts/qa-server.mjs',
    url: 'http://127.0.0.1:4187/biostat-bank/',
    reuseExistingServer: true,
  },
});
