import { expect, test } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

/* The site is the museum: every locale's home opens it; other pages are gone (404). */
test('the home page opens the museum, which links to the guided walkthrough', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/museum\/index\.html$/)
  await expect(page.getByRole('button', { name: 'Enter the museum' })).toBeEnabled({ timeout: 120_000 })
  await page.getByRole('button', { name: 'Enter the museum' }).click()
  await expect(page.getByRole('link', { name: 'Guided walkthrough' })).toHaveAttribute('href', '/walkthrough/index.html')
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
