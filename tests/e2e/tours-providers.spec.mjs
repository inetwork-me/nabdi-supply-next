// v1.2 tours: Providers › invite a provider and rate a provider after delivery (flow 22), as Purchasing.
// AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

// Next by text, not role: while a modal overlay is open Radix marks the rest of the page (the tour card too) aria-hidden.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const progress = async (request, user, id) => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null
const close = async (page, locale) => {
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}
const USER = 'u-fahad-d' // Purchasing

test.describe.configure({ mode: 'serial' })

for (const locale of LOCALES) {
  test(`providers.invite runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'providers.invite')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `providers.invite__${locale}__first`)
    await visibleTarget(page, 'prov-invite').click()

    await expectStep(page, 'name')
    // the sheet opens through ?invite=1: let that navigation settle, or the form can remount and drop what was typed
    await page.waitForLoadState('networkidle')
    await visibleTarget(page, 'prov-invite-name').fill(locale === 'ar' ? 'مؤسسة الندى للمستلزمات الطبية' : 'Al Nada Medical Supplies Est.')
    await next(page)
    await expectStep(page, 'mobile')
    await visibleTarget(page, 'prov-invite-mobile').fill('0559876543')
    await next(page)
    await expectStep(page, 'email')
    await visibleTarget(page, 'prov-invite-email').fill('sales@alnada.example')
    await next(page)
    await expectStep(page, 'channels')
    await shot(page, `providers.invite__${locale}__middle`)
    await next(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'prov-invite-send').click()

    await expectStep(page, 'sent')
    await shot(page, `providers.invite__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, USER, 'providers.invite')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`providers.rate runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'providers.rate')

    await expectStep(page, 'history')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `providers.rate__${locale}__first`)
    await next(page)

    await expectStep(page, 'rateNow')
    await visibleTarget(page, 'prov-rate-now').click()

    await expectStep(page, 'stars')
    await page.waitForLoadState('networkidle') // the dialog opens through ?rate=…: let it settle (see invite)
    const groups = page.locator('[data-tour="prov-rate-stars"] [role=radiogroup]')
    await expect(groups).toHaveCount(4)
    for (let i = 0; i < 4; i++) await groups.nth(i).locator('[role=radio]').nth(4).click()
    for (let i = 0; i < 4; i++) await expect(groups.nth(i).locator('[role=radio]').nth(4)).toHaveAttribute('aria-checked', 'true')
    await shot(page, `providers.rate__${locale}__middle`)
    await next(page)
    await expectStep(page, 'note')
    await next(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'prov-rate-send').click()

    await expectStep(page, 'rated')
    await shot(page, `providers.rate__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, USER, 'providers.rate')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see the providers tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row^="providers."]')).toHaveCount(0)
  await resetData(request)
})

// v1.4: one tour per flow — add to preferred, find a provider in Nabdi directory, a buyer's orders and payments.
async function done(page, request, locale, user, id) {
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(() => progress(request, user, id)).not.toBeNull()
  await close(page, locale)
}

for (const locale of LOCALES) {
  test(`providers.preferred runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'providers.preferred')

    await expectStep(page, 'kpi')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `providers.preferred__${locale}__first`)
    const before = await visibleTarget(page, 'prov-kpi-suppliers').innerText()
    await next(page)
    await expectStep(page, 'menu')
    const name = (await visibleTarget(page, 'prov-row-regular').innerText()).split('\n')[0].trim()
    // the card takes focus when a step starts; a menu opened in that same instant would close again (a person is slower)
    await page.waitForTimeout(600)
    await page.locator('[data-tour="prov-row-regular"] [aria-haspopup]:visible').first().click()
    await shot(page, `providers.preferred__${locale}__middle`)
    await page.locator('[role=menuitem]:visible').filter({ hasText: locale === 'ar' ? 'أضف للمفضّلين' : 'Add to preferred' }).first().click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'prov-kpi-suppliers')).not.toHaveText(before)
    expect(name).toBeTruthy()
    await shot(page, `providers.preferred__${locale}__last`)
    await done(page, request, locale, USER, 'providers.preferred')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`providers.directory runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'providers.directory')

    await expectStep(page, 'tab')
    await shot(page, `providers.directory__${locale}__first`)
    await visibleTarget(page, 'prov-tab-directory').click()
    await expectStep(page, 'cover')
    await expect(page).toHaveURL(/\/providers\/directory/)
    await next(page)
    await expectStep(page, 'open')
    await visibleTarget(page, 'prov-row-directory').locator('a').first().click()
    await expectStep(page, 'stats')
    await expect(page).toHaveURL(/\/providers\/prv-/, { timeout: 15000 })
    await shot(page, `providers.directory__${locale}__middle`)
    await next(page)
    await expectStep(page, 'request')
    await expect(visibleTarget(page, 'prov-request-prices')).toBeVisible()
    await shot(page, `providers.directory__${locale}__last`)
    await done(page, request, locale, USER, 'providers.directory')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`providers.buyers runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'providers.buyers')

    await expectStep(page, 'tab')
    await shot(page, `providers.buyers__${locale}__first`)
    await visibleTarget(page, 'prov-tab-buyers').click()
    await expectStep(page, 'open')
    await expect(page).toHaveURL(/\/providers\/buyers/)
    await visibleTarget(page, 'prov-row-buyer').locator('a').first().click()
    await expectStep(page, 'stats')
    await expect(page).toHaveURL(/\/providers\/prv-/, { timeout: 15000 })
    await next(page)
    await expectStep(page, 'orders')
    await shot(page, `providers.buyers__${locale}__middle`)
    await next(page)
    await expectStep(page, 'payment')
    await expect(visibleTarget(page, 'prov-payment')).toBeVisible()
    await shot(page, `providers.buyers__${locale}__last`)
    await done(page, request, locale, USER, 'providers.buyers')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('providers.directory leaves out «Request prices» for the Accountant (no RFQ module)', async ({ page, request }) => {
  const user = 'u-nouf' // Accountant
  await resetData(request)
  await asUser(request, user)
  await startFromHelp(page, 'en', 'providers.directory')
  await expectStep(page, 'tab')
  await visibleTarget(page, 'prov-tab-directory').click()
  await expectStep(page, 'cover')
  await next(page)
  await expectStep(page, 'open')
  await visibleTarget(page, 'prov-row-directory').locator('a').first().click()
  await expectStep(page, 'stats')
  await done(page, request, 'en', user, 'providers.directory')
  await resetData(request)
})

// v1.5: every other Providers flow (docs/tours-inventory/providers.md). As Purchasing unless the flow needs another module.
const ACCOUNTANT = 'u-nouf'
const OPT = {
  preferred: { ar: 'مفضّل', en: 'Preferred' },
  all: { ar: 'كل الفترات', en: 'All time' },
  late: { ar: 'متأخر بالسداد', en: 'Late payer' },
  allProviders: { ar: 'كل المزوّدين', en: 'All providers' },
}
const SHOW = { ar: 'اعرض النتائج', en: 'Show results' }

async function begin(page, request, locale, id, user = USER) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, user)
  await startFromHelp(page, locale, id)
  return errors
}

/** Pick a filter option: the Select from lg up, else the Filter Bar's Filters sheet (left open, as a person would). */
async function pickFilter(page, id, name) {
  const button = page.locator('[data-slot="filter-bar"][class~="lg:hidden"] button[aria-haspopup="dialog"]:visible')
  await expect(page.locator(`[data-tour="${id}"]:visible`).or(button).first()).toBeVisible()
  if (!(await page.locator(`[data-tour="${id}"]:visible`).count())) await page.locator('[data-slot="filter-bar"][class~="lg:hidden"] button[aria-haspopup="dialog"]:visible').click()
  await page.locator(`[data-tour="${id}"]:visible`).first().click()
  await page.getByRole('option', { name, exact: true }).click()
}
async function closeFilters(page, locale) {
  const show = page.getByRole('button', { name: SHOW[locale] })
  if (await show.isVisible()) await show.click()
}
const search = (page) => page.locator('[data-slot=filter-bar] input[type=search]:visible').first()

for (const locale of LOCALES) {
  test(`providers.suppliers runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.suppliers')
    await expectStep(page, 'kpis')
    await next(page)
    await expectStep(page, 'table')
    await done(page, request, locale, USER, 'providers.suppliers')
    expect(errors).toEqual([])
  })

  test(`providers.search runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.search')
    await expectStep(page, 'search')
    await search(page).fill(locale === 'ar' ? 'الواحة' : 'Waha')
    await next(page)
    await expectStep(page, 'results')
    await expect(page).toHaveURL(/q=/)
    await done(page, request, locale, USER, 'providers.search')
    expect(errors).toEqual([])
  })

  test(`providers.clearFilters runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.clearFilters')
    await expectStep(page, 'search')
    await search(page).fill('zzz')
    await expectStep(page, 'clear')
    await visibleTarget(page, 'prov-clear-filters').click()
    await expectStep(page, 'result')
    await expect(page).not.toHaveURL(/q=/)
    await done(page, request, locale, USER, 'providers.clearFilters')
    expect(errors).toEqual([])
  })

  test(`providers.filter runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.filter')
    await expectStep(page, 'status')
    await pickFilter(page, 'prov-filter-status', OPT.preferred[locale])
    await expectStep(page, 'period')
    await pickFilter(page, 'prov-filter-period', OPT.all[locale])
    await expectStep(page, 'result')
    await closeFilters(page, locale)
    await done(page, request, locale, USER, 'providers.filter')
    expect(errors).toEqual([])
  })

  test(`providers.buyersFilter runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.buyersFilter')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'prov-tab-buyers').click()
    await expectStep(page, 'status')
    await pickFilter(page, 'prov-filter-status', OPT.late[locale])
    await expectStep(page, 'result')
    await closeFilters(page, locale)
    await done(page, request, locale, USER, 'providers.buyersFilter')
    expect(errors).toEqual([])
  })

  test(`providers.directoryFilter runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.directoryFilter')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'prov-tab-directory').click()
    await expectStep(page, 'covers')
    await pickFilter(page, 'prov-filter-covers', OPT.allProviders[locale])
    await expectStep(page, 'result')
    await closeFilters(page, locale)
    await done(page, request, locale, USER, 'providers.directoryFilter')
    expect(errors).toEqual([])
  })

  test(`providers.export runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.export')
    await expectStep(page, 'export')
    await expect(visibleTarget(page, 'prov-kpis')).toBeVisible()
    const button = page.locator('[data-tour="prov-export"]:visible')
    if (await button.count()) {
      const download = page.waitForEvent('download')
      await button.click()
      expect((await download).suggestedFilename()).toBe('providers-suppliers.csv')
    } else {
      await next(page) // below lg the step is explained
    }
    await expectStep(page, 'result')
    await done(page, request, locale, USER, 'providers.export')
    expect(errors).toEqual([])
  })

  test(`providers.detail runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.detail')
    await expectStep(page, 'open')
    await page.locator('[data-tour="prov-row-regular"]:visible, [data-tour="prov-row-preferred"]:visible').first().locator('a').first().click()
    await expectStep(page, 'stats')
    await expect(page).toHaveURL(/\/providers\/prv-/, { timeout: 15000 })
    await next(page)
    await expectStep(page, 'history')
    await next(page)
    await expectStep(page, 'rating')
    await next(page)
    await expectStep(page, 'about')
    await done(page, request, locale, USER, 'providers.detail')
    expect(errors).toEqual([])
  })

  test(`providers.contact runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.contact')
    await expectStep(page, 'about')
    await expect(page).toHaveURL(/\/providers\/prv-al-waha/)
    await next(page)
    await expectStep(page, 'message')
    await expect(visibleTarget(page, 'prov-message')).toBeVisible()
    await done(page, request, locale, USER, 'providers.contact')
    expect(errors).toEqual([])
  })

  test(`providers.requestPrices runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.requestPrices')
    await expectStep(page, 'open')
    await visibleTarget(page, 'prov-request-prices').click()
    await expectStep(page, 'form')
    await expect(page).toHaveURL(/\/rfq\/new\?provider=prv-al-waha/)
    await done(page, request, locale, USER, 'providers.requestPrices')
    expect(errors).toEqual([])
  })

  test(`providers.removePreferred runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.removePreferred')
    await expectStep(page, 'kpi')
    const before = await visibleTarget(page, 'prov-kpi-suppliers').innerText()
    await next(page)
    await expectStep(page, 'menu')
    await page.waitForTimeout(600)
    await page.locator('[data-tour="prov-row-preferred"] [aria-haspopup]:visible').first().click()
    await page.locator('[role=menuitem]:visible').filter({ hasText: locale === 'ar' ? 'شيل من المفضّلين' : 'Remove from preferred' }).first().click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'prov-kpi-suppliers')).not.toHaveText(before)
    await done(page, request, locale, USER, 'providers.removePreferred')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`providers.history runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.history')
    await expectStep(page, 'history')
    await next(page)
    await expectStep(page, 'row')
    await page.locator('[data-tour="prov-history"] [data-slot="data-table"] a:visible').first().click()
    await expectStep(page, 'po')
    await expect(page).toHaveURL(/\/purchase-orders\/PO-/)
    await done(page, request, locale, USER, 'providers.history')
    expect(errors).toEqual([])
  })

  test(`providers.invoice runs every step as Accountant (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.invoice', ACCOUNTANT)
    await expectStep(page, 'history')
    await next(page)
    await expectStep(page, 'menu')
    await page.waitForTimeout(600)
    const label = locale === 'ar' ? 'فاتورة' : 'Invoice'
    // the first order of the seeded history has an invoice (PO-1448-125 · WH-INV-20931); retry if the menu closed at once
    await expect(async () => {
      if (!(await page.locator('[role=menu]:visible').count())) await page.locator('[data-tour="prov-history"] [aria-haspopup]:visible').first().click()
      await page.locator('[role=menuitem]:visible').filter({ hasText: label }).first().click({ timeout: 2000 })
    }).toPass({ timeout: 15000 })
    await expectStep(page, 'invoice')
    await expect(page).toHaveURL(/\/invoices\//)
    await done(page, request, locale, ACCOUNTANT, 'providers.invoice')
    expect(errors).toEqual([])
  })

  test(`providers.buyerOrder runs every step as Accountant (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'providers.buyerOrder', ACCOUNTANT)
    await expectStep(page, 'open')
    await visibleTarget(page, 'prov-row-buyer').locator('a').first().click()
    await expectStep(page, 'row')
    await expect(page).toHaveURL(/\/providers\/prv-/, { timeout: 15000 })
    await page.locator('[data-tour="prov-history"] [data-slot="data-table"] a:visible').first().click()
    await expectStep(page, 'so')
    await expect(page).toHaveURL(/\/sales-orders\//)
    await done(page, request, locale, ACCOUNTANT, 'providers.buyerOrder')
    expect(errors).toEqual([])
  })
}
