import { defineConfig, devices } from '@playwright/test';

// Builds the demo bundle, serves dev/, and runs the E2E specs against it.
export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:8130',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'npm run build && node scripts/serve-dev.js',
    url: 'http://localhost:8130',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
