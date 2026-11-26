import { expect, test } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

test.describe('CSP Library', () => {
  test('3D reading room: walk to a book and see its card', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/en/museum/library?quality=simplified')
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 30_000 })
    await page.getByRole('listitem').filter({ hasText: 'Being and Thought' }).getByRole('button', { name: 'Walk here' }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'Being and Thought' })).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('Price: Rs. 950').first()).toBeVisible()
    expect(errors).toEqual([])
  })

  test('2D shelf lists every CSP publication with cover credit, "To be added" gaps and passes axe', async ({ page }) => {
    await page.goto('/en/museum/library?view=2d')
    const shelf = page.getByRole('region', { name: 'On the shelves' })
    await expect(shelf.getByRole('heading', { level: 3 })).toHaveCount(6)
    await expect(shelf.getByText('After Finitude (Sinhala)')).toBeVisible()
    await expect(shelf.getByText('To be added').first()).toBeVisible()
    await expect(shelf.getByRole('link', { name: 'View on csp.lk' }).first()).toHaveAttribute('href', 'https://csp.lk/en/books/index.html')
    await expectNoAxeViolations(page)
  })

  test('reachable from the museum', async ({ page }) => {
    await page.goto('/en/museum')
    await page.getByRole('link', { name: 'CSP Library' }).click()
    await expect(page).toHaveURL(/\/en\/museum\/library/)
  })
})
