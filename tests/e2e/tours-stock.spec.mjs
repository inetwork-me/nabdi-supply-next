// v1.2 tours: Stock › add a batch (flow 2) and write off a near-expiry batch (flow 3), as Stock, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial', timeout: 120000 })

// The card sits outside a modal sheet (aria-modal), so role queries cannot see it there: press Next by its text.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

const STOCK_USER = 'u-saad'
const NEXT_MONTH = { ar: 'الشهر الجاي', en: 'Next month' }
const CONFIRM_DATE = { ar: 'أكّد التاريخ', en: 'Confirm date' }

/** Pick a day a few months ahead in the open Date Picker (popover ≥ lg, bottom sheet below). */
async function pickFutureDate(page, locale) {
  const nextMonth = page.getByRole('button', { name: NEXT_MONTH[locale] }).filter({ visible: true }).first()
  for (let i = 0; i < 4; i++) await nextMonth.click()
  await page.locator('[role=grid] button[data-iso]:not([aria-disabled=true]):visible').nth(14).click()
  const confirm = page.getByRole('button', { name: CONFIRM_DATE[locale] }).filter({ visible: true })
  if (await confirm.count()) await confirm.first().click()
}

const progressDone = (request, user, id) =>
  expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()

async function finish(page, request, locale, id) {
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await progressDone(request, STOCK_USER, id)
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`stock.addBatch runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, STOCK_USER)
    await startFromHelp(page, locale, 'stock.addBatch')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `stock.addBatch__${locale}__first`)
    await visibleTarget(page, 'stock-add-batch').click()

    await expectStep(page, 'product')
    await visibleTarget(page, 'stock-batch-product').click()
    await pickFirstOption(page)

    await expectStep(page, 'batchNo')
    await visibleTarget(page, 'stock-batch-no').fill('B-2701-7777')
    await next(page)
    await expectStep(page, 'branch')
    await next(page)
    await expectStep(page, 'qty')
    await visibleTarget(page, 'stock-batch-qty').fill('40')
    await next(page)
    await expectStep(page, 'cost')
    await shot(page, `stock.addBatch__${locale}__middle`)
    await visibleTarget(page, 'stock-batch-cost').fill('10')
    await next(page)
    await expectStep(page, 'price')
    await visibleTarget(page, 'stock-batch-price').fill('14')
    await next(page)

    await expectStep(page, 'expiry')
    await visibleTarget(page, 'stock-batch-expiry').click()
    await expect(page.locator('[data-tour-card="pill"]')).toBeVisible()
    await pickFutureDate(page, locale)

    await expectStep(page, 'save')
    await visibleTarget(page, 'stock-batch-save').click()
    await expectStep(page, 'movements')
    await visibleTarget(page, 'stock-tab-movements').click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'stock-movements-table')).toContainText('B-2701-7777')
    await shot(page, `stock.addBatch__${locale}__last`)
    await finish(page, request, locale, 'stock.addBatch')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`stock.writeOff runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, STOCK_USER)
    await startFromHelp(page, locale, 'stock.writeOff')

    await expectStep(page, 'tab')
    await shot(page, `stock.writeOff__${locale}__first`)
    await visibleTarget(page, 'stock-tab-near-expiry').click()
    await expectStep(page, 'pill')
    await visibleTarget(page, 'stock-expiry-pill-near').click()
    await expectStep(page, 'menu')
    // the card takes focus when a step starts; a menu opened in that same instant would close again (a person is slower)
    await page.waitForTimeout(600)
    await page.locator('[data-tour="stock-expiry-row"] [aria-haspopup]:visible').first().click()
    // the menu is open: the tour steps aside until the dialog opens
    await expect(page.locator('[data-tour-card="pill"]')).toBeVisible()
    await page.locator('[role=menuitem]:visible').filter({ hasText: locale === 'ar' ? 'سجّل إتلاف' : 'Record write-off' }).first().click()

    await expectStep(page, 'batch')
    const batch = (await visibleTarget(page, 'stock-writeoff-batch').innerText()).match(/B-\d{4}-\d{4}/)?.[0]
    expect(batch).toBeTruthy()
    await next(page)
    await expectStep(page, 'qty')
    await shot(page, `stock.writeOff__${locale}__middle`)
    await visibleTarget(page, 'stock-writeoff-qty').fill('5')
    await next(page)
    await expectStep(page, 'reason')
    await next(page)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'stock-writeoff-confirm').click()

    await expectStep(page, 'movements')
    await visibleTarget(page, 'stock-tab-movements').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'stock-movements-table')).toContainText(batch)
    await shot(page, `stock.writeOff__${locale}__last`)
    await finish(page, request, locale, 'stock.writeOff')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Accountant does not see the stock tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-nouf')
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('[data-tour-row="stock.addBatch"]')).toHaveCount(0)
  await expect(page.locator('[data-tour-row="stock.writeOff"]')).toHaveCount(0)
  await resetData(request)
})
