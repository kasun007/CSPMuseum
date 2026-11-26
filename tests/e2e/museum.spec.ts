import { expect, test } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

test.describe('entrance', () => {
  test('shows the title, tagline and the three pills', async ({ page }) => {
    await page.goto('/en?quality=light')
    await expect(page.getByRole('heading', { level: 1, name: 'The virtual museum of philosophy' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Enter the museum/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Take a guided tour' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Lightweight mode' })).toBeVisible()
    await expectNoAxeViolations(page, ['canvas'])
  })

  test('Enter goes to Hall 1 (cut with reduced motion)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/en?quality=simplified')
    await page.getByRole('button', { name: /Enter the museum/ }).click()
    await expect(page).toHaveURL(/\/en\/museum\/hall-1/)
    await expect(page.getByRole('heading', { level: 1, name: 'Ancient philosophy' })).toBeVisible()
  })
})

test.describe('museum hall', () => {
  test('3D hall: HUD, map and keyboard portrait list', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=simplified&view=3d')
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 20000 })
    await expect(page.getByText('Hall 1 of 7')).toBeVisible()
    const map = page.getByRole('navigation', { name: 'Museum map' })
    await expect(map).toBeVisible()
    await expect(map.getByRole('link', { name: 'Ancient philosophy' })).toHaveAttribute('aria-current', 'page')
    await page.locator('body').press('m')
    await expect(map).toBeHidden()
    // keyboard route: every portrait has an Explore link
    const list = page.getByRole('region', { name: 'Portraits in this hall' })
    await expect(list.getByText('Socrates', { exact: true })).toBeVisible()
    await expect(list.getByRole('link', { name: 'Explore this philosopher' }).first()).toHaveAttribute('href', /\/en\/philosophers\/.+\?from=hall-1&pos=/)
  })

  test('walking updates ?pos= and reloading restores it', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=light&view=3d')
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 20000 })
    await page.locator('canvas').focus()
    await page.keyboard.down('w')
    await page.waitForTimeout(1500)
    await page.keyboard.up('w')
    const posZ = () => Number(new URL(page.url()).searchParams.get('pos')?.split(',')[1] ?? 0)
    await expect.poll(posZ, { timeout: 5000 }).toBeLessThan(-2)
    // wait until the visitor has stopped (eased deceleration) and the debounced URL update has landed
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
    expect(pos).toMatch(/^-?[\d.]+,-[\d.]+,-?[\d.]+$/)
    // reloading the same URL starts at the saved position
    await page.reload()
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 20000 })
    await page.waitForTimeout(1500)
    expect(new URL(page.url()).searchParams.get('pos')).toBe(pos)
  })

  test('Walk here glides to a portrait and E opens it', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=simplified&view=3d')
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 20000 })
    await page.getByRole('listitem').filter({ hasText: 'Socrates' }).getByRole('button', { name: 'Walk here' }).click()
    await expect(page.getByRole('status').getByText('Socrates')).toBeVisible({ timeout: 20000 })
    await page.locator('canvas').focus()
    await page.keyboard.press('e')
    const card = page.getByRole('dialog')
    await expect(card.getByText('Socrates', { exact: true })).toBeVisible()
    await expect(card.getByRole('link', { name: /Explore this philosopher/ })).toHaveAttribute('href', /\/philosophers\/socrates\?from=hall-1&pos=/)
    await page.keyboard.press('Escape')
    await expect(card).toBeHidden()
  })

  test('2D gallery is the default in the light tier and passes axe', async ({ page }) => {
    await page.goto('/en/museum/hall-1?quality=light')
    await expect(page.getByRole('heading', { name: 'Gallery view' })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.getByText('Stand-in — licensed portrait to come').first()).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test('empty world-wing hall says it is being curated', async ({ page }) => {
    await page.goto('/en/museum/hall-8?quality=light')
    await expect(page.getByRole('heading', { level: 1, name: 'Indian philosophy' })).toBeVisible()
    await expect(page.getByText('This hall is still being curated.', { exact: false })).toBeVisible()
  })

  test('museum index lists all eleven halls', async ({ page }) => {
    await page.goto('/en/museum')
    await expect(page.getByRole('link', { name: 'Enter hall' })).toHaveCount(11)
    await expectNoAxeViolations(page)
  })
})
