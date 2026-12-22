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
    // The filter pill just changed the URL: on a slow dev compile the rows re-render a moment later and close a menu
    // opened in between. Open it again until the item can be picked, as a person would.
    await expect(async () => {
      if (!(await page.locator('[role=menuitem]:visible').count())) await page.locator('[data-tour="stock-expiry-row"] [aria-haspopup]:visible').first().click()
      // the menu is open: the tour steps aside until the dialog opens
      await expect(page.locator('[data-tour-card="pill"]')).toBeVisible({ timeout: 2000 })
      await page.locator('[role=menuitem]:visible').filter({ hasText: locale === 'ar' ? 'سجّل إتلاف' : 'Record write-off' }).first().click({ timeout: 2000 })
    }).toPass({ timeout: 30000 })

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

// ─── v1.4: one tour per Stock flow ───────────────────────────────────────────────────────────────────────────────────
const EXPLAINED = /شرحناها لك بس|only explained/
const L14 = {
  ar: { writeOff: 'إتلاف', openRef: 'افتح المرجع', filters: 'الفلاتر', show: 'اعرض النتائج', added: 'أضفنا المنتج' },
  en: { writeOff: 'Write-off', openRef: 'Open reference', filters: 'Filters', show: 'Show results', added: 'Product added' },
}

/** The done card (full run: no «only explained» note), then close it. */
async function expectDone(page, request, locale, id, { partial = false } = {}) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  if (partial) await expect(card(page)).toContainText(EXPLAINED)
  else await expect(card(page)).not.toContainText(EXPLAINED)
  await progressDone(request, STOCK_USER, id)
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

/** New product / Upload Excel: the page button from lg up, ⋯ «More options» + its item below. */
async function openFromPageTop(page, button, menuItem, opened) {
  // the card takes focus when a step starts; a menu opened in that same instant would close again (a person is slower)
  await page.waitForTimeout(600)
  const target = page.locator(`[data-tour="${button}"]:visible, [data-tour="stock-more"]:visible`).first()
  const viaMenu = (await target.getAttribute('data-tour')) === 'stock-more'
  const item = page.locator(`[data-tour="${menuItem}"]:visible`)
  const shown = page.locator(opened)
  // Right after the tour opens /stock the page may not be hydrated yet, and a menu opened in the same instant the card
  // takes focus can close again: press again until the sheet / dialog shows.
  await expect(async () => {
    if (await shown.count()) return
    if (!viaMenu || !(await item.count())) await target.click()
    if (viaMenu) {
      await expect(item).toBeVisible({ timeout: 2000 })
      await item.click({ timeout: 2000 })
    }
    await expect(shown).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20000 })
}

const IMPORT_CSV = [
  'كود المنتج,رقم التشغيلة,الفرع,الكمية,تكلفة الوحدة,سعر البيع,تاريخ الانتهاء',
  'NS-GLV-M100,B-2701-0611,فرع النخيل,60,18.5,24,1449/03/15',
  'NS-GLV-M100,B-2701-0612,فرع النخيل,30,18.5,24,1449/04/20',
].join('\r\n')

for (const locale of LOCALES) {
  test(`stock.newProduct runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, STOCK_USER)
    await startFromHelp(page, locale, 'stock.newProduct')

    await expectStep(page, 'open')
    await shot(page, `stock.newProduct__${locale}__first`)
    await openFromPageTop(page, 'stock-new-product', 'stock-menu-new-product', '[data-tour="stock-product-name-ar"]:visible')
    await expectStep(page, 'nameAr')
    await visibleTarget(page, 'stock-product-name-ar').fill('قفازات جولة')
    await next(page)
    await expectStep(page, 'nameEn')
    await visibleTarget(page, 'stock-product-name-en').fill('Tour gloves')
    await next(page)
    await expectStep(page, 'category')
    await visibleTarget(page, 'stock-product-category').click()
    await pickFirstOption(page)
    await expectStep(page, 'code')
    await visibleTarget(page, 'stock-product-code').fill('NS-TOUR-0001')
    await next(page)
    await expectStep(page, 'packing')
    await shot(page, `stock.newProduct__${locale}__middle`)
    await page.locator('#ps-unit:visible').click()
    await pickFirstOption(page)
    await page.locator('#ps-pack:visible').fill('10')
    await page.locator('#ps-carton:visible').fill('20')
    await next(page)
    await expectStep(page, 'reorder')
    await page.locator('#ps-lead:visible').fill('7')
    await page.locator('#ps-reorder:visible').fill('30')
    await next(page)
    await expectStep(page, 'save')
    await shot(page, `stock.newProduct__${locale}__last`)
    await visibleTarget(page, 'stock-product-save').click()
    await expect(page.getByText(L14[locale].added).first()).toBeVisible()
    await expectDone(page, request, locale, 'stock.newProduct')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`stock.editProduct runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, STOCK_USER)
    await startFromHelp(page, locale, 'stock.editProduct')

    await expectStep(page, 'row')
    await shot(page, `stock.editProduct__${locale}__first`)
    // The row opens the product with a client-side push: right after the tour opens /stock the page may not be
    // hydrated yet, so press again until the product page shows (the first press already finishes the step).
    await expect(async () => {
      if (!/\/stock\/products\//.test(page.url())) await page.locator('[data-tour="stock-product-row"]:visible').first().click()
      await expect(page).toHaveURL(/\/stock\/products\//, { timeout: 2000 })
    }).toPass({ timeout: 20000 })
    await expectStep(page, 'edit')
    await visibleTarget(page, 'stock-edit-product').click()
    await expectStep(page, 'name')
    await expect(visibleTarget(page, 'stock-product-name-en')).not.toHaveValue('')
    await next(page)
    await expectStep(page, 'reorder')
    await shot(page, `stock.editProduct__${locale}__middle`)
    await visibleTarget(page, 'stock-product-reorder-point').fill('4321')
    await next(page)
    await expectStep(page, 'save')
    // Some demo products have no supplier lead time yet: the sheet asks for it on save, as it would a person.
    const lead = page.locator('#ps-lead:visible')
    if (!(await lead.inputValue())) await lead.fill('7')
    await visibleTarget(page, 'stock-product-save').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'stock-product-assistant')).toContainText('4,321')
    await shot(page, `stock.editProduct__${locale}__last`)
    await next(page)
    await expectDone(page, request, locale, 'stock.editProduct')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`stock.importExcel runs every step with a file as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, STOCK_USER)
    await startFromHelp(page, locale, 'stock.importExcel')

    await expectStep(page, 'open')
    await shot(page, `stock.importExcel__${locale}__first`)
    await openFromPageTop(page, 'stock-upload-excel', 'stock-menu-upload', '[data-tour="stock-import-template"]:visible')
    await expectStep(page, 'template')
    await next(page)
    await expectStep(page, 'file')
    // The tour can't pick a file for the user: the test does what the person does in the OS file picker.
    await page.locator('[data-tour="stock-import-drop"]:visible input[type="file"]').setInputFiles({
      name: 'tour-import.csv', mimeType: 'text/csv', buffer: Buffer.from(`\uFEFF${IMPORT_CSV}`),
    })
    await expect(visibleTarget(page, 'stock-import-summary')).toBeVisible()
    await next(page)
    await expectStep(page, 'check')
    await shot(page, `stock.importExcel__${locale}__middle`)
    await next(page)
    await expectStep(page, 'import')
    await visibleTarget(page, 'stock-import-submit').click()
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/stock\/movements/)
    await expect(visibleTarget(page, 'stock-movements-table')).toContainText('B-2701-0611')
    await shot(page, `stock.importExcel__${locale}__last`)
    await next(page)
    await expectDone(page, request, locale, 'stock.importExcel')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`stock.movements runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, STOCK_USER)
    await startFromHelp(page, locale, 'stock.movements')

    await expectStep(page, 'tab')
    await shot(page, `stock.movements__${locale}__first`)
    await visibleTarget(page, 'stock-tab-movements').click()
    await expectStep(page, 'type')
    const inline = (page.viewportSize()?.width ?? 1440) >= 1024
    if (!inline) await page.locator('[data-slot="filter-bar"]:visible button[aria-haspopup="dialog"]').click()
    await visibleTarget(page, 'stock-movements-type').click()
    await page.getByRole('option', { name: L14[locale].writeOff, exact: true }).click()
    if (!inline) {
      const sheet = page.getByRole('dialog', { name: L14[locale].filters })
      await sheet.getByRole('button', { name: L14[locale].show }).click()
      await expect(sheet).toHaveCount(0)
      // Focus goes back to the Filters button and opens its tooltip (an overlay: the tour waits as a pill). A person
      // moves on; the test moves focus away.
      await page.evaluate(() => document.activeElement?.blur())
    }
    await expectStep(page, 'table')
    await expect(page).toHaveURL(/type=write-off/)
    await next(page)
    await expectStep(page, 'menu')
    await page.waitForTimeout(600)
    await page.locator('[data-tour="stock-doc-row"] [aria-haspopup]:visible').first().click()
    await expect(page.locator('[data-tour-card="pill"]')).toBeVisible()
    await page.locator('[role=menuitem]:visible').filter({ hasText: L14[locale].openRef }).first().click()
    await expectStep(page, 'doc')
    await expect(visibleTarget(page, 'stock-doc-body')).toContainText(L14[locale].writeOff)
    await shot(page, `stock.movements__${locale}__middle`)
    await next(page)
    await expectStep(page, 'close')
    await shot(page, `stock.movements__${locale}__last`)
    // In Arabic the footer's «سكّر» sits bottom-left, under the Next.js dev-tools badge when run against `next dev`
    // (a forced mouse click would land on the badge, outside the sheet): press it from the keyboard instead.
    await visibleTarget(page, 'stock-doc-close').focus()
    await page.keyboard.press('Enter')
    await expectDone(page, request, locale, 'stock.movements')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('stock.importExcel without a file explains the check and import steps (full card with Next beside the dialog) and ends on Movements', async ({ page, request }) => {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, STOCK_USER)
  await startFromHelp(page, 'ar', 'stock.importExcel')
  await expectStep(page, 'open')
  await openFromPageTop(page, 'stock-upload-excel', 'stock-menu-upload', '[data-tour="stock-import-template"]:visible')
  await expectStep(page, 'template')
  await next(page)
  await expectStep(page, 'file')
  await next(page)
  // v1.4 engine: the target isn't there while the dialog is open → a full explained card (not the «ننتظرك» pill), with Next.
  for (const key of ['check', 'import']) {
    await expectStep(page, key)
    await expect(card(page)).not.toHaveAttribute('data-tour-card', 'pill')
    await expect(card(page).locator('[data-tour-explain]')).toBeVisible()
    await expect(page.locator('[data-tour="stock-import-template"]:visible')).toBeVisible() // the dialog is still open
    // In Arabic the card sits in the bottom-left corner, under the Next.js dev badge (dev only): click the button itself.
    await card(page).locator('button').filter({ hasText: /^(التالي|Next)$/ }).dispatchEvent('click')
  }
  await expectStep(page, 'result')
  await expect(page).toHaveURL(/\/stock\/movements/)
  await next(page)
  await expectDone(page, request, 'ar', 'stock.importExcel', { partial: true })
  expect(errors).toEqual([])
  await resetData(request)
})

test('Accountant does not see the v1.4 stock tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-nouf')
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  for (const id of ['stock.newProduct', 'stock.editProduct', 'stock.importExcel', 'stock.movements']) {
    await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  }
  await resetData(request)
})
