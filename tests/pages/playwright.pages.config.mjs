import { defineConfig } from '@playwright/test'

// Tour walker against a served Pages build (./out under /nabdi-supply-next); no web server is started here.
export default defineConfig({
  testDir: '.',
  outputDir: process.env.WALK_OUT ?? '../../test-results/pages',
  workers: 3,
  reporter: [['line'], ['json', { outputFile: (process.env.WALK_OUT ?? '../../test-results/pages') + '/report.json' }]],
  projects: [{ name: 'desktop', use: { viewport: { width: 1440, height: 900 } } }],
})
