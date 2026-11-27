import { expect, test, type Page } from '@playwright/test'

/* Design changes of 2026-11-27: era halls, rotunda, labels, quiet interface, people. Screenshots go to design/walkthrough/screens/. */
type Walk = { state: () => Record<string, unknown> & { where: string; hall: number; light: boolean; reduced: boolean }; goto: (x: number, z: number, yaw?: number, eye?: boolean) => boolean; pitch: (v: number) => void }
const walk = (page: Page) => page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.state())
const L = 44
const shot = (page: Page, name: string) => page.screenshot({ path: `design/walkthrough/screens/${test.info().project.name}-${name}.png` })

let errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
})
test.afterEach(() => {
  expect(errors, errors.join('\n')).toEqual([])
})

async function inside(page: Page, query = '') {
  await page.goto(`/walkthrough/index.html${query}`)
  await page.waitForFunction(() => (window as unknown as { __walk?: unknown }).__walk, null, { timeout: 90_000 })
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 })
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  await page.keyboard.press('Escape')
  await expect.poll(async () => (await walk(page)).where, { timeout: 30_000 }).toBe('inside')
  await expect(page.locator('#fade')).toHaveCSS('opacity', '0', { timeout: 30_000 })
}
async function place(page: Page, x: number, z: number, yaw = 0, eye = false, settle = 1500) {
  await page.evaluate(([x, z, yaw, eye]) => (window as unknown as { __walk: Walk }).__walk.goto(x as number, z as number, yaw as number, eye as boolean), [x, z, yaw, eye])
  await page.waitForTimeout(settle)
}

test('the rotunda, then each era hall', async ({ page }) => {
  await inside(page)
  const s = await walk(page)
  expect(s.hall).toBe(-1)
  await expect(page.locator('#hTag')).toHaveText('Rotunda')
  await place(page, 0, 18.4, 0, false, 2500)
  await shot(page, 'rotunda')
  for (let h = 0; h < 7; h++) {
    await place(page, 0, -h * L - 3.5, 0, false, 2500)
    expect((await walk(page)).hall).toBe(h)
    await shot(page, `hall-${h + 1}`)
  }
})

test('light and materials: era light per hall, CC0 texture sets, shadows only in full quality', async ({ page }) => {
  await inside(page)
  const s0 = (await walk(page)) as Record<string, unknown> & { light: boolean; shadows: boolean; textures: Record<string, boolean>; hemi: string }
  expect(s0.shadows).toBe(!s0.light)
  await expect.poll(async () => Object.values(((await walk(page)) as unknown as { textures: Record<string, boolean> }).textures).every(Boolean), { timeout: 60_000 }).toBe(true)
  const hemi: string[] = []
  for (const h of [0, 1, 3, 6]) {
    await place(page, 0, -h * L - 8, 0, false, 2500)
    hemi.push(((await walk(page)) as unknown as { hemi: string }).hemi)
  }
  expect(new Set(hemi).size).toBe(4) // each era has its own light colour
})
