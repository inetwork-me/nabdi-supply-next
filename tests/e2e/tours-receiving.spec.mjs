// v1.2 tours: Receiving › receive a delivery into batches (flow 11) and raise a return with a reason (flow 12), as
// Stock. AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

// Next by text, not role: while a modal overlay is open Radix marks the rest of the page (the tour card too) aria-hidden.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const progress = async (request, user, id) => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null
const close = async (page, locale) => {
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}
const USER = 'u-saad' // Stock

test.describe.configure({ mode: 'serial' })

for (const locale of LOCALES) {
  test(`receiving.receive runs every step as Stock (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'receiving.receive')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    const row = visibleTarget(page, 'rcv-row')
    const poId = (await row.textContent()).match(/PO-\d{4}-\d{3}/)[0]
    await shot(page, `receiving.receive__${locale}__first`)
    await row.click()

    await expectStep(page, 'how')
    await next(page)
    for (const key of ['received', 'batch', 'expiry', 'condition', 'receiver']) {
      await expectStep(page, key)
      if (key === 'condition') await shot(page, `receiving.receive__${locale}__middle`)
      await next(page)
    }
    await expectStep(page, 'summary')
    await next(page)

    await expectStep(page, 'confirm')
    await visibleTarget(page, 'rcv-confirm').click()
    await expectStep(page, 'confirmOk')
    await visibleTarget(page, 'rcv-confirm-ok').click()

    await expectStep(page, 'receipt')
    await expect(visibleTarget(page, 'rcv-receipt-row')).toContainText(poId)
    await shot(page, `receiving.receive__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, USER, 'receiving.receive'), { timeout: 15000 }).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`receiving.return runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'receiving.return')

    await expectStep(page, 'open')
    await shot(page, `receiving.return__${locale}__first`)
    // retried: a press right after the page loads can land before hydration
    await expect(async () => {
      await visibleTarget(page, 'rcv-new-return').click()
      await expect(card(page)).toHaveAttribute('data-tour-step', 'receipt', { timeout: 3000 })
    }).toPass({ timeout: 20000 })
    await visibleTarget(page, 'rcv-return-receipt').click()
    await pickFirstOption(page)
    await expectStep(page, 'line')
    await next(page)
    await expectStep(page, 'qty')
    await visibleTarget(page, 'rcv-return-qty').fill('1')
    await next(page)
    await expectStep(page, 'reason')
    await shot(page, `receiving.return__${locale}__middle`)
    await next(page)
    await expectStep(page, 'compensation')
    await next(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'rcv-return-send').click()

    await expectStep(page, 'sent')
    await expect(visibleTarget(page, 'rcv-return-row')).toContainText('RET-')
    await shot(page, `receiving.return__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, USER, 'receiving.return'), { timeout: 15000 }).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Sales does not see the receiving tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-majed')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row^="receiving."]')).toHaveCount(0)
  await resetData(request)
})

// v1.4 tours: save a receipt as a draft, read a receipt, cancel a return. As Stock.
const nextText = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
async function finishTour(page, request, locale, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get('/api/users/u-saad')).json()).tourProgress?.[id]?.doneAt ?? null, { timeout: 15000 }).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`receiving.draft runs every step as Stock (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-saad')
    await startFromHelp(page, locale, 'receiving.draft')
    await expectStep(page, 'open')
    await visibleTarget(page, 'rcv-row').click()
    await expectStep(page, 'received')
    await visibleTarget(page, 'rcv-line-received').locator('input').first().fill('5')
    await nextText(page)
    await expectStep(page, 'save')
    await visibleTarget(page, 'rcv-save-draft').click()
    await expectStep(page, 'saved')
    await notExplained(page)
    await expect(visibleTarget(page, 'rcv-row')).toContainText(locale === 'ar' ? 'فيه مسودة استلام' : 'Draft receipt saved')
    await shot(page, `receiving.draft__${locale}__last`)
    await nextText(page)
    await finishTour(page, request, locale, 'receiving.draft')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`receiving.receipts runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-saad')
    await startFromHelp(page, locale, 'receiving.receipts')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-receipts').click()
    await expectStep(page, 'row')
    await visibleTarget(page, 'rcv-receipt-row').click()
    for (const key of ['sheet', 'line', 'return']) {
      await expectStep(page, key)
      await notExplained(page)
      if (key === 'line') await shot(page, `receiving.receipts__${locale}__middle`)
      await nextText(page)
    }
    await finishTour(page, request, locale, 'receiving.receipts')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`receiving.cancelReturn runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-saad')
    await startFromHelp(page, locale, 'receiving.cancelReturn')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-returns').click()
    await expectStep(page, 'menu')
    await visibleTarget(page, 'rcv-return-menu').click()
    await expectStep(page, 'pick')
    await visibleTarget(page, 'rcv-cancel-return').click()
    await expectStep(page, 'confirm')
    await shot(page, `receiving.cancelReturn__${locale}__middle`)
    // the Next dev badge (bottom-left) can cover a dialog footer in Arabic
    await visibleTarget(page, 'rcv-cancel-return-confirm').click({ force: true })
    await expectStep(page, 'result')
    await notExplained(page)
    await nextText(page)
    await finishTour(page, request, locale, 'receiving.cancelReturn')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// v1.5 tours: every other receiving flow (docs/tours-inventory/receiving.md). As Stock.
const L15 = {
  ar: { filters: 'الفلاتر', show: 'اعرض النتائج', shipped: 'في الطريق', any: 'كل الفترات', discrepancy: 'فيه فرق', awaitingProvider: 'بانتظار المزوّد', viewPo: 'شوف أمر الشراء', viewBatches: 'شوف التشغيلات', short: 'ناقص', damaged: 'فيه تالف' },
  en: { filters: 'Filters', show: 'Show results', shipped: 'On the way', any: 'All time', discrepancy: 'Discrepancy', awaitingProvider: 'Awaiting provider', viewPo: 'View purchase order', viewBatches: 'View batches', short: 'Short', damaged: 'Damaged' },
}
const wide = (page) => (page.viewportSize()?.width ?? 1440) >= 1024

/** Pick a filter option: the Select from lg up, or inside the Filters sheet below lg. */
async function pickFilter(page, locale, id, option) {
  if (!wide(page)) await page.locator('[data-slot="filter-bar"]:visible button[aria-haspopup="dialog"]').click()
  await visibleTarget(page, id).click()
  await page.getByRole('option', { name: option, exact: true }).click()
  if (!wide(page)) {
    const sheet = page.getByRole('dialog', { name: L15[locale].filters })
    await sheet.getByRole('button', { name: L15[locale].show }).click()
    await expect(sheet).toHaveCount(0)
    // Focus goes back to the Filters button and opens its tooltip; a person moves on, the test moves focus away.
    await page.evaluate(() => document.activeElement?.blur())
  }
}

/** Open a row ⋯ menu and pick an item by its text (one tour step covers both). */
async function rowMenuPick(page, trigger, text) {
  await page.waitForTimeout(600)
  await page.locator(`${trigger}:visible`).first().click()
  await page.locator('[role=menuitem]:visible').filter({ hasText: text }).first().click()
}

/** Start a tour as Stock from Help. */
async function begin(page, request, locale, id) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, USER)
  await startFromHelp(page, locale, id)
  return errors
}

async function end(page, request, locale, id, errors) {
  await finishTour(page, request, locale, id)
  expect(errors).toEqual([])
  await resetData(request)
}

/** Receive form: lower the first line's received quantity by one and pick a condition. */
async function lowerFirstLine(page, locale, condition) {
  const input = visibleTarget(page, 'rcv-line-received').locator('input').first()
  const ordered = Number(await input.inputValue())
  await input.fill(String(Math.max(0, ordered - 1)))
  await nextText(page)
  await expectStep(page, 'condition')
  await visibleTarget(page, 'rcv-line-condition').locator('[role=combobox], button').first().click()
  await page.getByRole('option', { name: L15[locale][condition], exact: true }).click()
}

for (const locale of LOCALES) {
  test(`receiving.awaiting runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.awaiting')
    for (const key of ['kpis', 'row', 'tabs']) {
      await expectStep(page, key)
      await notExplained(page)
      if (key === 'row') await shot(page, `receiving.awaiting__${locale}__middle`)
      await nextText(page)
    }
    await end(page, request, locale, 'receiving.awaiting', errors)
  })

  test(`receiving.filter runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.filter')
    await expectStep(page, 'status')
    await pickFilter(page, locale, 'rcv-filter-status', L15[locale].shipped)
    await expectStep(page, 'rows')
    await expect(page).toHaveURL(/status=shipped/)
    await notExplained(page)
    await nextText(page)
    await expectStep(page, 'search')
    await page.locator('[data-slot="filter-bar"] input[type="search"]:visible').first().fill('PO-1448-125')
    await nextText(page)
    await expectStep(page, 'clear')
    await expect(page).toHaveURL(/q=PO-1448-125/)
    await shot(page, `receiving.filter__${locale}__last`)
    await nextText(page)
    await end(page, request, locale, 'receiving.filter', errors)
  })

  test(`receiving.filterReceipts runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.filterReceipts')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-receipts').click()
    await expectStep(page, 'period')
    await pickFilter(page, locale, 'rcv-filter-period', L15[locale].any)
    await expectStep(page, 'status')
    await pickFilter(page, locale, 'rcv-filter-status', L15[locale].discrepancy)
    await expectStep(page, 'rows')
    await notExplained(page)
    await expect(visibleTarget(page, 'rcv-receipt-row')).toContainText(L15[locale].discrepancy)
    await nextText(page)
    await expectStep(page, 'clear')
    await nextText(page)
    await end(page, request, locale, 'receiving.filterReceipts', errors)
  })

  test(`receiving.filterReturns runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.filterReturns')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-returns').click()
    await expectStep(page, 'status')
    await pickFilter(page, locale, 'rcv-filter-status', L15[locale].awaitingProvider)
    await expectStep(page, 'rows')
    await notExplained(page)
    await expect(visibleTarget(page, 'rcv-return-row')).toContainText(L15[locale].awaitingProvider)
    await nextText(page)
    await expectStep(page, 'clear')
    await nextText(page)
    await end(page, request, locale, 'receiving.filterReturns', errors)
  })

  test(`receiving.export runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.export')
    await expectStep(page, 'export')
    if (wide(page)) {
      const download = page.waitForEvent('download')
      await visibleTarget(page, 'rcv-export').click()
      expect((await download).suggestedFilename()).toBe('receiving-awaiting.csv')
    } else {
      // below lg the page top has no secondary action: the step is explained
      await expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(1, { timeout: 10000 })
      await nextText(page)
    }
    await expectStep(page, 'tabs')
    await nextText(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`receiving.viewPo runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.viewPo')
    await expectStep(page, 'menu')
    await rowMenuPick(page, '[data-tour="rcv-row"] [aria-haspopup]', L15[locale].viewPo)
    await expectStep(page, 'po')
    await expect(page).toHaveURL(/\/purchase-orders\/PO-/)
    await notExplained(page)
    await nextText(page)
    await expectStep(page, 'status')
    await nextText(page)
    await end(page, request, locale, 'receiving.viewPo', errors)
  })

  test(`receiving.contactProvider runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.contactProvider')
    await expectStep(page, 'menu')
    await page.waitForTimeout(600)
    await page.locator('[data-tour="rcv-row"] [aria-haspopup]:visible').first().click()
    await expectStep(page, 'contact')
    await notExplained(page)
    await shot(page, `receiving.contactProvider__${locale}__last`)
    await nextText(page)
    await end(page, request, locale, 'receiving.contactProvider', errors)
  })

  for (const [id, condition] of [['receiving.short', 'short'], ['receiving.damaged', 'damaged']]) {
    test(`${id} runs every step as Stock (${locale})`, async ({ page, request }) => {
      test.setTimeout(90000)
      const errors = await begin(page, request, locale, id)
      await expectStep(page, 'open')
      await visibleTarget(page, 'rcv-row').click()
      await expectStep(page, 'received')
      await lowerFirstLine(page, locale, condition)
      await expectStep(page, 'alert')
      await notExplained(page)
      await shot(page, `${id}__${locale}__middle`)
      await nextText(page)
      await expectStep(page, 'openReturn')
      await notExplained(page)
      await nextText(page)
      if (condition === 'short') {
        await expectStep(page, 'summary')
        await nextText(page)
      }
      await expectStep(page, 'confirm')
      await visibleTarget(page, 'rcv-confirm').click()
      await expectStep(page, 'confirmOk')
      await visibleTarget(page, 'rcv-confirm-ok').click()
      if (condition === 'short') {
        await expectStep(page, 'receipt')
        await expect(visibleTarget(page, 'rcv-receipt-row')).toContainText(L15[locale].discrepancy)
      } else {
        await expectStep(page, 'returns')
        await visibleTarget(page, 'rcv-tab-returns').click()
        await expectStep(page, 'ret')
        await expect(visibleTarget(page, 'rcv-return-row')).toContainText(L15[locale].awaitingProvider)
      }
      await notExplained(page)
      await nextText(page)
      await end(page, request, locale, id, errors)
    })
  }

  test(`receiving.returnFromReceipt runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.returnFromReceipt')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-receipts').click()
    await expectStep(page, 'row')
    await visibleTarget(page, 'rcv-receipt-row').click()
    await expectStep(page, 'return')
    await visibleTarget(page, 'rcv-receipt-return').click()
    await expectStep(page, 'line')
    await nextText(page)
    await expectStep(page, 'qty')
    await visibleTarget(page, 'rcv-return-qty').fill('1')
    await nextText(page)
    await expectStep(page, 'reason')
    await nextText(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'rcv-return-send').click()
    await expectStep(page, 'sent')
    await expect(visibleTarget(page, 'rcv-return-row')).toContainText('RET-')
    await notExplained(page)
    await nextText(page)
    await end(page, request, locale, 'receiving.returnFromReceipt', errors)
  })

  test(`receiving.receiptBatches runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.receiptBatches')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-receipts').click()
    await expectStep(page, 'menu')
    await rowMenuPick(page, '[data-tour="rcv-receipt-row"] [aria-haspopup]', L15[locale].viewBatches)
    await expectStep(page, 'batches')
    await expect(page).toHaveURL(/\/stock\/batches\?q=GRN-/)
    await notExplained(page)
    await nextText(page)
    await end(page, request, locale, 'receiving.receiptBatches', errors)
  })

  test(`receiving.returns runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'receiving.returns')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-returns').click()
    await expectStep(page, 'kpis')
    await nextText(page)
    await expectStep(page, 'row')
    await visibleTarget(page, 'rcv-return-row').click()
    await expectStep(page, 'sheet')
    await notExplained(page)
    await shot(page, `receiving.returns__${locale}__middle`)
    await nextText(page)
    await expectStep(page, 'receipt')
    await visibleTarget(page, 'rcv-return-view-receipt').dispatchEvent('click')
    await expectStep(page, 'grn')
    await expect(page).toHaveURL(/\/receiving\/receipts\?grn=GRN-/)
    await notExplained(page)
    await nextText(page)
    await end(page, request, locale, 'receiving.returns', errors)
  })
}
