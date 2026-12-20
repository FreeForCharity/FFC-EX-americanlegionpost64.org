import { defineConfig } from '@playwright/test'

const baseURL = process.env.SMOKE_BASE_URL
if (!baseURL) throw new Error('The Post 64 release check requires SMOKE_BASE_URL')

export default defineConfig({
  testDir: './tests/smoke',
  forbidOnly: true,
  use: { baseURL: baseURL.replace(/\/?$/, '/'), serviceWorkers: 'block' },
})
