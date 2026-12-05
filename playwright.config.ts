import { defineConfig } from '@playwright/test'

// Tests run against the production build so the service worker is active.
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    launchOptions: {
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
  },
  webServer: {
    // The same-origin quick-exit target lets the test assert that the draft
    // was cleared before the neutral page loaded.
    command:
      'VITE_QUICK_EXIT_URL=http://127.0.0.1:4173/ npm run build -w @leswa/web && npx tsx scripts/e2e-server.ts',
    url: 'http://127.0.0.1:4173/health',
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
