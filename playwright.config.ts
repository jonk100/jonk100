import { defineConfig } from '@playwright/test';

/** Tests run against the built site: `pnpm build` first. */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 2,
  // Long, because music software may be using most of the computer
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://localhost:4322',
    // On Jon's computers, the Chrome that's already installed
    channel: process.env.CI ? undefined : 'chrome',
  },
  webServer: {
    command: 'pnpm preview --port 4322',
    port: 4322,
    reuseExistingServer: !process.env.CI,
  },
});
