import { expect, test, type Page } from '@playwright/test'

/* Design changes of 2026-11-27: era halls, rotunda, labels, quiet interface, people. Screenshots go to design/walkthrough/screens/. */
type Walk = { find: (k: string) => number; view: (i: number) => void; exhibits: () => { key: string; hall: number; niche: boolean; label: boolean }[]; cases: () => { id: string; parts: number }[]; state: () => Record<string, unknown> & { where: string; hall: number; light: boolean; reduced: boolean }; goto: (x: number, z: number, yaw?: number, eye?: boolean) => boolean; pitch: (v: number) => void }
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

test('exhibits: niches in Hall 1, frames elsewhere, a wall label beside every portrait; Open exhibit', async ({ page }) => {
  await inside(page)
  const ex = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.exhibits())
  expect(ex.length).toBe(41)
  expect(ex.every((e) => e.label)).toBe(true)
  expect(ex.filter((e) => e.hall === 0).every((e) => e.niche)).toBe(true)
  expect(ex.filter((e) => e.hall > 0).some((e) => e.niche)).toBe(false)
  const cases = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.cases())
  expect(cases.length).toBe(12)
  // stop at Kant: the camera reads the wall label; the card is a short "Open exhibit" pill
  const kant = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.find('kant'))
  await place(page, 0, -2 * L - 30, 0)
  await page.evaluate((i) => (window as unknown as { __walk: Walk }).__walk.view(i), kant)
  await expect(page.getByRole('button', { name: /Open exhibit · Immanuel Kant/ })).toBeVisible()
  await expect.poll(async () => ((await walk(page)) as unknown as { settled: boolean }).settled, { timeout: 60_000 }).toBe(true)
  await shot(page, 'wall-label')
  await page.getByRole('button', { name: /Open exhibit/ }).click()
  const dlg = page.getByRole('dialog')
  await expect(dlg).toBeVisible()
  await expect(dlg.getByRole('heading', { name: 'Immanuel Kant' })).toBeVisible()
  await expect(dlg).toContainText('Kant spent his whole life in and around Königsberg')
  await expect(dlg).toContainText('Stand-in')
  await shot(page, 'open-exhibit')
  await page.keyboard.press('Escape')
  await expect(dlg).toBeHidden()
  // a niche in Hall 1 and a display case
  const plato = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.find('plato'))
  await place(page, 0, -14, 0, false, 800)
  await page.evaluate((i) => (window as unknown as { __walk: Walk }).__walk.view(i), plato)
  await expect.poll(async () => ((await walk(page)) as unknown as { settled: boolean }).settled, { timeout: 60_000 }).toBe(true)
  await shot(page, 'niche-label')
  await place(page, 0.4, -2 * L - 16.6, -Math.PI / 2 - 0.12, true, 800)
  await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.pitch(0.12))
  await page.waitForTimeout(3500)
  await shot(page, 'display-case')
})
