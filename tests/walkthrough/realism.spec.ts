import { expect, test, type Page } from '@playwright/test'

/* Realism pass of 2026-11-30: wear, fittings, the Sri Lankan setting, camera and lens, sound, visitors, time and weather.
   Screenshots go to design/walkthrough/screens/. The desktop project runs the full tier (post-processing); the mobile
   project runs the light tier (the default under 760 px). */
type State = Record<string, unknown> & {
  where: string
  hall: number
  light: boolean
  reduced: boolean
  quality: string
  post: boolean
  dof: number
  bob: number
  trees: number
  tuk: { x: number; z: number; moving: boolean; visible: boolean } | null
  rain: boolean
  rainParticles: boolean
  rainDrops: boolean
  time: string
  timeMode: string
  sound: boolean
  audio: string
  people: string[]
  fittings: Record<string, number>
  cam: { x: number; y: number; z: number }
}
type Walk = {
  state: () => State
  goto: (x: number, z: number, yaw?: number, eye?: boolean) => boolean
  pitch: (v: number) => void
  hallZ: (h: number) => number
  find: (k: string) => number
  view: (i: number) => void
  tuk: () => void
}
const W = (page: Page) => page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.state())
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

async function open(page: Page, query = '?time=night') {
  await page.goto(`/walkthrough/index.html${query}`)
  await page.waitForFunction(() => (window as unknown as { __walk?: unknown }).__walk, null, { timeout: 120_000 })
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 })
}
async function inside(page: Page, query = '?time=night') {
  await open(page, query)
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  await page.keyboard.press('Escape')
  await expect.poll(async () => (await W(page)).where, { timeout: 60_000 }).toBe('inside')
  await expect(page.locator('#fade')).toHaveCSS('opacity', '0', { timeout: 30_000 })
}
async function place(page: Page, x: number, z: number, yaw = 0, eye = false, settle = 2500) {
  await page.evaluate(([x, z, yaw, eye]) => (window as unknown as { __walk: Walk }).__walk.goto(x as number, z as number, yaw as number, eye as boolean), [x, z, yaw, eye])
  await page.waitForTimeout(settle)
}
const hallZ = (page: Page, h: number) => page.evaluate((h) => (window as unknown as { __walk: Walk }).__walk.hallZ(h), h)

test('forecourt: palms, frangipani and the skyline; the tuk-tuk passes (parked in the light tier)', async ({ page }) => {
  await open(page)
  const s = await W(page)
  expect(s.trees).toBeGreaterThan(15)
  if (s.light) {
    const a = s.tuk!
    await page.waitForTimeout(3000)
    const b = (await W(page)).tuk!
    expect(b.moving).toBe(false)
    expect(b.z).toBe(a.z)
  } else {
    await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.tuk())
    const z0 = (await W(page)).tuk!.z
    await page.waitForTimeout(2500)
    const t = (await W(page)).tuk!
    expect(t.moving).toBe(true)
    expect(t.z).toBeGreaterThan(z0)
  }
  await page.evaluate(() => (document.getElementById('hero')!.style.display = 'none'))
  await page.waitForTimeout(1500)
  await shot(page, 'forecourt')
})

test('the information desk, cloakroom and donor wall; fittings in every hall; a worn floor', async ({ page }) => {
  await inside(page)
  const s = await W(page)
  expect(s.people).toContain('staff')
  expect(s.fittings.trackHead).toBe(48) // a picture-light head for every portrait and alcove
  if (s.light) expect(s.fittings.sprinkler ?? 0).toBe(0)
  else expect(s.fittings.sprinkler).toBeGreaterThan(100)
  await place(page, 0, 12.2, -2.13)
  await shot(page, 'information-desk')
  await place(page, -1.5, -6, 0.4, true)
  await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.pitch(-0.45))
  await page.waitForTimeout(2500)
  await shot(page, 'worn-floor')
})

test('the courtyard at night, between Hall 3 and Hall 4', async ({ page }) => {
  await inside(page)
  const c = await page.evaluate(() => (window as unknown as { __walk: { court: () => { z0: number; z1: number } } }).__walk.court())
  expect(c.z0 - c.z1).toBe(24)
  expect(await hallZ(page, 3)).toBe(c.z1) // Hall 4 starts where the courtyard ends
  await place(page, -5.6, c.z0 - 4, -1.1)
  expect((await W(page)).hall).toBe(-3)
  await expect(page.locator('#hTag')).toHaveText('Courtyard')
  await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.pitch(0.22))
  await page.waitForTimeout(2500)
  await shot(page, 'courtyard-night')
})

test('a portrait in focus with the hall blurred behind (full tier); no post-processing in the light tier', async ({ page }) => {
  await inside(page)
  const s = await W(page)
  expect(s.post).toBe(s.quality === 'full')
  const kant = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.find('kant'))
  await place(page, 0, (await hallZ(page, 2)) - 30, 0, false, 800)
  await page.evaluate((i) => (window as unknown as { __walk: Walk }).__walk.view(i), kant)
  if (s.post) await expect.poll(async () => (await W(page)).dof, { timeout: 60_000 }).toBeGreaterThan(0.95)
  else {
    await page.waitForTimeout(3000)
    expect((await W(page)).dof).toBe(0)
  }
  await page.waitForTimeout(1500)
  await shot(page, 'portrait-focus')
})

test('the school group in Hall 2, and people stepping aside', async ({ page }) => {
  await inside(page)
  const s = await W(page)
  expect(s.people.filter((p) => p === 'student').length).toBe(s.light ? 4 : 5)
  await place(page, 1.5, (await hallZ(page, 1)) - 1.5, 0.6, false, 4000)
  await shot(page, 'school-group')
})

test('the hall at golden hour', async ({ page }) => {
  await inside(page, '?time=golden')
  expect((await W(page)).time).toBe('golden')
  await place(page, 0, (await hallZ(page, 3)) - 3.5)
  await shot(page, 'golden-hour')
})

test('monsoon rain: falling rain outside (not in the light tier), a greyer sky', async ({ page }) => {
  await open(page, '?time=night&rain=1')
  const s = await W(page)
  expect(s.rain).toBe(true)
  expect(s.rainParticles).toBe(!s.light)
  await page.evaluate(() => (document.getElementById('hero')!.style.display = 'none'))
  await page.waitForTimeout(2500)
  if (!s.light) expect((await W(page)).rainDrops).toBe(true)
  await shot(page, 'rain')
})

test('light tier: no post-processing, no rain particles, no moving tuk-tuk', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('csp-light', '1'))
  await open(page, '?time=evening&rain=1')
  const s = await W(page)
  expect(s.quality).toBe('light')
  expect(s.post).toBe(false)
  expect(s.rainParticles).toBe(false)
  const z = s.tuk!.z
  await page.waitForTimeout(4000)
  expect((await W(page)).tuk!.moving).toBe(false)
  expect((await W(page)).tuk!.z).toBe(z)
})

test('reduced motion: no head bob and no focus pulls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await inside(page)
  await place(page, 0, -10, 0, true, 1500)
  await page.locator('canvas').click({ position: { x: 200, y: 140 } })
  await page.keyboard.down('w')
  const bob: number[] = []
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(300)
    bob.push((await W(page)).bob)
  }
  await page.keyboard.up('w')
  expect(bob.every((b) => b === 0)).toBe(true)
  const kant = await page.evaluate(() => (window as unknown as { __walk: Walk }).__walk.find('kant'))
  await page.evaluate((i) => (window as unknown as { __walk: Walk }).__walk.view(i), kant)
  await page.waitForTimeout(2500)
  expect((await W(page)).dof).toBe(0)
})

test('sound stays off until the Sound pill is used; the popover has a volume slider', async ({ page }) => {
  await inside(page)
  await page.waitForTimeout(1500)
  let s = await W(page)
  expect(s.sound).toBe(false)
  expect(s.audio).toBe('none') // no audio context is even created
  await page.locator('#soundBtn2').click()
  await expect(page.locator('#soundPop')).toBeVisible()
  await expect.poll(async () => (await W(page)).audio, { timeout: 10_000 }).toBe('running')
  await page.locator('#vol').fill('35')
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  await expect(page.locator('#soundPop')).toBeHidden()
  s = await W(page)
  expect(s.sound).toBe(false)
})

test('the Time control picks a time of day and monsoon rain', async ({ page }) => {
  await inside(page)
  await page.locator('#timeBtn2').click()
  const pop = page.getByRole('dialog', { name: 'Time of day and weather' })
  await expect(pop).toBeVisible()
  await expect(pop.getByRole('radio', { name: /Now in Colombo/ })).toBeVisible()
  await pop.getByRole('radio', { name: 'Golden afternoon' }).click()
  await expect.poll(async () => (await W(page)).time).toBe('golden')
  await expect(page.locator('#timeBtn2')).toHaveText('Time · Golden afternoon')
  await pop.getByRole('button', { name: 'Monsoon rain' }).click()
  await expect.poll(async () => (await W(page)).rain).toBe(true)
  await page.keyboard.press('Escape')
  await expect(pop).toBeHidden()
})

test('?debug=1 shows frame time and draw calls', async ({ page }) => {
  await inside(page, '?time=night&debug=1')
  await place(page, 0, -12, 0, false, 3000)
  await expect(page.locator('#dbg')).toBeVisible()
  await expect(page.locator('#dbg')).toContainText('ms/frame')
  const perf = await page.evaluate(() => (window as unknown as { __perf: { frameMs: number; calls: number } }).__perf)
  console.log(`${test.info().project.name}: ${perf.frameMs.toFixed(1)} ms/frame, ${perf.calls.toFixed(0)} draw calls (software rendering)`)
  expect(perf.calls).toBeGreaterThan(0)
})
