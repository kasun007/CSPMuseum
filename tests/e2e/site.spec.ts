import { expect, test } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

/* The site is the museum: every locale's home opens it; other pages are gone (404). */
test('the home page opens the museum: the loading screen, then the entrance with Go to (no Guided tour button)', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/museum\/index\.html$/)
  await expect(page.getByRole('button', { name: 'Go to' })).toBeVisible({ timeout: 120_000 })
  await expect(page.getByRole('button', { name: 'Guided tour' })).toHaveCount(0)
  await expect(page.locator('#whereName')).toHaveText('Entrance')
})

test('the earlier walkthrough is gone', async ({ page }) => {
  const r = await page.goto('/walkthrough/index.html')
  expect(r?.status()).toBe(404)
})

test('the Sinhala home opens the museum too', async ({ page }) => {
  await page.goto('/si')
  await expect(page).toHaveURL(/\/museum\/index\.html$/)
})

test('removed pages are not found, and the 404 page leads back to the museum', async ({ page }) => {
  const r = await page.goto('/en/timeline')
  expect(r?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expectNoAxeViolations(page)
  await page.getByRole('link').last().click()
  await expect(page).toHaveURL(/\/museum\/index\.html$/)
})
