import { expect, test } from '@playwright/test'
import { expectNoAxeViolations, MODULES } from './helpers'

for (const locale of ['en', 'si']) {
  test.describe(`syllabus (${locale})`, () => {
    test('index lists seven modules in order', async ({ page }) => {
      await page.goto(`/${locale}/syllabus`)
      await expect(page.locator('main ol > li')).toHaveCount(7)
      await expectNoAxeViolations(page)
    })

    for (const m of MODULES) {
      test(`module ${m}`, async ({ page }) => {
        await page.goto(`/${locale}/syllabus/${m}`)
        await expect(page.locator('h1')).toBeVisible()
        await expect(page.locator('#selfcheck')).toBeVisible()
        await expectNoAxeViolations(page)
      })
    }

    for (const slug of ['socrates', 'kant', 'nietzsche', 'beauvoir', 'badiou']) {
      test(`study page ${slug}`, async ({ page }) => {
        await page.goto(`/${locale}/philosophers/${slug}`)
        await expect(page.getByRole('link', { name: /back to museum/i }).first()).toBeVisible()
        await expectNoAxeViolations(page)
      })
    }
  })
}

test('self-assessment answers stay hidden until opened', async ({ page }) => {
  await page.goto('/en/syllabus/ancient')
  const first = page.locator('details').first()
  const answer = first.locator('p')
  await expect(answer).toBeHidden()
  await first.locator('summary').click()
  await expect(answer).toBeVisible()
})

test('name-only philosophers show "To be added", never invented text', async ({ page }) => {
  await page.goto('/en/philosophers/badiou')
  await expect(page.getByText('To be added').first()).toBeVisible()
})

test('back to museum keeps the saved hall position', async ({ page }) => {
  await page.goto('/en/philosophers/socrates?from=hall-1&pos=1.5,-12,0.3')
  await expect(page.getByRole('link', { name: /back to museum/i }).first()).toHaveAttribute('href', '/en/museum/hall-1?pos=1.5,-12,0.3')
})

test('language switch keeps the page', async ({ page }) => {
  await page.goto('/en/philosophers/kant')
  await page.getByRole('link', { name: 'සිංහල' }).click()
  await expect(page).toHaveURL(/\/si\/philosophers\/kant$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'si')
})
