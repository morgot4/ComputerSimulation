import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  timeout: 45000,
  workers: 1,
  use: {
    channel: process.env.PW_BROWSER ?? 'chrome',
    baseURL: 'http://127.0.0.1:4192/',
    viewport: { width: 1440, height: 940 },
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'pnpm exec vite preview --host 127.0.0.1 --port 4192 --strictPort',
    url: 'http://127.0.0.1:4192/',
    reuseExistingServer: false,
  },
})
