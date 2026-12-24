// v1.2 tours: Sales orders › accept (flow 16), prepare and ship (flow 16), decline (flow 17), as Sales, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial', timeout: 120000 })

// The card sits outside a modal sheet (aria-modal), so role queries cannot see it there: press Next by its text.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

const USER = 'u-sara'

async function finish(page, request, locale, id) {
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null, { timeout: 15000 }).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

const rowLink = (page, id) => visibleTarget(page, id).locator('a').first()

for (const locale of LOCALES) {
  test(`sales-orders.accept runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.accept')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.accept__${locale}__first`)
    const id = (await visibleTarget(page, 'so-row-new').innerText()).match(/SO-\d{4}-\d{3}/)?.[0]
    expect(id).toBeTruthy()
    await rowLink(page, 'so-row-new').click()
    await expectStep(page, 'items')
    await expect(page).toHaveURL(new RegExp(`/sales-orders/${id}`))
    await shot(page, `sales-orders.accept__${locale}__middle`)
    await next(page)
    await expectStep(page, 'accept')
    await visibleTarget(page, 'so-accept').click()

    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/sales-orders\/in-progress/)
    await expect(page.getByText(id).filter({ visible: true }).first()).toBeVisible()
    await shot(page, `sales-orders.accept__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.accept')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`sales-orders.ship runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.ship')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.ship__${locale}__first`)
    await rowLink(page, 'so-row-prepare').click()
    await expectStep(page, 'ready')
    await visibleTarget(page, 'so-ready').click()
    await expectStep(page, 'ship')
    await visibleTarget(page, 'so-ship').click()
    await expectStep(page, 'number')
    const no = visibleTarget(page, 'so-ship-no')
    if (!(await no.inputValue()).trim()) await no.fill('SHP-7777')
    await next(page)
    await expectStep(page, 'method')
    await next(page)
    await expectStep(page, 'dates')
    await shot(page, `sales-orders.ship__${locale}__middle`)
    await next(page)
    await expectStep(page, 'channels')
    await next(page)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'so-ship-confirm').click()

    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/sales-orders\/in-progress/)
    await shot(page, `sales-orders.ship__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.ship')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`sales-orders.decline runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.decline')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.decline__${locale}__first`)
    await rowLink(page, 'so-row-new').click()
    // «راسل المشتري» is optional: skipped when the buyer has no WhatsApp number.
    await expect.poll(async () => card(page).getAttribute('data-tour-step'), { timeout: 15000 }).toMatch(/^(message|decline)$/)
    if ((await card(page).getAttribute('data-tour-step')) === 'message') {
      await shot(page, `sales-orders.decline__${locale}__middle`)
      await next(page)
    }
    await expectStep(page, 'decline')
    await visibleTarget(page, 'so-decline').click()
    await expectStep(page, 'reason')
    await next(page)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'so-decline-confirm').click()

    await expectStep(page, 'result')
    await shot(page, `sales-orders.decline__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.decline')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see the sales-orders tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  for (const id of ['sales-orders.accept', 'sales-orders.ship', 'sales-orders.decline', 'sales-orders.deliver', 'sales-orders.cancel']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})

// v1.4: one tour per flow — mark an order delivered, cancel an accepted order.
for (const locale of LOCALES) {
  test(`sales-orders.deliver runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.deliver')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.deliver__${locale}__first`)
    const id = (await visibleTarget(page, 'so-row-shipped').innerText()).match(/SO-\d{4}-\d{3}/)?.[0]
    expect(id).toBeTruthy()
    await rowLink(page, 'so-row-shipped').click()
    await expectStep(page, 'tracking')
    await expect(page).toHaveURL(new RegExp(`/sales-orders/${id}`))
    await next(page)
    await expectStep(page, 'print')
    await next(page)
    await expectStep(page, 'deliver')
    await shot(page, `sales-orders.deliver__${locale}__middle`)
    await visibleTarget(page, 'so-deliver').click()

    await expectStep(page, 'invoice')
    await expect(visibleTarget(page, 'so-delivery').locator('a[href*="/invoices/"]')).toBeVisible()
    await next(page)
    await expectStep(page, 'result')
    await shot(page, `sales-orders.deliver__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.deliver')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`sales-orders.cancel runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.cancel')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.cancel__${locale}__first`)
    const id = (await visibleTarget(page, 'so-row-prepare').innerText()).match(/SO-\d{4}-\d{3}/)?.[0]
    expect(id).toBeTruthy()
    await rowLink(page, 'so-row-prepare').click()
    await expectStep(page, 'cancel')
    await visibleTarget(page, 'so-cancel').click()
    await expectStep(page, 'confirm')
    await shot(page, `sales-orders.cancel__${locale}__middle`)
    await visibleTarget(page, 'so-cancel-confirm').click()

    await expectStep(page, 'status')
    await expect(visibleTarget(page, 'so-status')).toContainText(locale === 'ar' ? 'ملغى' : 'Cancelled')
    await next(page)
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/sales-orders\/completed/)
    await shot(page, `sales-orders.cancel__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.cancel')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// v1.5 tours: every other sales-orders flow (docs/tours-inventory/sales-orders.md). As Sales.
const L15 = {
  ar: { filters: 'الفلاتر', show: 'اعرض النتائج', shipped: 'في الطريق', last30: 'آخر 30 يوم', accept: 'اقبل الطلب', decline: 'ارفض الطلب', other: 'سبب ثاني', ready: 'جاهز للشحن', courier: 'شركة شحن', delivered: 'انسلّم للمشتري', batch: 'التشغيلة' },
  en: { filters: 'Filters', show: 'Show results', shipped: 'On the way', last30: 'Last 30 days', accept: 'Accept order', decline: 'Decline order', other: 'Another reason', ready: 'Ready to ship', courier: 'Courier', delivered: 'Delivered to buyer', batch: 'Batch' },
}
const wide = (page) => (page.viewportSize()?.width ?? 1440) >= 1024
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)

async function pickFilter(page, locale, id, option) {
  if (!wide(page)) await page.locator('[data-slot="filter-bar"]:visible button[aria-haspopup="dialog"]').click()
  await visibleTarget(page, id).click()
  await page.getByRole('option', { name: option, exact: true }).click()
  if (!wide(page)) {
    const sheet = page.getByRole('dialog', { name: L15[locale].filters })
    await sheet.getByRole('button', { name: L15[locale].show }).click()
    await expect(sheet).toHaveCount(0)
    await page.evaluate(() => document.activeElement?.blur())
  }
}

async function rowMenuPick(page, trigger, text) {
  await page.waitForTimeout(600)
  await page.locator(`${trigger}:visible`).first().click()
  await page.locator('[role=menuitem]:visible').filter({ hasText: text }).first().click()
}

async function begin(page, request, locale, id) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, USER)
  await startFromHelp(page, locale, id)
  return errors
}

async function end(page, request, locale, id, errors) {
  await finish(page, request, locale, id)
  expect(errors).toEqual([])
  await resetData(request)
}

/** Press Next on each manual step in turn, checking none is only explained. */
async function reads(page, keys) {
  for (const key of keys) {
    await expectStep(page, key)
    await notExplained(page)
    await next(page)
  }
}

for (const locale of LOCALES) {
  test(`sales-orders.new runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.new')
    await reads(page, ['kpis', 'row'])
    await expectStep(page, 'tabs')
    await end(page, request, locale, 'sales-orders.new', errors)
  })

  test(`sales-orders.inProgress runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.inProgress')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'so-tab-in-progress').click()
    await reads(page, ['prepare'])
    await expectStep(page, 'shipped')
    await notExplained(page)
    await end(page, request, locale, 'sales-orders.inProgress', errors)
  })

  test(`sales-orders.completed runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.completed')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'so-tab-completed').click()
    await expectStep(page, 'period')
    await pickFilter(page, locale, 'so-filter-period', L15[locale].last30)
    await expectStep(page, 'row')
    await expect(page).toHaveURL(/period=30/)
    await notExplained(page)
    await end(page, request, locale, 'sales-orders.completed', errors)
  })

  test(`sales-orders.filter runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.filter')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'so-tab-in-progress').click()
    await expectStep(page, 'status')
    await pickFilter(page, locale, 'so-filter-status', L15[locale].shipped)
    await expectStep(page, 'rows')
    await expect(page).toHaveURL(/status=shipped/)
    await notExplained(page)
    await next(page)
    await expectStep(page, 'search')
    await page.locator('[data-slot="filter-bar"] input[type="search"]:visible').first().fill('SO-1448-068')
    await next(page)
    await expectStep(page, 'clear')
    await expect(page).toHaveURL(/q=SO-1448-068/)
    await end(page, request, locale, 'sales-orders.filter', errors)
  })

  test(`sales-orders.export runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.export')
    await expectStep(page, 'export')
    const download = page.waitForEvent('download')
    await visibleTarget(page, 'so-export').click()
    expect((await download).suggestedFilename()).toBe('sales-orders-new.csv')
    await expectStep(page, 'tabs')
    await end(page, request, locale, 'sales-orders.export', errors)
  })

  test(`sales-orders.detail runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.detail')
    await expectStep(page, 'open')
    await rowLink(page, 'so-row-first').click()
    await expectStep(page, 'status')
    await expect(page).toHaveURL(/\/sales-orders\/SO-/)
    await reads(page, ['status', 'items', 'buyer', 'delivery'])
    await expectStep(page, 'totals')
    await shot(page, `sales-orders.detail__${locale}__middle`)
    await reads(page, ['totals'])
    await expectStep(page, 'timeline')
    await notExplained(page)
    await end(page, request, locale, 'sales-orders.detail', errors)
  })

  test(`sales-orders.acceptFromList runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.acceptFromList')
    await expectStep(page, 'menu')
    const id = (await visibleTarget(page, 'so-row-new').innerText()).match(/SO-\d{4}-\d{3}/)[0]
    await rowMenuPick(page, '[data-tour="so-row-new"] [aria-haspopup]', L15[locale].accept)
    await expectStep(page, 'tab')
    await notExplained(page)
    await visibleTarget(page, 'so-tab-in-progress').click()
    await expectStep(page, 'result')
    await expect(page.locator('[data-slot="data-table"]:visible').first()).toContainText(id)
    await notExplained(page)
    await end(page, request, locale, 'sales-orders.acceptFromList', errors)
  })

  test(`sales-orders.declineOther runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.declineOther')
    await expectStep(page, 'menu')
    await rowMenuPick(page, '[data-tour="so-row-new"] [aria-haspopup]', L15[locale].decline)
    await expectStep(page, 'reason')
    await visibleTarget(page, 'so-decline-reason').click()
    await page.getByRole('option', { name: L15[locale].other, exact: true }).click()
    await expectStep(page, 'text')
    await page.locator('#so-decline-text').fill(locale === 'ar' ? 'المندوب ما يوصل هالأسبوع' : 'No driver this week')
    await next(page)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'so-decline-confirm').dispatchEvent('click')
    await expectStep(page, 'result')
    await notExplained(page)
    await end(page, request, locale, 'sales-orders.declineOther', errors)
  })

  test(`sales-orders.shipFromList runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.shipFromList')
    await expectStep(page, 'ready')
    await rowMenuPick(page, '[data-tour="so-row-prepare"] [aria-haspopup]', L15[locale].ready)
    await expectStep(page, 'open')
    await notExplained(page)
    await rowLink(page, 'so-row-ready').click()
    await expectStep(page, 'number')
    await visibleTarget(page, 'so-ship-no').fill('SMSA-778812')
    await next(page)
    await expectStep(page, 'method')
    await visibleTarget(page, 'so-ship-method').click()
    await page.getByRole('option', { name: L15[locale].courier, exact: true }).click()
    await expectStep(page, 'carrier')
    await visibleTarget(page, 'so-ship-carrier').fill('SMSA')
    await shot(page, `sales-orders.shipFromList__${locale}__middle`)
    await next(page)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'so-ship-confirm').dispatchEvent('click')
    await expectStep(page, 'result')
    await notExplained(page)
    await end(page, request, locale, 'sales-orders.shipFromList', errors)
  })

  test(`sales-orders.deliverFromList runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.deliverFromList')
    await expectStep(page, 'menu')
    const id = (await visibleTarget(page, 'so-row-shipped').innerText()).match(/SO-\d{4}-\d{3}/)[0]
    await rowMenuPick(page, '[data-tour="so-row-shipped"] [aria-haspopup]', L15[locale].delivered)
    await expectStep(page, 'tab')
    await visibleTarget(page, 'so-tab-completed').click()
    await expectStep(page, 'result')
    await expect(page.locator('[data-slot="data-table"]:visible').first()).toContainText(id)
    await notExplained(page)
    await end(page, request, locale, 'sales-orders.deliverFromList', errors)
  })

  test(`sales-orders.print runs every step as Sales (${locale})`, async ({ page, request }) => {
    await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed ?? 0) + 1 } })
    const errors = await begin(page, request, locale, 'sales-orders.print')
    await expectStep(page, 'open')
    await rowLink(page, 'so-row-shipped').click()
    await reads(page, ['delivery'])
    await expectStep(page, 'print')
    await visibleTarget(page, 'so-print').click()
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    expect(await page.evaluate(() => window.__printed)).toBe(1)
    await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
    await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.['sales-orders.print']?.doneAt ?? null, { timeout: 15000 }).not.toBeNull()
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`sales-orders.itemLinks runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'sales-orders.itemLinks')
    await expectStep(page, 'open')
    await rowLink(page, 'so-row-new').click()
    await expectStep(page, 'menu')
    await rowMenuPick(page, '[data-tour="so-items"] [aria-haspopup]', L15[locale].batch)
    await expectStep(page, 'batch')
    await expect(page).toHaveURL(/\/stock\/batches\?q=B-/)
    await notExplained(page)
    await end(page, request, locale, 'sales-orders.itemLinks', errors)
  })
}
