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
    time: string; timeMode: string; rain: boolean; rainParticles: boolean; rainDrops: boolean; sound: boolean; audio: string; people: string[]; speed: number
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
  await page.goto(`/museum/classic.html${query}`)
  await expect(page.getByRole('button', { name: 'Enter the museum' })).toBeEnabled({ timeout: 180_000 })
  await page.getByRole('button', { name: 'Enter the museum' }).click()
  await expect(page.locator('#hud')).toBeVisible()
}

test('loads every area: 41 stand-in portraits, 12 book cases; the doors stay shut until the visitor reaches them, then open', async ({ page }) => {
  test.setTimeout(360_000)
  await enter(page)
  const s = await S(page)
  expect(s.portraits).toBe(41)
  expect(s.cases).toBe(12)
  expect(s.where).toBe('Forecourt')
  await shot(page, 'forecourt')
  expect(s.doors).toBe(0) // from the far end of the forecourt
  await page.evaluate(() => (window as unknown as { __museum: M }).__museum.goto(0, 0)) // 4 m out, at the foot of the portico: still shut
  await page.waitForTimeout(4000)
  expect((await S(page)).doors).toBe(0)
  await page.evaluate(() => (window as unknown as { __museum: M }).__museum.goto(0, -2)) // at the doors: they open
  await expect.poll(async () => (await S(page)).doors, { timeout: 150_000 }).toBeGreaterThan(0.9)
})

test('Go to moves between rooms by keyboard; the room name updates', async ({ page }) => {
  await enter(page)
  await page.getByRole('button', { name: 'Go to' }).click()
  await expect(page.getByRole('navigation', { name: 'Go to a room' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Go to a room' }).getByRole('button', { name: /The CSP Library/ }).press('Enter')
  await expect(page.locator('#hall')).toHaveText('The CSP Library', { timeout: 30_000 })
  await page.waitForTimeout(1200)
  await shot(page, 'library')
  await page.getByRole('button', { name: 'Go to' }).click()
  await page.getByRole('navigation', { name: 'Go to a room' }).getByRole('button', { name: /Hall 4/ }).click()
  await expect(page.locator('#hall')).toHaveText(/^Hall 4 · /, { timeout: 30_000 })
  await page.waitForTimeout(1200)
  await shot(page, 'hall-4')
})

test('clicking a portrait shows its name, dates and the stand-in label', async ({ page }) => {
  await enter(page)
  await page.getByRole('button', { name: 'Eye view' }).click() // the camera at the visitor's eyes, so the portrait is not behind them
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

test('the CSP Library shows the six supplied CSP book models on its shelf and its reading table; clicking one gives its English and Sinhala titles', async ({ page }) => {
  await enter(page)
  await page.getByRole('button', { name: 'Eye view' }).click()
  const r = await page.evaluate(async () => {
    type O = { visible: boolean; getWorldPosition: (v: unknown) => { project: (c: unknown) => { x: number; y: number } } }
    const M = (window as unknown as { __museum: M & { museum: { group: { getObjectByName: (n: string) => O | undefined } } } }).__museum
    const g = M.museum.group, s = M.stops.find((x) => x.kind === 'csp') as unknown as { x: number; z: number; yaw: number; line: string }
    const models = [0, 1, 2, 3, 4, 5].filter((i) => g.getObjectByName(`CSP_Model_${i}`)).length
    const onTable = [0, 1, 2, 3, 4, 5].filter((i) => (M as unknown as { museum: { group: { parent: { getObjectByName: (n: string) => O | undefined } } } }).museum.group.parent.getObjectByName(`CSP_Table_${i}`)).length
    const hidden = [0, 1, 2, 3, 4, 5].every((i) => !g.getObjectByName(`CSP_Book_${i}`)!.visible)
    M.goto(s.x, s.z, s.yaw, 0.1)
    for (let i = 0; i < 200 && Math.abs(M.camera.position.x - s.x) > 0.01; i++) await new Promise((res) => setTimeout(res, 100))
    await new Promise((res) => setTimeout(res, 300))
    const THREE = M.camera.position.constructor as new () => unknown
    const scene = (M as unknown as { museum: { group: { parent: { getObjectByName: (n: string) => O | undefined } } } }).museum.group.parent
    const v = scene.getObjectByName('CSP_Table_1')!.getWorldPosition(new THREE()).project(M.camera)
    return { models, onTable, hidden, line: s.line, xy: [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight] }
  })
  expect(r.models).toBe(6)
  expect(r.onTable).toBe(6)
  expect(r.hidden).toBe(true)
  expect(r.line).toContain('Politics of Universality')
  await page.mouse.click(r.xy[0], r.xy[1])
  await expect(page.locator('#cardName')).toHaveText('Being and Thought')
  await expect(page.locator('#cardLine')).toHaveText('පැවැත්ම සහ සිතීම')
  await expect(page.locator('#cardTxt')).toHaveText('Vangeesa Sumanasekara')
  await shot(page, 'csp-shelf')
})

test('four museum designs: chosen on the start card or with the Design button; each loads every exhibit; the props are solid', async ({ page }) => {
  test.setTimeout(600_000)
  await page.goto('/museum/classic.html?quality=simplified&design=ancient')
  await expect(page.getByRole('button', { name: 'Enter the museum' })).toBeEnabled({ timeout: 300_000 })
  const designs = page.getByRole('radiogroup', { name: 'Museum design' }).first()
  await expect(designs.getByRole('radio')).toHaveText(['Original', 'Ancient', 'Contemporary', 'Futuristic'])
  await expect(designs.getByRole('radio', { name: 'Ancient' })).toHaveAttribute('aria-checked', 'true')
  await page.waitForTimeout(5000) // the Blender export's door animation must not swing the doors open by themselves
  let r = await page.evaluate(() => { const M = (window as unknown as { __museum: M & { design: string; museum: { isWalkable: (x: number, z: number) => boolean } } }).__museum; const s = M.state(); return { design: M.design, portraits: s.portraits, cases: s.cases, ruin: M.museum.isWalkable(-26, 14), path: M.museum.isWalkable(0, 14), doorShut: Math.abs((M.museum as unknown as { group: { getObjectByName: (n: string) => { rotation: { y: number } } } }).group.getObjectByName('Door_L_Pivot').rotation.y) < 0.01 } })
  expect(r).toEqual({ design: 'ancient', portraits: 41, cases: 12, ruin: false, path: true, doorShut: true })
  await page.getByRole('button', { name: 'Enter the museum' }).click()
  await page.getByRole('button', { name: 'Design · Ancient' }).click()
  await page.getByRole('dialog', { name: 'Museum design' }).getByRole('radio', { name: 'Original' }).click()
  await expect(page).toHaveURL(/design=original/)
  await expect(page.getByRole('button', { name: 'Enter the museum' })).toBeEnabled({ timeout: 300_000 })
  r = await page.evaluate(() => { const M = (window as unknown as { __museum: M & { design: string; museum: { isWalkable: (x: number, z: number) => boolean } } }).__museum; const s = M.state(); return { design: M.design, portraits: s.portraits, cases: s.cases, ruin: M.museum.isWalkable(-26, 14), path: M.museum.isWalkable(0, 14), doorShut: Math.abs((M.museum as unknown as { group: { getObjectByName: (n: string) => { rotation: { y: number } } } }).group.getObjectByName('Door_L_Pivot').rotation.y) < 0.01 } })
  expect(r).toEqual({ design: 'original', portraits: 41, cases: 12, ruin: true, path: true, doorShut: true }) // no ruins in the Original
  await page.goto('/museum/classic.html?quality=simplified&design=contemporary')
  await expect(page.getByRole('button', { name: 'Enter the museum' })).toBeEnabled({ timeout: 300_000 })
  r = await page.evaluate(() => { const M = (window as unknown as { __museum: M & { design: string; museum: { isWalkable: (x: number, z: number) => boolean } } }).__museum; const s = M.state(); return { design: M.design, portraits: s.portraits, cases: s.cases, ruin: M.museum.isWalkable(-26, 14), path: M.museum.isWalkable(0, 14), doorShut: Math.abs((M.museum as unknown as { group: { getObjectByName: (n: string) => { rotation: { y: number } } } }).group.getObjectByName('Door_L_Pivot').rotation.y) < 0.01 } })
  expect(r).toEqual({ design: 'contemporary', portraits: 41, cases: 12, ruin: false, path: true, doorShut: true })
  // Futuristic: the same exhibits, plus the effects, with the owl hologram turning
  await page.goto('/museum/classic.html?quality=simplified&design=futuristic')
  await expect(page.getByRole('button', { name: 'Enter the museum' })).toBeEnabled({ timeout: 300_000 })
  r = await page.evaluate(() => { const M = (window as unknown as { __museum: M & { design: string; museum: { isWalkable: (x: number, z: number) => boolean } } }).__museum; const s = M.state(); return { design: M.design, portraits: s.portraits, cases: s.cases, ruin: M.museum.isWalkable(-26, 14), path: M.museum.isWalkable(0, 14), doorShut: Math.abs((M.museum as unknown as { group: { getObjectByName: (n: string) => { rotation: { y: number } } } }).group.getObjectByName('Door_L_Pivot').rotation.y) < 0.01 } })
  expect(r).toEqual({ design: 'futuristic', portraits: 41, cases: 12, ruin: false, path: true, doorShut: true })
  const owl = () => page.evaluate(() => (window as unknown as { __museum: { museum: { group: { getObjectByName: (n: string) => { quaternion: { y: number } } | undefined } } } }).__museum.museum.group.getObjectByName('Holo_CSP_Owl')!.quaternion.y)
  const y0 = await owl()
  await expect.poll(owl, { timeout: 60_000 }).not.toBeCloseTo(y0, 2)
})

test('quality: light under 760 px or with Lightweight mode; reduced motion opens the doors at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await enter(page)
  const q = await page.evaluate(() => (window as unknown as { __museum: M }).__museum.quality)
  expect(q).toBe((page.viewportSize()?.width ?? 1440) < 760 ? 'light' : 'full')
  await page.evaluate(() => (window as unknown as { __museum: M }).__museum.goto(0, -2))
  await expect.poll(async () => (await S(page)).doors, { timeout: 20_000 }).toBe(1)
})

async function tour(page: Page, query: string) {
  await page.goto(`/museum/classic.html${query}`)
  await expect(page.getByRole('button', { name: 'Take a guided tour' })).toBeEnabled({ timeout: 180_000 })
  await page.getByRole('button', { name: 'Take a guided tour' }).click()
  await expect(page.getByRole('region', { name: 'Guided tour' })).toBeVisible()
}

test('guided tour: the visitor climbs the steps, the doors open before they go in, then rotunda, library and Hall 1', async ({ page }) => {
  test.setTimeout(420_000)
  await tour(page, '?quality=simplified&speed=4')
  let s = await S(page)
  expect(s.mode).toBe('tour')
  expect(s.visitor).toBe(true) // the supplied rigged visitor (design/museum/assets/models/visitor.glb)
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
    if (s.stop >= 5 && s.phase === 'dwell') break // steps, rotunda, library, CSP shelf, Hall 1, Thales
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
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Next' }).click()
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
  // free walk shows the visitor by default; Eye view switches to first person and back
  await expect.poll(async () => (await S(page)).avatarVisible, { timeout: 20_000 }).toBe(true)
  await page.getByRole('button', { name: 'Eye view' }).click()
  await expect.poll(async () => (await S(page)).avatarVisible, { timeout: 20_000 }).toBe(false)
  await page.getByRole('button', { name: 'Visitor view' }).click()
  await expect.poll(async () => (await S(page)).avatarVisible, { timeout: 20_000 }).toBe(true)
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

test('other visitors: people looking at the walls and strolling the halls (fewer in the light tier); free walk does not pass through them', async ({ page }) => {
  await enter(page)
  const s = await S(page)
  const light = (page.viewportSize()?.width ?? 1440) < 760
  const looking = s.people.filter((k) => k === 'look').length
  expect(looking).toBeGreaterThanOrEqual(light ? 5 : 7)
  expect(looking).toBeLessThanOrEqual(light ? 7 : 14)
  expect(s.people.filter((k) => k === 'stroll').length).toBe(light ? 0 : 7)
  await page.evaluate(() => (window as unknown as { __museum: M }).__museum.goto(0, -58, 0, 0.05))
  await expect(page.locator('#hall')).toHaveText(/^Hall 1/, { timeout: 30_000 })
  await page.waitForTimeout(1500)
  await shot(page, 'visitors-hall-1')
})

test('time of day and monsoon rain: the Time control, ?time= and ?rain=1 (no falling rain in the light tier)', async ({ page }) => {
  await page.goto('/museum/classic.html?time=midday&rain=1')
  await expect(page.getByRole('button', { name: 'Enter the museum' })).toBeEnabled({ timeout: 180_000 })
  const s = await S(page)
  expect(s.time).toBe('midday')
  expect(s.rain).toBe(true)
  const light = (page.viewportSize()?.width ?? 1440) < 760
  expect(s.rainParticles).toBe(!light)
  await page.evaluate(() => { document.getElementById('start')!.hidden = true })
  if (!light) await expect.poll(async () => (await S(page)).rainDrops, { timeout: 30_000 }).toBe(true)
  await page.waitForTimeout(1500)
  await shot(page, 'midday-rain')
  await page.evaluate(() => { document.getElementById('start')!.hidden = false })
  await page.getByRole('button', { name: 'Enter the museum' }).click()
  await page.getByRole('button', { name: /^Time/ }).click()
  const pop = page.getByRole('dialog', { name: 'Time of day and weather' })
  await expect(pop).toBeVisible()
  await expect(pop.getByRole('radio', { name: /Now in Colombo/ })).toBeVisible()
  await pop.getByRole('radio', { name: 'Golden afternoon' }).click()
  await expect.poll(async () => (await S(page)).time, { timeout: 30_000 }).toBe('golden')
  await pop.getByRole('button', { name: 'Monsoon rain' }).click()
  await expect.poll(async () => (await S(page)).rain, { timeout: 30_000 }).toBe(false)
  await expect(page.getByRole('button', { name: /^Time/ })).toHaveText('Time · Golden afternoon', { timeout: 30_000 })
  await page.keyboard.press('Escape')
  await expect(pop).toBeHidden({ timeout: 30_000 })
})

test('sound stays off until the Sound button is used; the popover has a volume slider', async ({ page }) => {
  await enter(page)
  let s = await S(page)
  expect(s.sound).toBe(false)
  expect(s.audio).toBe('none') // no audio context is even created
  await page.getByRole('button', { name: 'Sound off' }).click()
  await expect(page.getByRole('dialog', { name: 'Sound' })).toBeVisible()
  await expect.poll(async () => (await S(page)).audio, { timeout: 10_000 }).toBe('running')
  await page.locator('#vol').fill('35')
  await page.getByRole('button', { name: 'Turn sound off' }).click()
  await expect(page.getByRole('dialog', { name: 'Sound' })).toBeHidden()
  s = await S(page)
  expect(s.sound).toBe(false)
})

test('the map shows where the visitor is; Back to entrance walks out and the doors close', async ({ page }) => {
  await enter(page, '?quality=simplified')
  const wide = (page.viewportSize()?.width ?? 1440) > 1000
  if (wide) {
    await page.getByRole('navigation', { name: 'Museum map' }).getByRole('button', { name: /Hall 2/ }).click()
    await expect(page.locator('#hall')).toHaveText(/^Hall 2/, { timeout: 30_000 })
    await expect(page.locator('#map [aria-current="location"]')).toHaveAttribute('aria-label', /Hall 2/)
  }
  await page.evaluate(() => (window as unknown as { __museum: M }).__museum.goto(0, -18, 0))
  await page.getByRole('button', { name: 'Back to entrance' }).click()
  await expect.poll(async () => (await S(page)).mode, { timeout: 180_000 }).toBe('hero')
  await expect(page.getByRole('button', { name: 'Take a guided tour' })).toBeVisible()
  await expect.poll(async () => (await S(page)).doors, { timeout: 60_000 }).toBeLessThan(0.05)
})

test('?debug=1 shows frame time and draw calls', async ({ page }) => {
  await enter(page, '?debug=1')
  await expect(page.locator('#dbg')).toContainText('ms/frame', { timeout: 30_000 })
  const perf = await page.evaluate(() => (window as unknown as { __perf: { frameMs: number; calls: number } }).__perf)
  console.log(`${test.info().project.name}: ${perf.frameMs.toFixed(0)} ms/frame, ${perf.calls} draw calls (software rendering)`)
  expect(perf.calls).toBeGreaterThan(0)
})
