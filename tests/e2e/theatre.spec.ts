import { expect, test } from '@playwright/test'
import { expectNoAxeViolations } from './helpers'

test.describe('Video Theatre', () => {
  test('3D theatre: Play lays the YouTube player over the screen; Stop removes it', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/en/museum/theatre?quality=simplified')
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText('15 videos from the Eidos channel')).toBeVisible()
    await page.getByRole('button', { name: 'Play', exact: true }).first().click()
    const frame = page.locator('iframe[title^="YouTube video player"]')
    await expect(frame).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}\?autoplay=1/)
    const box = (await frame.boundingBox())!
    expect(box.width / box.height).toBeCloseTo(16 / 9, 1)
    await expect(page).toHaveURL(/[?&]v=[A-Za-z0-9_-]{11}/)
    await page.getByRole('button', { name: 'Stop' }).click()
    await expect(frame).toHaveCount(0)
    expect(errors).toEqual([])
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
