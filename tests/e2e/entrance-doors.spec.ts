import { expect, test, type Page } from '@playwright/test'

type S = { phase: string; visitorZ: number; door: number; cam: [number, number, number]; mode: string | null; paused: boolean }
const DOOR_Z = -29
const state = (page: Page) => page.evaluate(() => (window as unknown as { __cspEntrance: { state: () => S } }).__cspEntrance.state())

async function open(page: Page, q = '') {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/en?quality=simplified&debug=1${q}`)
  await expect(page.locator('canvas')).toBeVisible({ timeout: 30_000 })
  await page.waitForFunction(() => (window as unknown as { __cspEntrance?: { state: () => S } }).__cspEntrance?.state().cam, null, { timeout: 30_000 })
}

test.describe('entrance doors and the outside-in tour', () => {
  // heavy 3D sequences: one at a time, so the software renderer in CI keeps a usable frame rate
  test.describe.configure({ mode: 'serial' })
  test.setTimeout(300_000)

  test('a plain visit (no overrides, any quality tier) shows the 3D portico and the tour starts outside', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/en?debug=1')
    // a click before the quality check finishes is queued, not sent straight to Hall 1
    await page.getByRole('button', { name: 'Take a guided tour' }).click()
    await expect(page.locator('canvas')).toBeVisible({ timeout: 30_000 })
    await expect.poll(async () => (await state(page)).phase, { timeout: 30_000 }).toBe('approach')
    expect(page.url()).not.toContain('/museum/')
    await expect(page.getByRole('region', { name: 'Guided tour' })).toBeVisible()
  })

  test('Take a guided tour: walks up, the doors open first, then Hall 1 and the guided walk', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await open(page)
    await page.getByRole('button', { name: 'Take a guided tour' }).click()
    await expect.poll(async () => (await state(page)).phase).toBe('approach')
    expect((await state(page)).visitorZ).toBeGreaterThan(15)
    const bar = page.getByRole('region', { name: 'Guided tour' })
    await expect(bar.getByText('The Colombo School of Philosophy — the virtual museum of philosophy.')).toBeVisible()
    let maxDoorOutside = 0
    const started = Date.now()
    while (!page.url().includes('/museum/hall-1') && Date.now() - started < 200_000) {
      const s = await state(page).catch(() => null)
      if (!s) break
      if (s.visitorZ < DOOR_Z + 0.4) expect(s.door, `door when visitor at ${s.visitorZ}`).toBeGreaterThan(95)
      else maxDoorOutside = Math.max(maxDoorOutside, s.door)
      if (s.phase === 'climb') await expect(bar.getByText('Enter the history of thought.')).toBeVisible()
      await page.waitForTimeout(60)
    }
    expect(maxDoorOutside).toBeGreaterThan(99)
    await expect(page).toHaveURL(/\/en\/museum\/hall-1\?quality=simplified$/, { timeout: 30_000 })
    await expect(page.getByText('Hall 1 of 7')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Pause walk' })).toBeVisible({ timeout: 30_000 })
    expect(errors).toEqual([])
  })

  test('Pause freezes the visitor and the doors; Skip intro goes to Hall 1', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'Take a guided tour' }).click()
    await expect.poll(async () => (await state(page)).door, { timeout: 240_000, intervals: [50] }).toBeGreaterThan(10)
    await page.getByRole('button', { name: 'Pause tour' }).click()
    const a = await state(page)
    await page.waitForTimeout(1000)
    const b = await state(page)
    expect(b.door).toBe(a.door)
    expect(b.visitorZ).toBe(a.visitorZ)
    expect(a.door).toBeLessThan(99)
    await page.getByRole('button', { name: 'Skip intro' }).click()
    await expect(page).toHaveURL(/\/en\/museum\/hall-1/)
  })

  test('Enter the museum: no narration, then Walk myself in Hall 1', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: /Enter the museum/ }).click()
    await expect(page.getByRole('region', { name: 'Guided tour' })).toHaveCount(0)
    await expect(page).toHaveURL(/\/en\/museum\/hall-1\?walk=self/, { timeout: 180_000 })
    await expect(page.getByRole('button', { name: 'Auto walk' })).toBeVisible({ timeout: 30_000 })
  })

  test('reduced motion: doors open, then Hall 1 within 2 s, no camera glide', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page)
    const hero = (await state(page)).cam
    await page.getByRole('button', { name: 'Take a guided tour' }).click()
    const t0 = Date.now()
    await expect.poll(async () => (await state(page)).door).toBe(100)
    let s = await state(page)
    while (s.phase !== 'done' && Date.now() - t0 < 3000) {
      expect(s.cam).toEqual(hero) // no camera glide
      await page.waitForTimeout(40)
      s = await state(page)
    }
    // the cut is decided after the 1 s door view (navigation time on top depends on the server)
    expect(s.phase).toBe('done')
    expect(Date.now() - t0).toBeLessThan(1500)
    await expect(page).toHaveURL(/\/en\/museum\/hall-1/, { timeout: 10_000 })
  })

  test('Back to entrance: the visitor steps out and the doors close', async ({ page }) => {
    await open(page, '&exit=1')
    await expect.poll(async () => (await state(page)).phase).toBe('out')
    expect((await state(page)).door).toBe(100)
    await expect.poll(async () => (await state(page)).phase, { timeout: 120_000 }).toBe('idle')
    expect((await state(page)).door).toBe(0)
    await expect(page.getByRole('heading', { level: 1, name: 'The virtual museum of philosophy' })).toBeVisible()
  })
})
