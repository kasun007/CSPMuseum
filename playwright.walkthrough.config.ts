import { defineConfig } from '@playwright/test'

/** Tests for the design prototype in design/walkthrough (served as static files). */
const PORT = 8765
const gl = { launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } }

export default defineConfig({
  testDir: 'tests/walkthrough',
  fullyParallel: false,
  // one browser at a time: two software-rendered (SwiftShader) 3D pages compete for the CPU and skew the timing checks
  workers: 1,
  timeout: 240_000,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 }, ...gl } },
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, ...gl } },
  ],
  webServer: {
    command: `python3 -m http.server ${PORT} --directory design`,
    port: PORT,
    reuseExistingServer: true,
    timeout: 30_000,
  },
})
