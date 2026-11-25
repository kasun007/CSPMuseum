/**
 * Dev helper: screenshot pages of a running server for visual review.
 * Usage: pnpm tsx scripts/screenshot.ts /en/styleguide [/si ...] [--mobile] [--out dir] [--wait ms]
 */
import { chromium, devices } from '@playwright/test'

const args = process.argv.slice(2)
const mobile = args.includes('--mobile')
const outIdx = args.indexOf('--out')
const out = outIdx >= 0 ? args[outIdx + 1] : '/tmp/csp-shots'
const waitIdx = args.indexOf('--wait')
const wait = waitIdx >= 0 ? Number(args[waitIdx + 1]) : 500
const full = args.includes('--full')
const paths = args.filter((a, i) => a.startsWith('/') && args[i - 1] !== '--out')
const base = process.env.BASE_URL ?? 'http://localhost:3000'

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext(mobile ? devices['Pixel 7'] : { viewport: { width: 1600, height: 1000 } })
const page = await ctx.newPage()
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}] ${m.text().slice(0, 300)}`)
})
page.on('pageerror', (e) => console.log(`[pageerror] ${e.message}`))
for (const p of paths) {
  await page.goto(base + p, { waitUntil: 'networkidle' })
  await page.waitForTimeout(wait)
  const file = `${out}/${p.replace(/[/?=&,]/g, '_') || 'root'}${mobile ? '-m' : ''}.png`
  await page.screenshot({ path: file, fullPage: full })
  console.log(file)
}
await browser.close()
