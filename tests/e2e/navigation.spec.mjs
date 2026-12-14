// Wave 1 "done when": every sidebar item routes (sidebar ≥1024, rail + slide-out sheet below), the current item is
// marked, the page shows the module, no console errors. Settings → /settings/company, every section URL answers 200.
// The rendered item set depends on the seeded branch/role (hidden modules); we assert structure, not data.
import { test, expect } from '@playwright/test'
import {
  COLLAPSE, EXPAND, LOCALES, MAIN_NAV, NAV_ITEMS, SETTINGS_SECTIONS,
  expectModulePage, isDesktop, itemName, mainNav, pathRe, renderedHrefs, trackErrors,
} from './helpers.mjs'

const ALWAYS_ON = ['/dashboard', '/notifications', '/help']
const targetHref = (item) => (item.href === '/settings' ? '/settings/company' : item.href)

for (const locale of LOCALES) {
  test.describe(`navigation · ${locale}`, () => {
    test('nav renders known modules only, in config order, with the always-on ones', async ({ page }) => {
      await page.goto(`/${locale}/dashboard`)
      const hrefs = await renderedHrefs(mainNav(page, locale), locale)
      const known = NAV_ITEMS.map((i) => i.href)
      for (const h of hrefs) expect(known, `unknown nav href ${h}`).toContain(h)
      expect(hrefs).toEqual(known.filter((h) => hrefs.includes(h)))
      for (const h of ALWAYS_ON) expect(hrefs).toContain(h)
    })

    test('every nav item routes and is marked current', async ({ page }) => {
      test.setTimeout(180_000)
      const errors = trackErrors(page)
      await page.goto(`/${locale}/dashboard`)
      const nav = mainNav(page, locale)
      // Dashboard starts current.
      await expect(nav.getByRole('link', { name: itemName(NAV_ITEMS[0], locale) })).toHaveAttribute('aria-current', 'page')

      const rendered = new Set(await renderedHrefs(nav, locale))
      const items = NAV_ITEMS.filter((i) => rendered.has(i.href))
      // Start from the second item so the first click is a real navigation, then come back to the dashboard.
      for (const item of [...items.slice(1), items[0]]) {
        await test.step(`${item.module} (${isDesktop(page) ? 'sidebar' : 'rail'})`, async () => {
          const link = nav.getByRole('link', { name: itemName(item, locale) })
          await link.click()
          await expect(page).toHaveURL(pathRe(locale, targetHref(item)))
          await expect(link).toHaveAttribute('aria-current', 'page')
          await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
          await expectModulePage(page, item, locale)
        })
      }
      expect(errors).toEqual([])
    })

    test('every module URL answers 200, hidden ones included (pages keep working)', async ({ request }) => {
      for (const item of NAV_ITEMS) {
        const res = await request.get(`/${locale}${targetHref(item)}`)
        expect(res.status(), item.href).toBe(200)
      }
    })

    test('modules hidden from the nav still render their page', async ({ page }) => {
      await page.goto(`/${locale}/dashboard`)
      const rendered = new Set(await renderedHrefs(mainNav(page, locale), locale))
      const hidden = NAV_ITEMS.filter((i) => !rendered.has(i.href))
      test.skip(hidden.length === 0, 'the seeded branch/role hides no module')
      for (const item of hidden) {
        await page.goto(`/${locale}${targetHref(item)}`)
        await expectModulePage(page, item, locale)
      }
    })

    test('tablet: every item routes from the slide-out sheet, which then closes', async ({ page }) => {
      test.skip(isDesktop(page), 'the sheet is the <1024 pattern')
      test.setTimeout(180_000)
      const errors = trackErrors(page)
      await page.goto(`/${locale}/dashboard`)
      const rendered = new Set(await renderedHrefs(mainNav(page, locale), locale))
      const items = NAV_ITEMS.filter((i) => rendered.has(i.href))
      for (const item of [...items.slice(1), items[0]]) {
        await test.step(item.module, async () => {
          await page.getByRole('button', { name: EXPAND[locale] }).click()
          const sheet = page.getByRole('dialog')
          await expect(sheet).toBeVisible()
          const link = sheet.getByRole('navigation', { name: MAIN_NAV[locale] }).getByRole('link', { name: itemName(item, locale) })
          await link.click()
          await expect(page).toHaveURL(pathRe(locale, targetHref(item)))
          await expect(sheet).toBeHidden()
          await expectModulePage(page, item, locale)
          await expect(mainNav(page, locale).getByRole('link', { name: itemName(item, locale) })).toHaveAttribute('aria-current', 'page')
        })
      }
      expect(errors).toEqual([])
    })

    test('desktop: collapse folds the sidebar into the rail, which still routes; expand unfolds it', async ({ page }) => {
      test.skip(!isDesktop(page), 'collapse is the ≥1024 pattern')
      const errors = trackErrors(page)
      await page.goto(`/${locale}/dashboard`)
      await page.getByRole('button', { name: COLLAPSE[locale] }).click()
      await expect(page.getByRole('button', { name: EXPAND[locale] })).toBeVisible()
      const stock = NAV_ITEMS.find((i) => i.module === 'stock')
      const link = mainNav(page, locale).getByRole('link', { name: itemName(stock, locale) })
      await link.click()
      await expect(page).toHaveURL(pathRe(locale, '/stock'))
      await expect(link).toHaveAttribute('aria-current', 'page')
      await page.getByRole('button', { name: EXPAND[locale] }).click()
      await expect(page.getByRole('button', { name: COLLAPSE[locale] })).toBeVisible()
      expect(errors).toEqual([])
    })

    test.describe('settings', () => {
      const settings = NAV_ITEMS.find((i) => i.module === 'settings')

      test('/settings redirects to /settings/company', async ({ page }) => {
        await page.goto(`/${locale}/settings`)
        await expect(page).toHaveURL(pathRe(locale, '/settings/company'))
        // the breadcrumb ends on the section (Home › Settings › Company)
        await expectModulePage(page, settings, locale, { breadcrumb: false })
        await expect(page.getByRole('navigation', { name: 'breadcrumb' }).locator('[aria-current="page"]')).toHaveText(locale === 'ar' ? 'بيانات المنشأة' : 'Company')
      })

      test('every settings section answers 200 and keeps Settings current; unknown → not found', async ({ page, request }) => {
        for (const section of SETTINGS_SECTIONS) {
          const res = await request.get(`/${locale}/settings/${section}`)
          expect(res.status(), section).toBe(200)
        }
        // Unknown section → hard 404 (each section is its own fixed route).
        expect((await request.get(`/${locale}/settings/no-such-section`)).status()).toBe(404)
        await page.goto(`/${locale}/settings/no-such-section`)
        await expect(page.getByRole('heading', { level: 1, name: settings.label[locale], exact: true })).toHaveCount(0)

        for (const section of SETTINGS_SECTIONS) {
          await page.goto(`/${locale}/settings/${section}`)
          await expectModulePage(page, settings, locale, { breadcrumb: false })
          await expect(mainNav(page, locale).getByRole('link', { name: itemName(settings, locale) })).toHaveAttribute('aria-current', 'page')
        }
      })
    })
  })
}
