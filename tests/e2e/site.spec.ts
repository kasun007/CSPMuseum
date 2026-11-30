import { expect, test } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

/* The site is the museum walkthrough: every locale's home opens it; other pages are gone (404). */
test('the home page opens the walkthrough', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/walkthrough\/index\.html$/)
  await expect(page.getByRole('button', { name: /Enter the museum/ })).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('button', { name: 'Take a guided tour' })).toBeVisible()
})

test('the Sinhala home opens the walkthrough too', async ({ page }) => {
  await page.goto('/si')
  await expect(page).toHaveURL(/\/walkthrough\/index\.html$/)
})

test('removed pages are not found, and the 404 page leads back to the museum', async ({ page }) => {
  const r = await page.goto('/en/timeline')
  expect(r?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expectNoAxeViolations(page)
  await page.getByRole('link').last().click()
  await expect(page).toHaveURL(/\/walkthrough\/index\.html$/)
})
