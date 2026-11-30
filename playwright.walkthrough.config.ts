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
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 }, ...gl } },
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, ...gl } },
  ],
  webServer: {
    // python's http.server, with a longer connection queue (the default of 5 drops some of the museum's ~40 parallel requests)
    command: `python3 -c "import http.server as h, functools; h.ThreadingHTTPServer.request_queue_size = 128; h.test(HandlerClass=functools.partial(h.SimpleHTTPRequestHandler, directory='design'), ServerClass=h.ThreadingHTTPServer, port=${PORT}, bind='127.0.0.1')"`,
    port: PORT,
    reuseExistingServer: true,
    timeout: 30_000,
  },
})
