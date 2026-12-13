// Wave 1 "done when": the AR/EN switch keeps the page. On several routes switch AR → EN → AR (and EN → AR → EN):
// same path under the other locale, <html lang dir> flip, the page shows the same module in the new language.
import { test, expect } from '@playwright/test'
import { DIR, NAV_ITEMS, SWITCH_TO, expectModulePage, itemName, mainNav, pathRe, trackErrors } from './helpers.mjs'

const byModule = (m) => NAV_ITEMS.find((i) => i.module === m)
const PAGES = [
  { path: '/dashboard', item: byModule('dashboard') },
  { path: '/stock', item: byModule('stock') },
  { path: '/settings/users', item: byModule('settings') },
]
const OTHER = { ar: 'en', en: 'ar' }

async function expectLocale(page, locale, { path, item }) {
  await expect(page).toHaveURL(pathRe(locale, path))
  await expect(page.locator('html')).toHaveAttribute('lang', locale)
  await expect(page.locator('html')).toHaveAttribute('dir', DIR[locale])
  await expectModulePage(page, item, locale)
  await expect(mainNav(page, locale).getByRole('link', { name: itemName(item, locale) })).toHaveAttribute('aria-current', 'page')
  // The switch now offers the other language.
  await expect(page.getByRole('button', { name: SWITCH_TO[locale] })).toBeVisible()
}

for (const start of ['ar', 'en']) {
  for (const p of PAGES) {
    test(`${start} → ${OTHER[start]} → ${start} keeps ${p.path}`, async ({ page }) => {
      const errors = trackErrors(page)
      await page.goto(`/${start}${p.path}`)
      await expectLocale(page, start, p)

      await page.getByRole('button', { name: SWITCH_TO[start] }).click()
      await expectLocale(page, OTHER[start], p)

      await page.getByRole('button', { name: SWITCH_TO[OTHER[start]] }).click()
      await expectLocale(page, start, p)
      expect(errors).toEqual([])
    })
  }
}

test('the switch keeps the query string', async ({ page }) => {
  await page.goto('/ar/stock?tab=batches&q=amox')
  await page.getByRole('button', { name: SWITCH_TO.ar }).click()
  await expect(page).toHaveURL(/\/en\/stock\?(?=.*tab=batches)(?=.*q=amox)/)
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
})
