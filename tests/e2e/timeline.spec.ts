import { expect, test } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

test.describe('timeline', () => {
  test('2D lifespan chart lists every dated philosopher', async ({ page }) => {
    await page.goto('/en/timeline?quality=light')
    const bars = page.locator('svg[aria-label^="Lifespan chart"] a')
    await expect(bars.first()).toBeVisible()
    expect(await bars.count()).toBeGreaterThanOrEqual(46)
    await expect(page.getByRole('link', { name: /^Immanuel Kant, 1724 – 1804/ })).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test('3D view loads and a thinker can be selected from the keyboard list', async ({ page }) => {
    await page.goto('/en/timeline?quality=simplified')
    await page.getByRole('button', { name: '3D view' }).click()
    await expect(page.locator('canvas')).toBeVisible()
    await page.getByRole('button', { name: '4', exact: true }).click()
    const kant = page.getByRole('button', { name: /^Immanuel Kant/ })
    await kant.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: 'Immanuel Kant', exact: true })).toBeVisible()
    await expect(page.getByText(/Hume/).first()).toBeVisible()
  })
})

test.describe('knowledge network', () => {
  test('2D diagram: select a node by keyboard and see its evidence', async ({ page }) => {
    await page.goto('/en/network?quality=light')
    await page.getByRole('button', { name: '2D view' }).click()
    const node = page.getByRole('button', { name: /^Immanuel Kant, / })
    await node.focus()
    await page.keyboard.press('Enter')
    await expect(node).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Links for Immanuel Kant')).toBeVisible()
    await expectNoAxeViolations(page, ['svg'])
  })

  test('3D view loads', async ({ page }) => {
    await page.goto('/en/network?quality=simplified')
    await page.getByRole('button', { name: '3D view' }).click()
    await expect(page.locator('canvas')).toBeVisible()
  })

  test('link kinds can be filtered', async ({ page }) => {
    await page.goto('/en/network?quality=light&focus=kant')
    await page.getByRole('button', { name: '2D view' }).click()
    const critique = page.getByRole('button', { name: /Critique or response/ })
    await critique.click()
    await expect(critique).toHaveAttribute('aria-pressed', 'false')
  })
})
