import { expect, test, type Page } from '@playwright/test'

/* The museum (design/museum): the Blender-built CSP museum kit with a first-person visitor page.
   Screenshots go to design/museum/screens/. Desktop runs the full tier; mobile (390 px) the light tier. */
type M = {
  quality: string
  reduced: boolean
  camera: { position: { x: number; y: number; z: number } }
  state: () => {
    mode: string; view: string; x: number; z: number; doors: number; hall: number; where: string; portraits: number; cases: number; started: boolean
    stop: number; nStops: number; phase: string; paused: boolean; visitor: boolean; avatarVisible: boolean; mediaShown: number
  }
  stops: { kind: string; name: string; img?: string; credit?: string }[]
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
    const tx = k.position.x + k.facing.x * 4.5
    for (let i = 0; i < 200 && Math.abs(M.camera.position.x - tx) > 0.01; i++) await new Promise((r) => setTimeout(r, 100)) // wait for a frame at the new place
    await new Promise((r) => setTimeout(r, 300))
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
  await expect.poll(async () => (await S(page)).doors, { timeout: 20_000 }).toBe(1)
})

async function tour(page: Page, query: string) {
  await page.goto(`/museum/index.html${query}`)
  await expect(page.getByRole('button', { name: 'Take a guided tour' })).toBeEnabled({ timeout: 180_000 })
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  await expect(page.getByRole('region', { name: 'Guided tour' })).toBeVisible()
}

test('guided tour: the visitor climbs the steps, the doors open before they go in, then rotunda, library and Hall 1', async ({ page }) => {
  test.setTimeout(420_000)
  await tour(page, '?quality=simplified&speed=4')
  let s = await S(page)
  expect(s.mode).toBe('tour')
  expect(s.visitor).toBe(true) // the supplied rigged visitor (design/walkthrough/assets/models/visitor.glb)
  expect(s.avatarVisible).toBe(true)
  const started = Date.now()
  let sawDoorsWait = false
  while (Date.now() - started < 300_000) {
    s = await S(page)
    if (s.stop === 0 && s.phase === 'doors') sawDoorsWait = true
    if (s.z < -3.9 && s.z > -5.3) expect(s.doors, `doors at z=${s.z}`).toBeGreaterThan(0.9) // never through a closed door
    if (s.stop === 0 && s.phase === 'dwell' && !(await page.locator('#nName').textContent())?.includes('Walking')) {
      await expect(page.locator('#nLine')).toHaveText('Enter the history of thought.')
    }
    if (s.stop >= 4 && s.phase === 'dwell') break
    await page.waitForTimeout(150)
  }
  expect(sawDoorsWait).toBe(true)
  await expect(page.locator('#nName')).toHaveText('Thales')
  await expect(page.locator('#nCredit')).toHaveText('Stand-in — licensed portrait to come')
  await expect(page.locator('#hall')).toHaveText('Hall 1 · Ancient philosophy')
  await page.waitForTimeout(1500)
  await shot(page, 'tour-thales')
})

test('tour controls: Pause freezes the visitor, Next and Previous move between stops, entered portraits show their credit', async ({ page }) => {
  await tour(page, '?quality=simplified')
  expect((await S(page)).mediaShown).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Pause tour' }).click()
  const a = await S(page)
  await page.waitForTimeout(1200)
  const b = await S(page)
  expect(b.paused).toBe(true)
  expect(b.z).toBe(a.z)
  await page.getByRole('button', { name: 'Resume tour' }).click()
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.locator('#nName')).toHaveText('Socrates')
  await expect(page.locator('#nCredit')).toContainText('Photograph supplied by the site owner')
  await expect(page.locator('#nImg')).toBeVisible()
  await page.waitForTimeout(1500)
  await shot(page, 'tour-socrates')
  await page.getByRole('button', { name: 'Previous' }).click()
  await expect(page.locator('#nName')).toHaveText('Thales')
  await page.getByRole('button', { name: 'Walk myself' }).click()
  await expect(page.getByRole('region', { name: 'Guided tour' })).toBeHidden()
  expect((await S(page)).mode).toBe('walk')
  await page.getByRole('button', { name: 'Visitor view' }).click()
  await expect.poll(async () => (await S(page)).avatarVisible, { timeout: 20_000 }).toBe(true)
  await expect(page.getByRole('button', { name: 'Eye view' })).toBeVisible()
})

test('reduced motion: the tour cuts between stops (no walking), doors shown open', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tour(page, '?quality=light')
  const s = await S(page)
  expect(s.phase).not.toBe('walk')
  expect(s.z).toBeCloseTo(-1.6, 1) // already at the top of the steps
  await expect.poll(async () => (await S(page)).doors).toBe(1)
  await page.getByRole('button', { name: 'Next' }).click()
  const r = await S(page)
  expect(r.phase).toBe('dwell')
  expect(r.z).toBeCloseTo(-19.5, 1)
})

test('the whole tour runs through all seven halls to the end card; After Finitude shows its CSP cover', async ({ page }) => {
  test.setTimeout(420_000)
  await tour(page, '?quality=light&speed=64')
  const stops = await page.evaluate(() => (window as unknown as { __museum: M }).__museum.stops)
  expect(stops.filter((x) => x.kind === 'portrait')).toHaveLength(41)
  expect(stops.filter((x) => x.kind === 'book')).toHaveLength(12)
  expect(stops.find((x) => x.name === 'After Finitude')!.img).toContain('after-finitude-si.jpg')
  const halls = new Set<number>()
  const started = Date.now()
  while (Date.now() - started < 380_000 && !(await page.locator('#end').isVisible())) {
    halls.add((await S(page)).hall)
    await page.waitForTimeout(200)
  }
  await expect(page.locator('#end')).toBeVisible()
  expect([...halls].filter((h) => h > 0).sort()).toEqual([1, 2, 3, 4, 5, 6, 7])
  await page.getByRole('button', { name: 'Walk myself' }).click()
  expect((await S(page)).mode).toBe('walk')
})
