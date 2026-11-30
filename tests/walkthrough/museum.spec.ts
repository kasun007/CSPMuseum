import { expect, test, type Page } from '@playwright/test'

/* The museum (design/museum): the Blender-built CSP museum kit with a first-person visitor page.
   Screenshots go to design/museum/screens/. Desktop runs the full tier; mobile (390 px) the light tier. */
type M = {
  quality: string
  reduced: boolean
  camera: { position: { x: number; y: number; z: number } }
  state: () => { x: number; z: number; doors: number; hall: number; where: string; portraits: number; cases: number; started: boolean }
  goto: (x: number, z: number, yaw?: number, pitch?: number) => void
}
const S = (page: Page) => page.evaluate(() => (window as unknown as { __museum: M }).__museum.state())
const shot = (page: Page, name: string) => page.screenshot({ path: `design/museum/screens/${test.info().project.name}-${name}.png` })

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

async function enter(page: Page, query = '') {
  await page.goto(`/museum/index.html${query}`)
  await expect(page.getByRole('button', { name: 'Enter the museum' })).toBeEnabled({ timeout: 180_000 })
  await page.getByRole('button', { name: 'Enter the museum' }).click()
  await expect(page.locator('#hud')).toBeVisible()
}

test('loads every area: 41 stand-in portraits, 12 book cases; walks up to the doors, which open', async ({ page }) => {
  await enter(page)
  const s = await S(page)
  expect(s.portraits).toBe(41)
  expect(s.cases).toBe(12)
  expect(s.where).toBe('Forecourt')
  await shot(page, 'forecourt')
  await page.evaluate(() => (window as unknown as { __museum: M }).__museum.goto(0, 4))
  await expect.poll(async () => (await S(page)).doors, { timeout: 60_000 }).toBeGreaterThan(0.9)
})

test('Go to moves between rooms by keyboard; the room name updates', async ({ page }) => {
  await enter(page)
  await page.getByRole('button', { name: 'Go to' }).click()
  await expect(page.getByRole('navigation', { name: 'Go to a room' })).toBeVisible()
  await page.getByRole('button', { name: /The CSP Library/ }).press('Enter')
  await expect(page.locator('#hall')).toHaveText('The CSP Library', { timeout: 30_000 })
  await page.waitForTimeout(1200)
  await shot(page, 'library')
  await page.getByRole('button', { name: 'Go to' }).click()
  await page.getByRole('button', { name: /Hall 4/ }).click()
  await expect(page.locator('#hall')).toHaveText(/^Hall 4 · /, { timeout: 30_000 })
  await page.waitForTimeout(1200)
  await shot(page, 'hall-4')
})

test('clicking a portrait shows its name, dates and the stand-in label', async ({ page }) => {
  await enter(page)
  const [x, y] = await page.evaluate(async () => {
    const M = (window as unknown as { __museum: M & { museum: { portraits: { name: string; position: { x: number; z: number; clone: () => { project: (c: unknown) => { x: number; y: number } } }; facing: { x: number } }[] } } }).__museum
    const k = M.museum.portraits.find((q) => q.name === 'Immanuel Kant')!
    M.goto(k.position.x + k.facing.x * 4.5, k.position.z, k.facing.x > 0 ? Math.PI / 2 : -Math.PI / 2, 0.05)
    await new Promise((r) => setTimeout(r, 1500))
    const v = k.position.clone().project(M.camera)
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]
  })
  await page.mouse.click(x, y)
  await expect(page.locator('#cardName')).toHaveText('Immanuel Kant')
  await expect(page.locator('#cardLine')).toHaveText('1724 – 1804')
  await expect(page.locator('#cardNote')).toHaveText('Stand-in — licensed portrait to come')
  await shot(page, 'portrait-card')
  await page.keyboard.press('Escape')
  await expect(page.locator('#card')).toBeHidden()
})

test('quality: light under 760 px or with Lightweight mode; reduced motion opens the doors at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await enter(page)
  const q = await page.evaluate(() => (window as unknown as { __museum: M }).__museum.quality)
  expect(q).toBe((page.viewportSize()?.width ?? 1440) < 760 ? 'light' : 'full')
  await page.evaluate(() => (window as unknown as { __museum: M }).__museum.goto(0, 4))
  await page.waitForTimeout(400)
  expect((await S(page)).doors).toBe(1)
})
