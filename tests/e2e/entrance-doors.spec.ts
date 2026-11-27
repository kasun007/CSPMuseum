import { expect, test, type Page } from '@playwright/test'

/* The home page's Take a guided tour / Enter the museum hand over to the museum walkthrough
   (design/walkthrough, served at /walkthrough/index.html). Its own suite (pnpm test:walkthrough)
   covers the doors, the rotunda and the seven halls. */
type W = { where: string; phase: string | null; auto: boolean; reduced: boolean; light: boolean }
const walk = (page: Page) => page.evaluate(() => (window as unknown as { __walk: { state: () => W } }).__walk.state())
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __walk?: unknown }).__walk, null, { timeout: 120_000 })

test.describe('home page hands over to the museum walkthrough', () => {
  test.describe.configure({ mode: 'serial' })
  test.setTimeout(240_000)

  test('Take a guided tour starts the walkthrough tour outside the doors', async ({ page }) => {
    await page.goto('/en')
    await page.getByRole('button', { name: 'Take a guided tour' }).click()
    await expect(page).toHaveURL(/\/walkthrough\/index\.html\?auto=1$/, { timeout: 60_000 })
    await ready(page)
    await expect.poll(async () => (await walk(page)).where, { timeout: 120_000 }).toBe('intro')
    await expect(page.locator('#narr')).toBeVisible()
  })

  test('Enter the museum starts the same walk without narration', async ({ page }) => {
    await page.goto('/en')
    await page.getByRole('button', { name: /Enter the museum/ }).click()
    await expect(page).toHaveURL(/\/walkthrough\/index\.html\?enter=1$/, { timeout: 60_000 })
    await ready(page)
    await expect.poll(async () => (await walk(page)).where, { timeout: 120_000 }).not.toBe('entrance')
    await expect(page.locator('#narr')).toBeHidden()
  })

  test("the site's reduced-motion and Lightweight settings carry over", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('csp:reduced-motion', 'on')
      localStorage.setItem('csp:lightweight', 'on')
    })
    await page.goto('/walkthrough/index.html')
    await ready(page)
    const s = await walk(page)
    expect(s.reduced).toBe(true)
    expect(s.light).toBe(true)
  })

  test('the walkthrough logo leads back to the site', async ({ page }) => {
    await page.goto('/walkthrough/index.html')
    await ready(page)
    await expect(page.getByRole('link', { name: 'Colombo School of Philosophy, home' })).toHaveAttribute('href', '/')
  })
})
