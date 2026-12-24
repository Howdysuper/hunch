/**
 * playwright.config.ts
 * What it does: runs the browser tests against the finished build, not the development server.
 * Why it exists: offline use only works in the finished build. Run `npm run build` first.
 * Set E2E_URL to test a site that is already online.
 */
import { defineConfig } from '@playwright/test';

const online = process.env.E2E_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  workers: 2, // each one draws a 3D bench, and four at once are too slow on a laptop
  use: {
    baseURL: online ?? 'http://localhost:4210',
    // Use the Chrome that is already installed. On GitHub, Playwright installs its own.
    ...(process.env.CI ? {} : { channel: 'chrome' }),
    viewport: { width: 1366, height: 768 },
  },
  ...(online
    ? {}
    : {
        webServer: {
          command: 'node node_modules/vite/bin/vite.js preview --port 4210 --strictPort',
          port: 4210,
        },
      }),
});
