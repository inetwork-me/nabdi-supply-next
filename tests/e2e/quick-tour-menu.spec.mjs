// v1.4: «جولة سريعة» in the account menu lists every tour of the page's module (page tour first), starts the one you
// pick, and «كل الجولات» opens the tours list in a Sheet on the same page. Below md: a second Bottom Sheet.
import { test, expect } from '@playwright/test'
import { LOCALES } from './helpers.mjs'
import { asUser, card, resetData } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
const ACCOUNT = { ar: /^حسابي · /, en: /^My account · / }
const QUICK = { ar: 'جولة سريعة', en: 'Quick tour' }
const ALL = { ar: 'كل الجولات', en: 'All tours' }
const HERE = { ar: 'في هذي الصفحة', en: 'On this page' }
const MORE = { ar: /^باقي جولات /, en: /^More in / }

test.beforeAll(async ({ request }) => {
  await resetData(request)
  await asUser(request, 'u-reem') // Admin: can run every tour
})

for (const locale of LOCALES) {
  test(`sub-menu lists the module's tours and starts the one picked (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/rfq/incoming`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: ACCOUNT[locale] }).click()
    await page.getByRole('menuitem', { name: QUICK[locale] }).click()
    const rows = page.locator('[data-tour^="quick-tour-rfq."]')
    await expect.poll(() => rows.count()).toBeGreaterThan(1)
    // The page's own tour (incoming RFQs → send an offer) comes first.
    await expect(rows.first()).toHaveAttribute('data-tour', 'quick-tour-rfq.offer')
    await expect(page.locator('[data-tour="quick-tour-all"]')).toBeVisible()
    await page.locator('[data-tour="quick-tour-rfq.send"]').click()
    await expect(card(page)).toBeVisible()
    await expect(page.locator('[data-tour-host] [data-tour-card]')).toHaveAttribute('data-tour-step', /.+/)
    await page.keyboard.press('Escape')
  })

  test(`groups: this page first, then the rest of the module (v1.5) (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/rfq/incoming`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: ACCOUNT[locale] }).click()
    await page.getByRole('menuitem', { name: QUICK[locale] }).click()
    const here = page.getByText(HERE[locale], { exact: true })
    const more = page.getByText(MORE[locale])
    await expect(here).toBeVisible()
    await expect(more).toBeVisible()
    // An incoming-offer tour sits under «this page», an RFQ-sending one under «more».
    const y = async (l) => (await l.boundingBox()).y
    expect(await y(page.locator('[data-tour="quick-tour-rfq.offer"]'))).toBeLessThan(await y(more))
    expect(await y(page.locator('[data-tour="quick-tour-rfq.send"]'))).toBeGreaterThan(await y(more))
    await page.screenshot({ path: `test-results/quick-tour-groups-${locale}.png` })
    await page.keyboard.press('Escape')
  })

  test(`«all tours» opens the list in a Sheet on the same page (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/rfq`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: ACCOUNT[locale] }).click()
    await page.getByRole('menuitem', { name: QUICK[locale] }).click()
    await page.getByRole('menuitem', { name: ALL[locale] }).click()
    const sheet = page.locator('[data-slot="all-tours-sheet"]')
    await expect(sheet).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/rfq/?$`))
    await expect(sheet.locator('[data-tour-row="rfq.send"]')).toBeVisible()
    await expect(sheet.locator('[data-tour-row="settings.invite"]')).toHaveCount(0) // opens on this module
    await sheet.locator('[data-tour-row="rfq.send"]').getByRole('button').click()
    await expect(sheet).toHaveCount(0)
    await expect(card(page)).toBeVisible()
  })
}

test('below md the tours open in a second Bottom Sheet (ar)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/ar/rfq/incoming')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: ACCOUNT.ar }).click()
  await page.getByRole('menuitem', { name: QUICK.ar }).click()
  const sub = page.locator('[data-slot="responsive-submenu"]')
  await expect(sub).toBeVisible()
  await expect(sub.getByRole('heading', { name: QUICK.ar })).toBeVisible()
  await sub.locator('[data-tour="quick-tour-rfq.offer"]').click()
  await expect(card(page)).toBeVisible()
})
