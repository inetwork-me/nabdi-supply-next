import { defineConfig } from '@playwright/test'

// E2E_PORT lets several checkouts (git worktrees) run their own server side by side; default 3300.
const port = process.env.E2E_PORT ?? '3300'

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  use: { baseURL: `http://localhost:${port}` },
  webServer: { command: `npx next start -p ${port}`, url: `http://localhost:${port}/api/health`, reuseExistingServer: true, timeout: 120000 },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 } } },
  ],
})
