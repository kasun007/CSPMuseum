import { expect, test } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

test.describe('Video Theatre', () => {
  test('3D theatre: the visitor walks to a seat, sits, and the video plays over the screen', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/en/museum/theatre?quality=simplified')
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText('15 videos from the Eidos channel')).toBeVisible()
    // no player while standing
    const frame = page.locator('iframe[title^="YouTube video player"]')
    await expect(frame).toHaveCount(0)
    // Play walks to a seat first; the film starts once seated
    await page.getByRole('button', { name: 'Play', exact: true }).first().click()
    await expect(page.getByText(/You are sitting in row \d+, seat \d+/)).toBeVisible({ timeout: 60_000 })
    await expect(frame).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}\?autoplay=1/, { timeout: 20_000 })
    // roughly 16:9 (seen from a seat slightly off-centre, so not exactly)
    const box = (await frame.boundingBox())!
    expect(box.width / box.height).toBeGreaterThan(1.6)
    expect(box.width / box.height).toBeLessThan(1.95)
    await expect(page).toHaveURL(/[?&]v=[A-Za-z0-9_-]{11}/)
    // standing up stops the film
    await page.getByRole('button', { name: 'Stand up' }).click()
    await expect(frame).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Take a seat' })).toBeVisible({ timeout: 10_000 })
    expect(errors).toEqual([])
  })

  test('3D theatre: E beside a seat sits down, E again stands up', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/en/museum/theatre?quality=simplified')
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 30_000 })
    await page.getByRole('button', { name: 'Take a seat' }).click()
    await expect(page.getByText('You are sitting in row 4, seat 1')).toBeVisible({ timeout: 20_000 })
    await page.locator('canvas').focus()
    await page.keyboard.press('e')
    await expect(page.getByRole('button', { name: 'Take a seat' })).toBeVisible({ timeout: 10_000 })
    await page.keyboard.press('e')
    await expect(page.getByText('You are sitting in row 4, seat 1')).toBeVisible({ timeout: 20_000 })
  })

  test('2D programme: every video links to its real YouTube page, Sinhala titles are marked, axe passes', async ({ page }) => {
    await page.goto('/en/museum/theatre?view=2d')
    const list = page.getByRole('region', { name: 'Programme' })
    await expect(list.getByRole('heading', { level: 3 })).toHaveCount(15)
    const links = list.getByRole('link', { name: 'Watch on YouTube' })
    await expect(links).toHaveCount(15)
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute('href'))))
      expect(href).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/)
    await expect(list.locator('h3[lang="si"]').first()).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test('?v= opens a specific video, and the theatre is reachable from the museum', async ({ page }) => {
    await page.goto('/en/museum/theatre?view=2d&v=Ilos4kKYMi4')
    await expect(page.getByRole('heading', { level: 2, name: /How to define art\?/ })).toBeVisible()
    await page.goto('/en/museum')
    await page.getByRole('link', { name: 'Video Theatre' }).click()
    await expect(page).toHaveURL(/\/en\/museum\/theatre/)
  })
})
