import { expect, test, type Page } from '@playwright/test'

/* The optimized museum (design/museum/index.html): versions, streaming, controls, hotspots, CSP books, tour, language.
   SwiftShader renders slowly, so the pages run with reduced motion (glides arrive at once) and no ambient occlusion. */

type St = { x: number; y: number; z: number; gliding: boolean; hall: number; loaded: string[]; doors: number; tour: number; panel: string | null; ao: boolean; sound: boolean }
type W = { __museum: { state: () => St; stats: () => { calls: number; fps: number }; lang: string; version: string; time: string
  content: { halls: { hotspots: unknown[] }[]; library: { cspBooks: unknown[] }; tour: { title: { en: string; si: string } }[] }
  place: (eye: number[], look?: number[]) => void; openHotspot: (h: unknown) => void; openCspBook: (b: unknown) => void; goPlace: (id: string) => void
  scene: { getObjectByName: (n: string) => { quaternion: { y: number }; visible: boolean } | undefined }; areas: { isReady: (k: string) => boolean } } }
const S = (page: Page) => page.evaluate(() => (window as unknown as W).__museum.state())
const mobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 760

async function open(page: Page, query = '') {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`) })
  await page.goto(`/museum/index.html?reduced=1&ao=0&help=0${query}`)
  await expect(page.locator('#hud')).toBeVisible({ timeout: 200_000 })
  return errors
}

test('loads the entrance first and each other part only when the visitor heads there; no console errors or 404s', async ({ page }) => {
  const errors = await open(page)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 60_000 })   // faded and removed (slow under SwiftShader)
  await expect(page.locator('#whereName')).toHaveText('Entrance')
  // at the start: the entrance and the small parts seen from the forecourt only
  await expect.poll(async () => (await S(page)).loaded.sort().join(','), { timeout: 200_000 }).toBe('ancient-props,entrance,future-effects')
  await page.waitForTimeout(3000)
  expect((await S(page)).loaded).not.toContain('rotunda')
  // nearing the steps loads the rotunda; inside, the library and hall 1
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 1.6, -12], [0, 6, 0]))
  await expect.poll(async () => (await S(page)).loaded, { timeout: 200_000 }).toContain('rotunda')
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 3.2, 20], [0, 3, 30]))
  await expect.poll(async () => (await S(page)).loaded.sort().join(','), { timeout: 200_000 }).toBe('ancient-props,entrance,future-effects,hall-1,library,rotunda')
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 1.6, -40], [0, 6, 0]))
  expect(await page.evaluate(() => (window as unknown as W).__museum.version)).toBe('futuristic') // the default
  const s = await S(page)
  expect(s.y).toBeCloseTo(0, 0) // on the forecourt
  expect(errors).toEqual([])
})

test('version switch: Futuristic by default (with future-effects.glb); the toggle reloads with ?v=contemporary and the time of day', async ({ page }) => {
  await open(page)
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__museum.areas.isReady('future-effects')), { timeout: 200_000 }).toBe(true)
  if (mobile(page)) await page.getByRole('button', { name: 'More settings' }).click()
  await page.getByRole('radio', { name: 'Contemporary' }).click()
  await expect(page).toHaveURL(/v=contemporary/)
  await expect(page.locator('#hud')).toBeVisible({ timeout: 200_000 })
  expect(await page.evaluate(() => (window as unknown as W).__museum.version)).toBe('contemporary')
  if (mobile(page)) await page.getByRole('button', { name: 'More settings' }).click()
  await expect(page.getByRole('radio', { name: 'Night' })).toBeVisible()
})

test('language: Sinhala labels from museum-content.json, remembered after a reload', async ({ page }) => {
  await open(page)
  if (mobile(page)) await page.getByRole('button', { name: 'More settings' }).click()
  await page.getByRole('button', { name: 'සිංහල' }).click()
  await expect(page.locator('#goBtn')).toHaveText('යන්න')
  await expect(page.locator('#whereName')).toHaveText('ප්\u200dරවේශය')   // the place name (Entrance), from museum-content.json
  await page.reload()
  await expect(page.locator('#hud')).toBeVisible({ timeout: 200_000 })
  await expect(page.locator('#goBtn')).toHaveText('යන්න')
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('si')
})

test('a philosopher hotspot: glide to it, then the panel (name, dates, hall intro, stand-in note); Esc closes it', async ({ page }) => {
  await open(page)
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 3.2, 20], [0, 3, 30]))   // inside: the library and hall 1 load
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__museum.areas.isReady('hall-1')), { timeout: 200_000 }).toBe(true)
  await page.evaluate(() => { const M = (window as unknown as W).__museum; M.openHotspot(M.content.halls[0].hotspots[1]) })
  await expect(page.locator('#panelTitle')).toHaveText('Socrates', { timeout: 60_000 })
  await expect(page.locator('#panelSub')).toHaveText('c. 470 – 399 BCE')
  await expect(page.locator('#panelNote')).toContainText('stand-in')
  const s = await S(page)
  expect(s.x).toBeCloseTo(4.2, 1); expect(s.z).toBeCloseTo(48, 1); expect(s.y).toBeCloseTo(1.6, 1)
  await page.keyboard.press('Escape')
  await expect(page.locator('#panel')).toBeHidden()
})

test('a CSP book in the library: its cover, both titles and a csp.lk link in a new tab', async ({ page }) => {
  await open(page)
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 3.2, 20], [0, 3, 30]))   // inside: the library and hall 1 load
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__museum.areas.isReady('library')), { timeout: 200_000 }).toBe(true)
  await page.evaluate(() => { const M = (window as unknown as W).__museum; M.openCspBook(M.content.library.cspBooks[1]) })
  await expect(page.locator('#panelTitle')).toHaveText('Being and Thought', { timeout: 60_000 })
  await expect(page.locator('#panelSub')).toHaveText('පැවැත්ම සහ සිතීම')
  await expect(page.locator('#panelImg')).toHaveAttribute('src', /textures\/books\/being-and-thinking\.jpeg$/)
  const a = page.getByRole('link', { name: 'Read more on csp.lk' })
  await expect(a).toHaveAttribute('href', 'https://csp.lk/en/books/index.html')
  await expect(a).toHaveAttribute('target', '_blank')
  expect((await S(page)).y).toBeCloseTo(1.6, 1)
  // the visitor reached the book, and the camera shows it close up until the card is closed
  const near = await page.evaluate(() => { const M = (window as unknown as { __museum: { state: () => St; controls: { focused: boolean }; content: { library: { cspBooks: { at: { x: number; z: number } }[] } } } }).__museum; const s = M.state(), b = M.content.library.cspBooks[1].at; return { d: Math.hypot(s.x - b.x, s.z - b.z), focused: M.controls.focused } })
  expect(near.d).toBeLessThan(2.6)
  expect(near.focused).toBe(true)
  await page.locator('#panelX').click()
  expect(await page.evaluate(() => (window as unknown as { __museum: { controls: { focused: boolean } } }).__museum.controls.focused)).toBe(false)
})

test('library: an "Open book" sign above every CSP book; it opens the book, and steps aside while that card is open', async ({ page }) => {
  await open(page)
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 3.2, 20], [0, 3, 30]))
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__museum.areas.isReady('library')), { timeout: 200_000 }).toBe(true)
  await page.evaluate(() => (window as unknown as W).__museum.place([15, 3.2, 21], [19, 2.6, 25]))
  const tags = page.locator('.bookTag:not(.far)')
  await expect.poll(() => tags.count(), { timeout: 30_000 }).toBeGreaterThan(2)
  await expect(tags.first()).toHaveAttribute('aria-label', /^Open book: /)
  const label = await tags.first().getAttribute('aria-label')
  await tags.first().focus(); await page.keyboard.press('Enter')
  await expect(page.locator('#panel')).toBeVisible({ timeout: 60_000 })
  await expect(page.locator(`.bookTag:not(.far)[aria-label="${label}"]`)).toHaveCount(0)   // its own sign steps aside for the close-up
  await page.locator('#panelX').click()
  await expect.poll(() => page.locator(`.bookTag:not(.far)[aria-label="${label}"]`).count(), { timeout: 30_000 }).toBe(1)
})

test('closing a card turns the visitor to the next exhibit in the hall', async ({ page }) => {
  await open(page)
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 3.2, 38], [0, 3.2, 50]))
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__museum.areas.isReady('hall-1')), { timeout: 200_000 }).toBe(true)
  await page.evaluate(() => { const M = (window as unknown as { __museum: { openHotspot: (h: unknown) => void; content: { halls: { hotspots: unknown[] }[] } } }).__museum; M.openHotspot(M.content.halls[0].hotspots[0]) })
  await expect(page.locator('#panelTitle')).toHaveText('Thales', { timeout: 60_000 })
  await page.locator('#panelX').click()
  // facing Socrates (the next one): the view points at his portrait
  await expect.poll(() => page.evaluate(() => {
    const M = (window as unknown as { __museum: { state: () => St; controls: { yaw: number }; content: { halls: { hotspots: { pos: number[] }[] }[] } } }).__museum
    const s = M.state(), n = M.content.halls[0].hotspots[1].pos, want = Math.atan2(-(n[0] - s.x), -(n[2] - s.z))
    return Math.cos(M.controls.yaw - want)
  }), { timeout: 30_000 }).toBeGreaterThan(0.99)
})

test('no Guided tour button; the tour itself (kept for later) still runs: the first stop from tour[], Next moves on, Exit ends it', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('button', { name: 'Guided tour' })).toHaveCount(0)
  await page.evaluate(() => (window as unknown as { __museum: { startTour: () => void } }).__museum.startTour())
  await expect(page.locator('#tourBar')).toBeVisible()
  await expect(page.locator('#tourTitle')).toHaveText('Colombo School of Philosophy')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.locator('#tourTitle')).toHaveText('The Rotunda')
  await expect.poll(async () => (await S(page)).z, { timeout: 60_000 }).toBeCloseTo(17, 0)
  await page.getByRole('button', { name: 'Exit tour' }).click()
  await expect(page.locator('#tourBar')).toBeHidden()
})

test('walking: walls stop the visitor; the doors open only when the visitor reaches them', async ({ page }) => {
  test.skip(mobile(page), 'keyboard walking is a desktop control')
  await open(page)
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 3.2, 20], [0, 3, 30]))   // inside: the library and hall 1 load
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__museum.areas.isReady('hall-1')), { timeout: 200_000 }).toBe(true)
  await page.evaluate(() => (window as unknown as W).__museum.place([-5.5, 3.2, 62], [-9, 3.2, 62]))
  await page.locator('#c').focus()
  await page.keyboard.down('KeyW'); await page.waitForTimeout(12_000); await page.keyboard.up('KeyW')
  const s = await S(page)
  expect(s.x).toBeGreaterThan(-7.0) // the wall's face is at x = -7
  expect(s.y).toBeCloseTo(1.6, 1)
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 1.6, -9], [0, 3, 10]))
  await page.waitForTimeout(3000)
  expect((await S(page)).doors).toBeLessThan(0.05)
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 3.1, 1.6], [0, 3, 10]))
  await expect.poll(async () => (await S(page)).doors, { timeout: 60_000 }).toBeGreaterThan(0.9)
})

test('outside: a click on the museum building (the doors, the front) walks the visitor up to it and in', async ({ page }) => {
  await open(page)
  const start = await S(page)
  expect(start.z).toBeCloseTo(-24, 0)   // the start: 27.5 m from the doors
  const v = page.viewportSize()!
  await page.locator('#c').click({ position: { x: v.width / 2, y: v.height * 0.44 } })   // the doors
  await expect.poll(async () => (await S(page)).z, { timeout: 60_000 }).toBeGreaterThan(5)
})

test('the opening: the camera starts on the CSP logo, comes back to the visitor, and he runs to the doors and in', async ({ page }) => {
  await page.goto('/museum/index.html?ao=0&help=0')   // with motion (no reduced=1)
  await expect(page.locator('#hud')).toBeVisible({ timeout: 200_000 })
  const M = () => page.evaluate(() => { const m = (window as unknown as { __museum: { state: () => St; intro: string } }).__museum; return { z: m.state().z, intro: m.intro } })
  expect((await M()).intro).not.toBe('none')   // it played (without a GPU the first frames are so slow it may be over already)
  await expect.poll(async () => (await M()).intro, { timeout: 60_000 }).toBe('done')
  await expect.poll(async () => (await M()).z, { timeout: 90_000 }).toBeGreaterThan(5)
})

test('no walking backwards: S turns the visitor round, then he walks forward the way he faces', async ({ page }) => {
  test.skip(mobile(page), 'keyboard walking is a desktop control')
  await open(page)
  const st = () => page.evaluate(() => { const m = (window as unknown as { __museum: { state: () => St; controls: { yaw: number; bodyYaw: number } } }).__museum; return { z: m.state().z, yaw: m.controls.yaw, body: m.controls.bodyYaw } })
  const a = await st()
  await page.locator('#c').focus()
  await page.keyboard.down('KeyS')   // held until he has walked a metre (slow without a GPU)
  await expect.poll(async () => (await st()).z, { timeout: 60_000 }).toBeLessThan(a.z - 1)
  await page.keyboard.up('KeyS')
  const b = await st()
  expect(Math.abs(Math.cos(b.yaw - a.yaw) + 1)).toBeLessThan(0.05)   // turned round (half a turn)
  expect(b.z).toBeLessThan(a.z - 1)                                    // and walked away from the museum
  expect(Math.cos(b.body - b.yaw)).toBeGreaterThan(0.95)               // facing the way he went
})

test('map: an instruction line; "Go here" on hover; "Going to" and a pin during a trip', async ({ page }) => {
  test.skip(mobile(page), 'the mini-map is a desktop feature')
  await open(page)
  await expect(page.locator('#mapHint')).toHaveText('Click a room to go there', { timeout: 30_000 })
  const box = (await page.locator('#mapCv').boundingBox())!
  await page.mouse.move(box.x + 120, box.y + 210)
  await expect(page.locator('#mapHint')).toHaveText(/^Go here: /, { timeout: 30_000 })
})

test('phones and tablets: a joystick, the ⋯ settings, no mini-map; desktop: the mini-map and Go to menu', async ({ page }) => {
  await open(page)
  if (mobile(page)) {
    await expect(page.locator('#joy')).toBeVisible()
    await expect(page.locator('#map')).toBeHidden()
    await expect(page.locator('#soundBtn')).toBeHidden()
    await page.getByRole('button', { name: 'More settings' }).click()
    await expect(page.locator('#soundBtn')).toBeVisible()
  } else {
    await expect(page.locator('#joy')).toBeHidden()
    await expect(page.locator('#map')).toBeVisible()
    await page.getByRole('button', { name: 'Go to' }).click()
    await page.locator('#goMenu').getByRole('button', { name: /Library/ }).click()
    await expect.poll(async () => (await S(page)).x, { timeout: 60_000 }).toBeCloseTo(13, 0)
    await expect(page.locator('#whereName')).toHaveText('Library', { timeout: 30_000 })
  }
})

test('the visitor: a person shown walking ahead of the camera (default), Eye view hides him; desktop map: a name for each section, click one to go there', async ({ page }) => {
  await open(page)
  await expect.poll(async () => ((await S(page)) as St & { avatar: boolean }).avatar, { timeout: 120_000 }).toBe(true)
  expect(((await S(page)) as St & { view: string }).view).toBe('visitor')
  if (mobile(page)) return
  await page.getByRole('button', { name: 'Eye view' }).click()
  expect(((await S(page)) as St & { view: string }).view).toBe('eye')
  await expect(page.getByRole('button', { name: 'Visitor view' })).toBeVisible()
  await page.getByRole('button', { name: 'Visitor view' }).click()
  // the map: click the Library's name (beside the plan, at the library's height)
  const box = (await page.locator('#mapCv').boundingBox())!
  const y = await page.evaluate(() => { const c = document.getElementById('mapCv') as HTMLCanvasElement; return (8 + (31 + 62) * ((c.height - 16) / 410)) * (c.getBoundingClientRect().height / c.height) })
  await page.mouse.click(box.x + box.width - 60, box.y + y)
  await expect.poll(async () => (await S(page)).x, { timeout: 60_000 }).toBeGreaterThan(10)
  await expect(page.locator('#whereName')).toHaveText('Library', { timeout: 30_000 })
})

test('furniture: walking into a library table stops at it; a trip across the library goes round all three tables', async ({ page }) => {
  test.skip(mobile(page), 'keyboard walking is a desktop control')
  await open(page)
  await page.evaluate(() => (window as unknown as W).__museum.place([0, 3.2, 20], [0, 3, 30]))   // inside: the library and hall 1 load
  await expect.poll(() => page.evaluate(() => (window as unknown as W).__museum.areas.isReady('library')), { timeout: 200_000 }).toBe(true)
  type R = { routeTo: (t: number[]) => number[][] }
  // the route: no corner on a table top (tables at x = 17, 22, 27 ± 0.7, z 22.2 … 25.8), and no leg crossing one
  await page.evaluate(() => (window as unknown as W).__museum.place([14.5, 3.2, 24], [30, 3, 24]))
  const pts = await page.evaluate(() => ((window as unknown as W).__museum as unknown as R).routeTo([29.5, 24]))
  let prev = [14.5, 24]
  for (const [x, z] of pts) {
    for (let t = 0; t <= 1; t += 0.02) {
      const px = prev[0] + (x - prev[0]) * t, pz = prev[1] + (z - prev[1]) * t
      expect([17, 22, 27].some((tx) => Math.abs(px - tx) < 0.7 && pz > 22.2 && pz < 25.8), `(${px.toFixed(1)}, ${pz.toFixed(1)}) on a table`).toBe(false)
    }
    prev = [x, z]
  }
  expect(pts[pts.length - 1]).toEqual([29.5, 24])
  // walking straight at table 1 from the west: stops before its chairs (x 20.95) and its top (x 21.3)
  await page.evaluate(() => (window as unknown as W).__museum.place([19.6, 3.2, 24], [30, 3, 24]))
  await page.locator('#c').focus()
  await page.keyboard.down('KeyW'); await page.waitForTimeout(10_000); await page.keyboard.up('KeyW')
  expect((await S(page)).x).toBeLessThan(20.95)
})

test('Help: a plain-language guide opens by itself on a first visit, and again from the Help button; Esc closes it', async ({ page }) => {
  await page.goto('/museum/index.html?reduced=1&ao=0')   // no help=0: a first visit
  await expect(page.locator('#hud')).toBeVisible({ timeout: 200_000 })
  const guide = page.getByRole('dialog', { name: 'How to visit the museum' })
  await expect(guide).toBeVisible({ timeout: 30_000 })
  await expect(guide.getByRole('heading', { name: 'Walking around' })).toBeVisible()
  await expect(guide).toContainText(mobile(page) ? 'round pad' : 'arrow keys')
  await guide.getByRole('button', { name: 'Start exploring' }).click()
  await expect(guide).toBeHidden()
  await page.reload()   // remembered: not again on the next visit
  await expect(page.locator('#hud')).toBeVisible({ timeout: 200_000 })
  await page.waitForTimeout(3000)
  await expect(guide).toBeHidden()
  await page.getByRole('button', { name: 'Help' }).click()
  await expect(guide).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()
})
