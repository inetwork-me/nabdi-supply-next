// v1.2 tours: Reports › P&L by batch, filter, export (flow 21). As Accountant, AR + EN, 1440 + 768.
// At 768 the filters live behind the Filters button (a sheet); the steps advance on the URL either way.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

const USER = ROLE_USER['role-accountant']
const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const L = {
  ar: { filters: 'الفلاتر', batch: 'حسب التشغيلة', m3: /آخر 3 أشهر/, show: 'اعرض النتائج', excel: /ملف Excel/ },
  en: { filters: 'Filters', batch: 'By batch', m3: /Last 3 months/, show: 'Show results', excel: /Excel file/ },
}

/** The filter Select `id`, inline at 1024+ or inside the Filters sheet below. */
async function pick(page, locale, id, option) {
  if (!(await page.locator(`[data-tour="${id}"]:visible`).count())) {
    await visibleTarget(page, 'rep-filters').getByRole('button', { name: L[locale].filters }).click()
  }
  await visibleTarget(page, id).click()
  await page.getByRole('option', { name: option }).click()
}
/** Below 1024 the Filters sheet stays open after picking: close it with «اعرض النتائج». */
async function closeFilters(page, locale) {
  if ((page.viewportSize()?.width ?? 1440) >= 1024) return
  const sheet = page.getByRole('dialog', { name: L[locale].filters })
  await expect(sheet).toBeVisible()
  await sheet.getByRole('button', { name: L[locale].show }).click()
  await expect(sheet).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`reports.batch runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'reports.batch')

    await expectStep(page, 'view')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `reports.batch__${locale}__first`)
    await pick(page, locale, 'rep-view', L[locale].batch)
    await expectStep(page, 'period')
    await pick(page, locale, 'rep-period', L[locale].m3)
    await closeFilters(page, locale)
    await expectStep(page, 'table')
    await expect(page).toHaveURL(/view=batch/)
    await expect(page).toHaveURL(/period=m3/)
    await shot(page, `reports.batch__${locale}__middle`)
    await nextAny(page)

    await expectStep(page, 'export')
    await visibleTarget(page, 'rep-export').click()
    await expectStep(page, 'report')
    await nextAny(page)
    await expectStep(page, 'format')
    await page.getByRole('radio', { name: L[locale].excel }).click()
    await nextAny(page)
    await expectStep(page, 'download')
    const download = page.waitForEvent('download')
    await visibleTarget(page, 'rep-export-submit').click()
    expect((await download).suggestedFilename()).toMatch(/\.csv$/)
    await expectStep(page, 'result')
    await shot(page, `reports.batch__${locale}__last`)
    await nextAny(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.['reports.batch']?.doneAt ?? null).not.toBeNull()
    await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see reports.batch', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-stock'])
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour="help-tours-card"]')).toBeVisible()
  await expect(page.locator('[data-tour-row="reports.batch"]')).toHaveCount(0)
  await resetData(request)
})

// ─── v1.4: one tour per report ───────────────────────────────────────────────────────────────────────────────────────
const EXPLAINED = /شرحناها لك بس|only explained/
const L14 = {
  ar: { value: 'الأعلى قيمة', date: 'الأقرب انتهاءً' },
  en: { value: 'Highest value', date: 'Nearest expiry' },
}

async function doneFull(page, request, locale, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(EXPLAINED)
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`reports.product runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'reports.product')

    await expectStep(page, 'row')
    await shot(page, `reports.product__${locale}__first`)
    // The row opens the report with a client-side push: right after the tour opens /reports the page may not be
    // hydrated yet, so press again until the product report shows (the first press already finishes the step).
    await expect(async () => {
      if (!/\/reports\/products\//.test(page.url())) await page.locator('[data-tour="rep-row-first"]:visible').first().click()
      await expect(page).toHaveURL(/\/reports\/products\//, { timeout: 2000 })
    }).toPass({ timeout: 20000 })
    await expectStep(page, 'kpis')
    await nextAny(page)
    await expectStep(page, 'table')
    await shot(page, `reports.product__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'summary')
    await nextAny(page)
    await expectStep(page, 'export')
    await visibleTarget(page, 'rep-export').click()
    await expectStep(page, 'download')
    // At 768 the step card can sit over the format radios (it keeps only the Export button clear): pick by keyboard.
    await page.getByRole('radio', { name: L[locale].excel }).focus()
    await page.keyboard.press('Space')
    await expect(page.getByRole('radio', { name: L[locale].excel })).toBeChecked()
    await shot(page, `reports.product__${locale}__last`)
    const download = page.waitForEvent('download')
    await visibleTarget(page, 'rep-export-submit').click()
    expect((await download).suggestedFilename()).toMatch(/\.csv$/)
    await doneFull(page, request, locale, 'reports.product')
    expect(errors).toEqual([])
    await resetData(request)
  })

  for (const [id, tab, sort, sortParam] of [
    ['reports.ageing', 'rep-tab-ageing', 'value', /sort=value/],
    ['reports.expiry', 'rep-tab-expiry', 'date', /sort=date/],
  ]) {
    test(`${id} runs every step (${locale})`, async ({ page, request }) => {
      const errors = trackErrors(page)
      await resetData(request)
      await asUser(request, USER)
      await startFromHelp(page, locale, id)

      await expectStep(page, 'tab')
      await shot(page, `${id}__${locale}__first`)
      await visibleTarget(page, tab).click()
      await expectStep(page, 'kpis')
      await nextAny(page)
      await expectStep(page, 'charts')
      await shot(page, `${id}__${locale}__middle`)
      await nextAny(page)
      await expectStep(page, 'sort')
      await pick(page, locale, 'rep-view', L14[locale][sort])
      await closeFilters(page, locale)
      await expectStep(page, 'table')
      await expect(page).toHaveURL(sortParam)
      await shot(page, `${id}__${locale}__last`)
      await nextAny(page)
      await doneFull(page, request, locale, id)
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}

test('role filtering: Stock does not see the v1.4 report tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-stock'])
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour="help-tours-card"]')).toBeVisible()
  for (const id of ['reports.product', 'reports.ageing', 'reports.expiry']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})
