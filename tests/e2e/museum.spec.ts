import { expect, test, type Page } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

const ready = (page: Page) => expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 30000 })
const posZ = (page: Page) => Number(new URL(page.url()).searchParams.get('pos')?.split(',')[1] ?? 0)

test.describe('entrance', () => {
  test('shows the title, tagline and the three pills', async ({ page }) => {
    await page.goto('/en?quality=light')
    await expect(page.getByRole('heading', { level: 1, name: 'The virtual museum of philosophy' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Enter the museum/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Take a guided tour' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Lightweight mode' })).toBeVisible()
    await expectNoAxeViolations(page, ['canvas'])
  })

  test('Enter goes to Hall 1 (cut with reduced motion)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/en?quality=simplified')
    await page.getByRole('button', { name: /Enter the museum/ }).click()
    // the doors show open for 1 s, then a cut (plus page load)
    await expect(page).toHaveURL(/\/en\/museum\/hall-1/, { timeout: 30_000 })
    await expect(page.getByRole('heading', { level: 1, name: 'Ancient philosophy' })).toBeVisible()
  })
})

test.describe('museum walk', () => {
  test('the guided walk stops at Thales with a "Now viewing" card', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=simplified&view=3d')
    await ready(page)
    await expect(page.getByText('Hall 1 of 7')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Pause walk' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Thales' })).toBeVisible({ timeout: 60000 })
    await expect(page.getByText(/^Thales left no writings/)).toBeVisible()
    await expect(page.getByText('Stand-in portrait — licensed image to come')).toBeVisible()
    await page.getByRole('button', { name: 'Pause walk' }).click()
    await expect(page.getByRole('button', { name: 'Resume walk' })).toBeVisible()
  })

  test('map and keyboard portrait list', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=simplified&view=3d')
    await ready(page)
    const map = page.getByRole('navigation', { name: 'Museum map' })
    await expect(map.getByRole('link', { name: 'Ancient philosophy' })).toHaveAttribute('aria-current', 'page')
    await page.locator('body').press('m')
    await expect(map).toBeHidden()
    const list = page.getByRole('region', { name: 'Portraits in this hall' })
    await expect(list.getByText('Socrates', { exact: true })).toBeVisible()
    await expect(list.getByRole('link', { name: 'Explore this philosopher' }).first()).toHaveAttribute('href', /\/en\/philosophers\/thales\?from=hall-1&pos=/)
    await expect(list.getByText('Display cases in this hall')).toBeVisible()
    await expect(list.getByText('Republic', { exact: true })).toBeVisible()
  })

  test('walking myself updates ?pos= and reloading restores it', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=light&view=3d')
    await ready(page)
    await page.getByRole('button', { name: 'Walk myself' }).click()
    await page.locator('canvas').focus()
    await page.keyboard.down('w')
    await page.waitForTimeout(1500)
    await page.keyboard.up('w')
    await expect.poll(() => posZ(page), { timeout: 8000 }).toBeLessThan(-4)
    let pos = ''
    await expect
      .poll(
        async () => {
          const before = new URL(page.url()).searchParams.get('pos')
          await page.waitForTimeout(700)
          pos = new URL(page.url()).searchParams.get('pos') ?? ''
          return before === pos
        },
        { timeout: 15000 },
      )
      .toBe(true)
    await page.reload()
    await ready(page)
    // a saved position starts in "Walk myself" mode at that spot
    await expect(page.getByRole('button', { name: 'Auto walk' })).toBeVisible()
    await page.waitForTimeout(1500)
    expect(new URL(page.url()).searchParams.get('pos')).toBe(pos)
  })

  test('walking through a doorway moves the URL to the next hall', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=light&view=3d&pos=0.00,-42.00,0.00')
    await ready(page)
    await page.locator('canvas').focus()
    await page.keyboard.down('w')
    await expect(page).toHaveURL(/\/en\/museum\/hall-2\?/, { timeout: 15000 })
    await page.keyboard.up('w')
    await expect(page.getByRole('heading', { level: 1, name: 'Medieval philosophy' })).toBeVisible()
  })

  test('Walk here goes to a portrait, and E opens its study page', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=simplified&view=3d')
    await ready(page)
    await page.getByRole('listitem').filter({ hasText: 'Socrates' }).getByRole('button', { name: 'Walk here' }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'Socrates' })).toBeVisible({ timeout: 60000 })
    await page.locator('canvas').focus()
    await page.keyboard.press('e')
    await expect(page).toHaveURL(/\/en\/philosophers\/socrates\?from=hall-1&pos=/)
  })

  test('2D gallery is the default in the light tier and passes axe', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=light')
    await expect(page.getByRole('heading', { name: 'Gallery view' })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.getByText('Stand-in — licensed portrait to come').first()).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test('world-wing hall says it is being curated', async ({ page }) => {
    await page.goto('/en/museum/hall-8')
    await expect(page.getByRole('heading', { level: 1, name: 'Indian philosophy' })).toBeVisible()
    await expect(page.getByText('This hall is still being curated.', { exact: false })).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test('museum index lists all eleven halls', async ({ page }) => {
    await page.goto('/en/museum')
    await expect(page.getByRole('link', { name: 'Enter hall' })).toHaveCount(11)
    await expectNoAxeViolations(page)
  })
})
