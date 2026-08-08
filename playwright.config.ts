import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end suite. Expects the real API on :8000 (backend repo: `make dev`);
 * the Vite dev server is started automatically if it isn't already running.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 45_000,
  use: {
    baseURL: 'http://localhost:5173',
    launchOptions: {
      // Pads must be able to fire audio without a real speaker or gesture quirks.
      args: ['--autoplay-policy=no-user-gesture-required'],
    },
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
