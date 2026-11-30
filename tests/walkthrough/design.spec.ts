import { expect, test, type Page } from '@playwright/test'

/* Design changes of 2026-11-27: era halls, rotunda, labels, quiet interface, people. Screenshots go to design/walkthrough/screens/. */
type Walk = { hallZ: (h: number) => number; library: () => string[]; openLib: (i: number) => void; find: (k: string) => number; view: (i: number) => void; exhibits: () => { key: string; hall: number; niche: boolean; label: boolean }[]; cases: () => { id: string; parts: number }[]; state: () => Record<string, unknown> & { where: string; hall: number; light: boolean; reduced: boolean }; goto: (x: number, z: number, yaw?: number, eye?: boolean) => boolean; pitch: (v: number) => void }
const walk = (page: Page) => page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.state())
const L = 44
const hallZ = (page: Page, h: number) => page.evaluate((h) => (window as unknown as { __walk: Walk }).__walk.hallZ(h), h)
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
  const q = query.includes('time=') ? query : `${query ? query + '&' : '?'}time=night`
  await page.goto(`/walkthrough/index.html${q}`)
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
    await place(page, 0, (await hallZ(page, h)) - 3.5, 0, false, 2500)
    expect((await walk(page)).hall).toBe(h)
    await shot(page, `hall-${h + 1}`)
  }
})

test('light and materials: era light per hall, CC0 texture sets, shadows only in full quality', async ({ page }) => {
  await inside(page)
  const s0 = (await walk(page)) as unknown as { light: boolean; shadows: boolean; textures: Record<string, boolean>; hemi: string }
  expect(s0.shadows).toBe(!s0.light)
  await expect.poll(async () => Object.values(((await walk(page)) as unknown as { textures: Record<string, boolean> }).textures).every(Boolean), { timeout: 60_000 }).toBe(true)
  const hemi: string[] = []
  for (const h of [0, 1, 3, 6]) {
    await place(page, 0, (await hallZ(page, h)) - 8, 0, false, 2500)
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

test('interface: quiet while walking, card-in-card panels, hall title, pointer ring, navy fades', async ({ page }) => {
  await inside(page)
  // one panel style: the map is a white card-in-card; the fade is navy
  await expect(page.locator('#map')).toHaveClass(/card/)
  await expect(page.locator('#map')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.locator('#fade')).toHaveCSS('background-color', 'rgb(20, 38, 58)')
  // quiet interface: walk for more than 2 s, the bar fades to 15%; a mouse move brings it back
  await place(page, 0, -12, 0)
  await page.locator('canvas').click({ position: { x: 200, y: 140 } })
  await page.keyboard.down('w')
  await expect.poll(async () => ((await walk(page)) as unknown as { quiet: boolean }).quiet, { timeout: 30_000 }).toBe(true)
  await expect(page.locator('#bar')).toHaveCSS('opacity', '0.15', { timeout: 5000 })
  await page.keyboard.up('w')
  await page.mouse.move(300, 300)
  await page.mouse.move(320, 310)
  await expect(page.locator('#bar')).toHaveCSS('opacity', '1', { timeout: 5000 })
  // hall title: walking through the doorway into Hall 2 shows a large centred title, then it docks
  await place(page, 0, -L + 2.5, 0, false, 600)
  await page.keyboard.down('w')
  await expect(page.locator('#btName')).toHaveText('Hall 2 · Medieval', { timeout: 30_000 })
  await expect(page.locator('#bigTitle')).toHaveClass(/show/)
  await page.keyboard.up('w')
  await shot(page, 'hall-title')
  await expect(page.locator('#hTag')).toHaveText('Hall 2 of 7')
  await expect(page.locator('#hall')).not.toHaveClass(/away/, { timeout: 30_000 })
  // pointer ring: looking straight at a portrait names it
  await place(page, 2.3, -2 * L - 26, Math.PI / 2, true, 2500)
  await expect.poll(async () => ((await walk(page)) as unknown as { ring: string }).ring, { timeout: 30_000 }).toBe('John Locke')
  await expect(page.locator('#ringName')).toHaveText('John Locke')
  await shot(page, 'pointer')
})

test('reduced motion: no hall title animation, no glides, Lightweight works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await inside(page)
  const s = await walk(page)
  expect(s.reduced).toBe(true)
  await place(page, 0, -L + 2.5, 0, false, 600)
  await page.locator('canvas').click({ position: { x: 200, y: 140 } })
  await page.keyboard.down('w')
  await expect(page.locator('#hTag')).toHaveText('Hall 2 of 7', { timeout: 30_000 })
  await page.keyboard.up('w')
  await expect(page.locator('#bigTitle')).not.toHaveClass(/show/)
  await expect(page.locator('#hall')).not.toHaveClass(/away/)
  // reading a label is a cut, not a glide
  const kant = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.find('kant'))
  await page.evaluate((i) => (window as unknown as { __walk: Walk }).__walk.view(i), kant)
  await page.waitForTimeout(400)
  expect(((await walk(page)) as unknown as { settled: boolean }).settled).toBe(true)
})

test('people: a guard by every doorway, bench sitters, talking pairs, patrols, a school group; posted guards block the way', async ({ page }) => {
  await inside(page)
  const s = (await walk(page)) as unknown as { people: string[]; others: number; light: boolean }
  const count = (k: string) => s.people.filter((p) => p === k).length
  expect(count('guard')).toBe(8)
  expect(count('sit')).toBe(3) // Halls 1, 3 and 5 (fewer people in Halls 6–7)
  expect(count('talk')).toBe(6) // Halls 1, 3 and 4
  expect(count('patrol')).toBe(s.light ? 4 : 7)
  expect(count('teacher')).toBe(1)
  expect(count('student')).toBe(s.light ? 4 : 5)
  expect(count('couple')).toBe(2)
  expect(count('photo') + count('sketch') + count('staff')).toBe(3)
  expect(s.others).toBe(14)
  // Hall 1: the talking pair by the windows and the visitor on the bench
  await place(page, 1.2, -4.5, 0.35, false, 3000)
  await shot(page, 'people-hall-1')
  // walking into the guard beside Hall 2's doorway stops short of them
  await place(page, -2.95, -L - 3.2, Math.PI, false, 600)
  await page.locator('canvas').click({ position: { x: 200, y: 140 } })
  await page.keyboard.down('w')
  await page.waitForTimeout(2500)
  await page.keyboard.up('w')
  const a = (await walk(page)) as unknown as { avatar: { x: number; z: number } }
  expect(Math.hypot(a.avatar.x + 2.95, a.avatar.z - (-L - 1.05))).toBeGreaterThan(0.5)
  expect(a.avatar.z).toBeLessThan(-L - 1.4)
})

test('Lightweight mode: the simpler version runs the same museum (no shadows, no shafts, colour maps only)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('csp-light', '1'))
  await inside(page)
  const s = (await walk(page)) as unknown as { light: boolean; shadows: boolean; shafts: number; dust: boolean; benches: number; alcoves: number }
  expect(s.light).toBe(true)
  expect(s.shadows).toBe(false)
  expect(s.shafts).toBe(0)
  expect(s.dust).toBe(false)
  expect(s.benches).toBe(14)
  expect(s.alcoves).toBe(7)
  await place(page, 0, 18.4, 0, false, 2500)
  await shot(page, 'lightweight-rotunda')
  await place(page, 0, (await hallZ(page, 3)) - 3.5, 0, false, 2500)
  await shot(page, 'lightweight-hall-4')
})

test('CSP Library: only CSP publications, face-out; a book opens its card; supplied photos hang in their frames', async ({ page }) => {
  await inside(page)
  const titles = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.library())
  expect(titles).toEqual(['The Realness of the Artistic Object', 'Philosophical Papers', 'Being and Thought', 'Politics of Universality', 'An Introduction to an Alternative Nalinism', 'After Finitude (Sinhala)'])
  await page.getByRole('button', { name: 'CSP Library' }).click()
  await expect(page.locator('#hTag')).toHaveText('CSP Library', { timeout: 30_000 })
  await expect(page.locator('#fade')).toHaveCSS('opacity', '0', { timeout: 30_000 })
  await page.waitForTimeout(2500)
  await shot(page, 'library')
  await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.openLib(1))
  await page.getByRole('button', { name: /Open exhibit · Philosophical Papers/ }).click()
  const dlg = page.getByRole('dialog')
  await expect(dlg).toContainText('ed. Ranga Manupriya')
  await expect(dlg).toContainText('Price: Rs. 1,650 · Launched: To be added')
  await expect(dlg.getByRole('link', { name: 'View on csp.lk' })).toHaveAttribute('href', 'https://csp.lk/en/books/index.html')
  await shot(page, 'library-book')
  await page.keyboard.press('Escape')
  // a supplied test photo in a Hall 3 frame, labelled as a test image
  const d = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.find('descartes'))
  await place(page, 0, -2 * L - 14, 0, false, 600)
  await page.evaluate((i) => (window as unknown as { __walk: Walk }).__walk.view(i), d)
  await page.getByRole('button', { name: /Open exhibit · René Descartes/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Test image supplied by the site owner')
  await page.keyboard.press('Escape')
  await place(page, 2.3, -2 * L - 16, Math.PI / 2, true, 3000)
  await shot(page, 'test-photo-descartes')
})
