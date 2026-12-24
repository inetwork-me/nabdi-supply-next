// v1.2 tours: Invoices › record a payment (flow 18a), pay a purchase invoice (18b), send an invoice (19). As Accountant,
// AR + EN, 1440 + 768. Flow 20 (issue a credit) is dropped: there's no credit-note feature.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

const USER = ROLE_USER['role-accountant']
/** Next / Finish by text: while a Radix dialog is open the card sits under aria-hidden (hideOthers), so no role query. */
const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const progressDone = async (request, id) => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null

async function finish(page, request, locale, id) {
  await nextAny(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(() => progressDone(request, id)).not.toBeNull()
  await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
  await expect(card(page)).toHaveCount(0)
}

/** Open the first highlighted unpaid invoice (its row link). */
async function openRow(page) {
  await expectStep(page, 'open')
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
}

for (const locale of LOCALES) {
  test(`invoices.record runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'invoices.record')
    await openRow(page)
    await shot(page, `invoices.record__${locale}__first`)
    await visibleTarget(page, 'inv-row-open').locator('a').first().click()
    await expectStep(page, 'record')
    await visibleTarget(page, 'inv-record').click()
    await expectStep(page, 'amount')
    await expect(visibleTarget(page, 'inv-record-amount')).not.toHaveValue('')
    await nextAny(page)
    await expectStep(page, 'method')
    await shot(page, `invoices.record__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'date')
    await nextAny(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'inv-record-submit').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'inv-payment')).toBeVisible()
    await shot(page, `invoices.record__${locale}__last`)
    await finish(page, request, locale, 'invoices.record')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`invoices.pay runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'invoices.pay')
    await openRow(page)
    await shot(page, `invoices.pay__${locale}__first`)
    await visibleTarget(page, 'inv-row-open').locator('a').first().click()
    await expectStep(page, 'pay')
    await visibleTarget(page, 'inv-pay').click()
    await expectStep(page, 'method')
    await shot(page, `invoices.pay__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'amount')
    await nextAny(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'inv-pay-submit').click()
    await expectStep(page, 'result')
    await shot(page, `invoices.pay__${locale}__last`)
    await finish(page, request, locale, 'invoices.pay')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`invoices.send runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'invoices.send')
    await openRow(page)
    await shot(page, `invoices.send__${locale}__first`)
    await visibleTarget(page, 'inv-row-open').locator('a').first().click()
    await expectStep(page, 'send')
    await visibleTarget(page, 'inv-send').click()
    await expectStep(page, 'channels')
    await shot(page, `invoices.send__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'message')
    await nextAny(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'inv-send-submit').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'inv-sent')).toBeVisible()
    await shot(page, `invoices.send__${locale}__last`)
    await finish(page, request, locale, 'invoices.send')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Purchasing does not see the invoice tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-purchasing'])
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour="help-tours-card"]')).toBeVisible()
  for (const id of ['invoices.record', 'invoices.pay', 'invoices.send', 'invoices.remind', 'invoices.quickRecord']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})

// v1.4: one tour per flow — remind a buyer to pay, record a payment from the page top (then Payments).
for (const locale of LOCALES) {
  test(`invoices.remind runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'invoices.remind')
    await openRow(page)
    await shot(page, `invoices.remind__${locale}__first`)
    await visibleTarget(page, 'inv-row-open').locator('a').first().click()
    await expectStep(page, 'balance')
    await nextAny(page)
    await expectStep(page, 'remind')
    await visibleTarget(page, 'inv-remind').click()
    await expectStep(page, 'message')
    await expect(visibleTarget(page, 'inv-send-message')).not.toHaveValue('')
    await shot(page, `invoices.remind__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'channels')
    await nextAny(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'inv-send-submit').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'inv-sent')).toBeVisible()
    await shot(page, `invoices.remind__${locale}__last`)
    await finish(page, request, locale, 'invoices.remind')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`invoices.quickRecord runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'invoices.quickRecord')
    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `invoices.quickRecord__${locale}__first`)
    await visibleTarget(page, 'inv-record-top').click()
    await expectStep(page, 'invoice')
    await expect(visibleTarget(page, 'inv-record-invoice')).toBeVisible()
    await nextAny(page)
    await expectStep(page, 'amount')
    await expect(visibleTarget(page, 'inv-record-amount')).not.toHaveValue('')
    await nextAny(page)
    await expectStep(page, 'method')
    await shot(page, `invoices.quickRecord__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'inv-record-submit').click()
    await expectStep(page, 'payments')
    await visibleTarget(page, 'inv-tab-payments').click()
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/invoices\/payments/)
    await expect(visibleTarget(page, 'inv-row-payment')).toBeVisible()
    await shot(page, `invoices.quickRecord__${locale}__last`)
    await finish(page, request, locale, 'invoices.quickRecord')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// ─── v1.5: a tour for every invoices flow (docs/tours-inventory/invoices.md). As Accountant. ───────────────────────
const IL = {
  ar: { filters: /^الفلاتر/, show: 'اعرض النتائج', status: ['الحالة', 'متأخرة'], period: ['الفترة', 'هالسنة'], branch: ['كل الفروع', 'فرع النخيل'], dir: ['الحالة', 'الداخل بس'], query: 'الشفاء' },
  en: { filters: /^Filters/, show: 'Show results', status: ['Status', 'Overdue'], period: ['Period', 'This year'], branch: ['All branches', 'Al Nakheel branch'], dir: ['Status', 'In only'], query: 'Shifa' },
}
const wideInv = (page) => (page.viewportSize()?.width ?? 1440) >= 1024
const noExplain = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
const stepOk = async (page, key) => {
  await expectStep(page, key)
  await noExplain(page)
}
const nextBtn = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

async function pickInv(page, locale, [name, option]) {
  if (!wideInv(page)) {
    const sheet = page.getByRole('dialog', { name: locale === 'ar' ? 'الفلاتر' : 'Filters' })
    if (!(await sheet.count())) await page.locator('[data-slot=filter-bar]:visible').getByRole('button', { name: IL[locale].filters }).click()
    await expect(sheet).toBeVisible()
  }
  await page.getByRole('combobox', { name, exact: true }).locator('visible=true').first().click()
  await page.getByRole('option', { name: option, exact: true }).click()
}
async function closeInvSheet(page, locale) {
  if (wideInv(page)) return
  const sheet = page.getByRole('dialog', { name: locale === 'ar' ? 'الفلاتر' : 'Filters' })
  // The route change after a pick can re-render the bar: wait for the sheet to settle open, then close it.
  await page.waitForTimeout(300)
  if (await sheet.count()) await sheet.getByRole('button', { name: IL[locale].show }).click()
  await expect(sheet).toHaveCount(0)
}
const openRowMenu = (page) => page.locator('[data-tour="inv-row-open"]:visible button[aria-haspopup]').first().click()

function invTour(id, body) {
  for (const locale of LOCALES) {
    test(`${id} runs every step (${locale})`, async ({ page, request }) => {
      const errors = trackErrors(page)
      await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed ?? 0) + 1 } })
      await resetData(request)
      await asUser(request, USER)
      await startFromHelp(page, locale, id)
      await body(page, locale)
      await expect(card(page)).toHaveAttribute('data-tour-card', 'done'), { timeout: 15000 }
      await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
      await expect.poll(() => progressDone(request, id)).not.toBeNull()
      await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
      await expect(card(page)).toHaveCount(0)
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}

invTour('invoices.sales', async (page) => {
  await stepOk(page, 'kpis')
  await nextBtn(page)
  await stepOk(page, 'table')
  await nextBtn(page)
  await stepOk(page, 'row')
  await nextBtn(page)
})

invTour('invoices.purchases', async (page) => {
  await stepOk(page, 'tab')
  await visibleTarget(page, 'inv-tab-purchases').click()
  await stepOk(page, 'owe')
  await nextBtn(page)
  await stepOk(page, 'table')
  await expect(page).toHaveURL(/\/invoices\/purchases/)
  await nextBtn(page)
})

invTour('invoices.payments', async (page, locale) => {
  await stepOk(page, 'tab')
  await visibleTarget(page, 'inv-tab-payments').click()
  await stepOk(page, 'direction')
  await pickInv(page, locale, IL[locale].dir)
  await closeInvSheet(page, locale)
  await stepOk(page, 'table')
  await expect(page).toHaveURL(/status=in/)
  await nextBtn(page)
  await stepOk(page, 'open')
  await visibleTarget(page, 'inv-row-payment').locator('a').first().click()
  await stepOk(page, 'invoice')
  await nextBtn(page)
})

invTour('invoices.filter', async (page, locale) => {
  await stepOk(page, 'status')
  await pickInv(page, locale, IL[locale].status)
  await expectStep(page, 'period')
  await pickInv(page, locale, IL[locale].period)
  await expectStep(page, 'branch')
  await pickInv(page, locale, IL[locale].branch)
  await closeInvSheet(page, locale)
  await stepOk(page, 'results')
  await nextBtn(page)
  if (wideInv(page)) {
    await expectStep(page, 'reset')
    await page.locator('[data-slot=filter-bar]:visible > div:first-child > div:first-child > button:last-child').click()
    await expect(page).not.toHaveURL(/status=/)
  }
})

invTour('invoices.search', async (page, locale) => {
  await stepOk(page, 'search')
  await page.locator('[data-slot=filter-bar] input[type=search]:visible').first().fill(IL[locale].query)
  await expect(page).toHaveURL(/[?&]q=/)
  await nextBtn(page)
  await stepOk(page, 'results')
  await nextBtn(page)
})

invTour('invoices.export', async (page, locale) => {
  await stepOk(page, 'period')
  await pickInv(page, locale, IL[locale].period)
  await closeInvSheet(page, locale)
  await expectStep(page, 'export')
  if (wideInv(page)) {
    const download = page.waitForEvent('download')
    await visibleTarget(page, 'inv-export').click()
    expect((await download).suggestedFilename()).toMatch(/\.csv$/)
  } else await nextBtn(page) // below 1024 the page top drops Export: the step says so (missing copy)
})

invTour('invoices.recordFromRow', async (page) => {
  await stepOk(page, 'menu')
  await openRowMenu(page)
  await stepOk(page, 'record')
  await visibleTarget(page, 'inv-row-record').click()
  await stepOk(page, 'amount')
  await expect(visibleTarget(page, 'inv-record-amount')).not.toHaveValue('')
  await nextBtn(page)
  await stepOk(page, 'method')
  await nextBtn(page)
  await stepOk(page, 'submit')
  await visibleTarget(page, 'inv-record-submit').click()
  await stepOk(page, 'result')
  await nextBtn(page)
})

invTour('invoices.sendFromRow', async (page) => {
  await stepOk(page, 'menu')
  await openRowMenu(page)
  await stepOk(page, 'send')
  await visibleTarget(page, 'inv-row-send').click()
  await stepOk(page, 'channels')
  await nextBtn(page)
  await stepOk(page, 'submit')
  await visibleTarget(page, 'inv-send-submit').click()
  await stepOk(page, 'result')
  await nextBtn(page)
})

invTour('invoices.payMada', async (page) => {
  await stepOk(page, 'open')
  await visibleTarget(page, 'inv-row-open').locator('a').first().click()
  await stepOk(page, 'pay')
  await visibleTarget(page, 'inv-pay').click()
  await stepOk(page, 'mada')
  await visibleTarget(page, 'inv-pay-mada').click()
  await stepOk(page, 'amount')
  await nextBtn(page)
  await stepOk(page, 'submit')
  await visibleTarget(page, 'inv-pay-submit').click()
  await stepOk(page, 'result')
  await nextBtn(page)
})

invTour('invoices.payFromRow', async (page) => {
  await stepOk(page, 'menu')
  await openRowMenu(page)
  await stepOk(page, 'pay')
  await visibleTarget(page, 'inv-row-pay').click()
  await stepOk(page, 'method')
  await nextBtn(page)
  await stepOk(page, 'submit')
  await visibleTarget(page, 'inv-pay-submit').click()
  await stepOk(page, 'result')
  await nextBtn(page)
})

invTour('invoices.pdf', async (page) => {
  await stepOk(page, 'menu')
  await openRowMenu(page)
  await stepOk(page, 'pdf')
  await visibleTarget(page, 'inv-row-pdf').click()
  await stepOk(page, 'print')
  await expect.poll(() => page.evaluate(() => window.__printed ?? 0)).toBeGreaterThan(0)
  await nextBtn(page)
})

invTour('invoices.viewPo', async (page) => {
  await stepOk(page, 'menu')
  await openRowMenu(page)
  await stepOk(page, 'po')
  await visibleTarget(page, 'inv-row-po').click()
  await expect(page).toHaveURL(/\/purchase-orders\//)
})

invTour('invoices.detail', async (page) => {
  await stepOk(page, 'open')
  await visibleTarget(page, 'inv-row-open').locator('a').first().click()
  for (const key of ['parties', 'lines', 'payment', 'sent']) {
    await stepOk(page, key)
    await nextBtn(page)
  }
})
