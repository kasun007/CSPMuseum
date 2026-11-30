import { expect, test, type Page } from '@playwright/test'

type State = {
  where: string
  phase: string | null
  introPaused: boolean
  auto: boolean
  paused: boolean
  hall: number
  viewing: number
  light: boolean
  reduced: boolean
  avatar: { x: number; y: number; z: number; visible: boolean }
  cam: { x: number; y: number; z: number }
  door: number
  doorR: number
  doorZ: number
  hallDoor: number
  yaw: number
  doorOpen: number
  shafts: number
  dust: boolean
  others: number
  exposure: number
}

const state = (page: Page) => page.evaluate(() => (window as unknown as { __walk: { state: () => State } }).__walk.state())
const shot = (page: Page, name: string) => page.screenshot({ path: `design/walkthrough/screenshots/${test.info().project.name}-${name}.png` })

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

async function open(page: Page, query = '') {
  // a fixed time of day (night) unless a test asks for another, so runs do not depend on the clock in Colombo
  const q = query.includes('time=') ? query : `${query ? query + '&' : '?'}time=night`
  await page.goto(`/walkthrough/index.html${q}`)
  await page.waitForFunction(() => 'window' in globalThis && (window as unknown as { __walk?: unknown }).__walk, null, { timeout: 90_000 })
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 })
}

test('guided tour starts at the top of the steps, the doors open before the visitor reaches them, then the walk continues through the rotunda into Hall 1', async ({ page }) => {
  test.setTimeout(480_000)
  await open(page, '?quality=simplified&speed=8') // software rendering is slow: no post-processing, and the tour inside runs at 8× (the entrance is not sped up)
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  const first = await state(page)
  expect(first.where).toBe('intro')
  expect(first.avatar.z).toBeLessThan(-20) // a short start: already at the top of the steps
  await expect(page.locator('#narr')).toBeVisible()
  await expect(page.locator('#nSub')).toHaveText('The Colombo School of Philosophy — the virtual museum of philosophy.')

  const shots = { foot: false, half: false, doorway: false }
  let maxDoorBeforeDoorway = 0
  let s = first
  const started = Date.now()
  while (s.where !== 'inside' && s.phase !== 'fading' && Date.now() - started < 200_000) {
    s = await state(page)
    // the visitor never passes through a closed leaf
    // the visitor never passes a leaf that is still in the way: at least 80% open (~80°) in the doorway
    if (s.avatar.z < s.doorZ + 0.4) expect(Math.min(s.door, s.doorR), `door at z=${s.avatar.z}`).toBeGreaterThan(79)
    if (s.avatar.z > s.doorZ + 0.5) maxDoorBeforeDoorway = Math.max(maxDoorBeforeDoorway, s.door)
    if (!shots.foot && s.phase === 'wait') {
      shots.foot = true
      await expect(page.locator('#nSub')).toHaveText('Enter the history of thought.')
      await shot(page, '1-top-of-steps')
    }
    if (!shots.half && s.door > 40 && s.door < 65) {
      shots.half = true
      await shot(page, '2-doors-half-open')
    }
    if (!shots.doorway && Math.abs(s.avatar.z - s.doorZ) < 0.8) {
      shots.doorway = true
      await shot(page, '3-visitor-in-doorway')
    }
    await page.waitForTimeout(40)
  }
  expect(shots).toEqual({ foot: true, half: true, doorway: true })
  // the doors were already well open (≥ 80%, up to 1.75 rad ≈ 100°) before the visitor reached the doorway
  expect(maxDoorBeforeDoorway).toBeGreaterThan(79)
  expect(maxDoorBeforeDoorway).toBeLessThan(101)

  // (the cut into the rotunda can take ~40 s under software rendering while the museum's first frame is prepared)
  await expect.poll(async () => (await state(page)).where, { timeout: 90_000 }).toBe('inside')
  await expect(page.locator('#hud')).toHaveClass(/show/)
  await expect(page.locator('#hTag')).toHaveText('Rotunda')
  await expect(page.locator('#narr')).toBeHidden()
  await page.waitForTimeout(900)
  await shot(page, '4-inside-rotunda')
  // the guided walk stops at the timeline mosaic, enters Hall 1 and reaches the first portrait
  await expect(page.locator('#nName')).toHaveText('Seven periods', { timeout: 90_000 })
  await expect(page.locator('#hTag')).toHaveText('Hall 1 of 7', { timeout: 150_000 })
  await expect(page.locator('#nName')).toHaveText('Thales', { timeout: 120_000 })
  expect((await state(page)).auto).toBe(true)
})

test('Pause tour freezes the visitor and the doors; Skip intro lands in the rotunda', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  await page.waitForTimeout(1500)
  // Space pauses (focus off the buttons)
  await page.locator('body').click({ position: { x: 5, y: 300 } })
  await page.keyboard.press(' ')
  const a = await state(page)
  expect(a.introPaused).toBe(true)
  await page.waitForTimeout(1200)
  const b = await state(page)
  expect(b.avatar.z).toBe(a.avatar.z)
  expect(b.cam.z).toBe(a.cam.z)
  await page.getByRole('button', { name: 'Resume tour' }).click()
  // pause again while the doors are moving
  await expect.poll(async () => (await state(page)).door, { timeout: 120_000, intervals: [50] }).toBeGreaterThan(15)
  await page.getByRole('button', { name: 'Pause tour' }).click()
  const c = await state(page)
  await page.waitForTimeout(1000)
  const d = await state(page)
  expect(c.door).toBeLessThan(100)
  expect(d.door).toBe(c.door)
  expect(d.avatar.z).toBe(c.avatar.z)
  await page.getByRole('button', { name: 'Skip intro' }).click()
  await expect.poll(async () => (await state(page)).where).toBe('inside')
  await expect(page.locator('#hud')).toHaveClass(/show/)
  await expect(page.locator('#hTag')).toHaveText('Rotunda')
})

test('Enter the museum: same walk without narration, faster, then Walk myself', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /Enter the museum/ }).click()
  await expect(page.locator('#narr')).toBeHidden()
  const a = await state(page)
  await expect.poll(async () => (await state(page)).avatar.z, { timeout: 60_000 }).toBeLessThan(a.avatar.z) // walking toward the doors
  await expect.poll(async () => (await state(page)).where, { timeout: 180_000 }).toBe('inside')
  await expect(page.locator('#hud')).toHaveClass(/show/)
  await expect(page.locator('#hTag')).toHaveText('Rotunda')
  expect((await state(page)).auto).toBe(false)
  await expect(page.getByRole('button', { name: 'Auto walk' })).toBeVisible()
})

test('Esc skips the intro; Back to entrance steps outside and the doors close', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  await page.waitForTimeout(800)
  await page.keyboard.press('Escape')
  await expect.poll(async () => (await state(page)).where).toBe('inside')
  await page.getByRole('button', { name: 'Back to entrance' }).click()
  await expect.poll(async () => (await state(page)).where, { timeout: 10_000 }).toBe('exit')
  const out = await state(page)
  expect(out.door).toBeGreaterThan(95)
  expect(out.avatar.visible).toBe(true)
  await expect.poll(async () => (await state(page)).where, { timeout: 120_000 }).toBe('entrance')
  expect((await state(page)).door).toBeCloseTo(0, 1)
  await expect(page.locator('#hero')).toHaveCSS('opacity', '1')
})

test('reduced motion: doors shown open, then a cut into the rotunda within 2 s, no camera glide', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const hero = await state(page)
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  const t0 = Date.now()
  const s1 = await state(page)
  expect(s1.reduced).toBe(true)
  expect(s1.door).toBeGreaterThan(99)
  let s = s1
  while (s.where !== 'inside' && Date.now() - t0 < 3000) {
    s = await state(page)
    if (s.where === 'intro') expect(s.cam).toEqual(hero.cam)
    await page.waitForTimeout(30)
  }
  expect(s.where).toBe('inside')
  expect(Date.now() - t0).toBeLessThan(2000)
  await expect(page.locator('#hud')).toHaveClass(/show/)
  await expect(page.locator('#hTag')).toHaveText('Rotunda')
  await expect(page.locator('#nSub')).toHaveText('')
})

test('inside, the rotunda\'s entrance doors stand open onto the night forecourt', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /Enter the museum/ }).click()
  await page.keyboard.press('Escape') // Esc skips the intro for "Enter" as well
  await expect.poll(async () => (await state(page)).where, { timeout: 180_000 }).toBe('inside')
  expect((await state(page)).hallDoor).toBeGreaterThan(99)
  // turn round to face the entrance
  await page.getByRole('button', { name: 'Eye view' }).click()
  await page.locator('body').click({ position: { x: 5, y: 300 } })
  await page.keyboard.down('a')
  await expect.poll(async () => (await state(page)).yaw, { timeout: 30_000, intervals: [20] }).toBeGreaterThan(Math.PI - 0.08)
  await page.keyboard.up('a')
  await page.waitForTimeout(800)
  await shot(page, '5-rotunda-doors-open-to-forecourt')
})

test('Lightweight mode has no light shafts or dust; full mode has both', async ({ page }) => {
  await open(page)
  const s = await state(page)
  if (s.light) {
    expect(s.shafts).toBe(0)
    expect(s.dust).toBe(false)
  } else {
    expect(s.shafts).toBeGreaterThan(20)
    expect(s.dust).toBe(true)
  }
  expect(s.others).toBe(14) // two other visitors in each of the 7 halls
})

test('the guided walk runs from outside, through the courtyard and all seven halls, to the end card', async ({ page }) => {
  test.setTimeout(480_000)
  await open(page, '?speed=16&quality=simplified')
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  await page.keyboard.press('Escape')
  await expect.poll(async () => (await state(page)).where).toBe('inside')
  const seen = new Set<number>()
  const started = Date.now()
  while (Date.now() - started < 440_000) {
    seen.add((await state(page)).hall)
    if (await page.locator('#end').isVisible()) break
    await page.waitForTimeout(250)
  }
  await expect(page.locator('#end')).toBeVisible()
  expect([...seen].filter((h) => h >= 0).sort()).toEqual([0, 1, 2, 3, 4, 5, 6])
  expect(seen.has(-1)).toBe(true) // the tour starts in the rotunda
  expect(seen.has(-3)).toBe(true) // and walks along the courtyard's veranda between Hall 3 and Hall 4
})
