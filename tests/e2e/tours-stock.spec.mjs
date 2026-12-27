// v1.2 tours: Stock › add a batch (flow 2) and write off a near-expiry batch (flow 3), as Stock, AR + EN, 1440 + 768.
import path from 'node:path'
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
    // v1.6: the image step (read-only, Next): attach the picture, wait for its preview, then Next.
    await expectStep(page, 'image')
    await page.locator('[data-tour="stock-product-image"] input[type="file"]').setInputFiles(path.resolve('tests/fixtures/product.png'))
    await expect(page.locator('[data-tour="stock-product-image"] [data-slot="image-preview"]')).toBeVisible()
    await next(page)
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
    // v1.6: the image group (current image kept).
    await expectStep(page, 'image')
    await expect(visibleTarget(page, 'stock-product-image').locator('[data-slot="image-preview"]')).toBeVisible()
    await next(page)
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

// ─── v1.5: a tour for every Stock flow ───────────────────────────────────────────────────────────────────────────────
const SALES_USER = 'u-majed'
const BUYER_USER = 'u-fahad-d'
const L15 = {
  ar: {
    filters: 'الفلاتر', show: 'اعرض النتائج', protection: 'وقاية', expired: 'منتهية', within30: 'خلال 30 يوم', allTime: 'كل الفترات',
    received: 'استلام', addBatch: 'أضف تشغيلة', list: 'اعرضها بالسوق', writeOff: 'سجّل إتلاف', openRef: 'افتح المرجع', search: 'قفاز',
  },
  en: {
    filters: 'Filters', show: 'Show results', protection: 'Protection', expired: 'Expired', within30: 'Within 30 days', allTime: 'All time',
    received: 'Received', addBatch: 'Add batch', list: 'List on the market', writeOff: 'Record write-off', openRef: 'Open reference', search: 'glove',
  },
}
const wide = (page) => (page.viewportSize()?.width ?? 1440) >= 1024

/** Pick a Filter Bar Select option: inline from lg up, in the Filters sheet below it (then Show results). */
async function pickFilter(page, locale, tour, option) {
  await page.waitForTimeout(600)
  if (!wide(page)) await page.locator('[data-slot="filter-bar"]:visible button[aria-haspopup="dialog"]').first().click()
  await visibleTarget(page, tour).click()
  await page.getByRole('option', { name: option, exact: true }).click()
  if (!wide(page)) {
    const sheet = page.getByRole('dialog', { name: L15[locale].filters })
    await sheet.getByRole('button', { name: L15[locale].show }).click()
    await expect(sheet).toHaveCount(0)
    await page.evaluate(() => document.activeElement?.blur())
  }
}

/** Open a row ⋯ menu and pick an item; again until it sticks (a fresh render can close a menu opened in between). */
async function menuItem(page, trigger, text) {
  await page.waitForTimeout(600)
  await expect(async () => {
    if (!(await page.locator('[role=menuitem]:visible').count())) await page.locator(`${trigger}:visible`).first().click()
    await page.locator('[role=menuitem]:visible').filter({ hasText: text }).first().click({ timeout: 2000 })
  }).toPass({ timeout: 30000 })
}

/** Press a row link (client push) until the page changes: the first press may land before hydration. */
async function openRow(page, tour, url) {
  await expect(async () => {
    if (!url.test(page.url())) await page.locator(`[data-tour="${tour}"]:visible`).first().click()
    await expect(page).toHaveURL(url, { timeout: 5000 })
  }).toPass({ timeout: 60000 }) // a page's first dev compile can take a while
}

const searchField = (page) => page.locator('[data-slot="filter-bar"] input:visible').first()

async function done15(page, request, locale, user, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(EXPLAINED)
  // the first save after a dev compile can take a moment
  await expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null, { timeout: 20000 }).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

/** Run one v1.5 tour from Help as `user`, then `steps(page, locale)`, then expect the full done card. */
function tour15(id, user, steps, { onlyWide = false } = {}) {
  for (const locale of LOCALES) {
    test(`${id} runs every step (${locale})`, async ({ page, request }) => {
      test.skip(onlyWide && !wide(page), 'wide screens only')
      const errors = trackErrors(page)
      await resetData(request)
      await asUser(request, user)
      await startFromHelp(page, locale, id)
      try {
        await steps(page, locale, L15[locale])
      } catch (e) {
        await page.screenshot({ path: `test-results/fail-${id}-${locale}.png` })
        throw e
      }
      await done15(page, request, locale, user, id)
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}

tour15('stock.products', STOCK_USER, async (page) => {
  await expectStep(page, 'kpis')
  await next(page)
  await expectStep(page, 'table')
  await next(page)
  await expectStep(page, 'row')
  await next(page)
})

tour15('stock.filterProducts', STOCK_USER, async (page, locale, l) => {
  await expectStep(page, 'category')
  await pickFilter(page, locale, 'stock-filter-category', l.protection)
  await expectStep(page, 'filtered')
  await expect(page).toHaveURL(/category=Protection/)
  await next(page)
  await expectStep(page, 'chip')
  await page.locator('[data-slot="filter-bar"] [data-slot="filter-chip"] button:visible').first().click()
  await expectStep(page, 'search')
  await expect(page).not.toHaveURL(/category=/)
  await searchField(page).fill(l.search)
  await next(page)
  await expectStep(page, 'found')
  await next(page)
})

tour15('stock.exportList', STOCK_USER, async (page) => {
  await expectStep(page, 'export')
  const download = page.waitForEvent('download')
  await visibleTarget(page, 'stock-export').click()
  expect((await download).suggestedFilename()).toBe('stock-products.csv')
  await expectStep(page, 'rows')
  await next(page)
})

tour15('stock.addBatchForProduct', STOCK_USER, async (page, locale, l) => {
  await expectStep(page, 'menu')
  await menuItem(page, '[data-tour="stock-product-row"] [aria-haspopup]', l.addBatch)
  await expectStep(page, 'product')
  await next(page)
  await expectStep(page, 'batchNo')
  await visibleTarget(page, 'stock-batch-no').fill('B-2701-8888')
  await next(page)
  await expectStep(page, 'qty')
  await visibleTarget(page, 'stock-batch-qty').fill('25')
  await next(page)
  await expectStep(page, 'cost')
  await visibleTarget(page, 'stock-batch-cost').fill('10')
  await next(page)
  await expectStep(page, 'price')
  await visibleTarget(page, 'stock-batch-price').fill('14')
  await next(page)
  await expectStep(page, 'expiry')
  await visibleTarget(page, 'stock-batch-expiry').click()
  await pickFutureDate(page, locale)
  await expectStep(page, 'save')
  await visibleTarget(page, 'stock-batch-save').click()
  await expectStep(page, 'movements')
  await visibleTarget(page, 'stock-tab-movements').click()
  await expectStep(page, 'result')
  await expect(visibleTarget(page, 'stock-movements-table')).toContainText('B-2701-8888')
  await next(page)
})

tour15('stock.productPage', STOCK_USER, async (page) => {
  await expectStep(page, 'row')
  await openRow(page, 'stock-product-row', /\/stock\/products\//)
  for (const key of ['card', 'kpis', 'chart', 'assistant', 'batches']) {
    await expectStep(page, key)
    await next(page)
  }
})

// v1.6: product page › «غيّر الصورة» → the Edit sheet at the image group → a new image → save → the card shows it.
tour15('stock.changeImage', STOCK_USER, async (page) => {
  await expectStep(page, 'row')
  await openRow(page, 'stock-product-row', /\/stock\/products\//)
  await expectStep(page, 'card')
  await expect(visibleTarget(page, 'stock-product-card').locator('[data-slot="product-image"] img')).toHaveAttribute('src', /placeholder\.webp$/)
  await next(page)
  await expectStep(page, 'change')
  await visibleTarget(page, 'stock-product-change-image').click()
  await expectStep(page, 'image')
  const group = visibleTarget(page, 'stock-product-image')
  await group.locator('input[type="file"]').setInputFiles(path.resolve('tests/fixtures/product.png'))
  await expect(group.locator('[data-slot="image-preview"] img')).toHaveAttribute('src', /^blob:/)
  await next(page)
  await expectStep(page, 'save')
  // Some demo products have no lead time or reorder point yet: the sheet asks for them on save, as it would a person.
  for (const [id, v] of [['#ps-lead', '7'], ['#ps-reorder', '30']]) {
    const field = page.locator(id + ':visible')
    if (!(await field.inputValue())) await field.fill(v)
  }
  await visibleTarget(page, 'stock-product-save').click()
  await expectStep(page, 'result')
  await expect(visibleTarget(page, 'stock-product-card').locator('[data-slot="product-image"] img')).toHaveAttribute('src', /^blob:/)
  await next(page)
})

tour15('stock.productCodes', STOCK_USER, async (page) => {
  await expectStep(page, 'row')
  await openRow(page, 'stock-product-row', /\/stock\/products\//)
  await expectStep(page, 'edit')
  await visibleTarget(page, 'stock-edit-product').click()
  await expectStep(page, 'alias')
  await visibleTarget(page, 'stock-product-alias').fill('TOUR-ALIAS-77')
  await visibleTarget(page, 'stock-product-alias-add').click()
  await expectStep(page, 'list')
  await expect(visibleTarget(page, 'stock-product-aliases')).toContainText('TOUR-ALIAS-77')
  await next(page)
  await expectStep(page, 'save')
  // Some demo products have no lead time or reorder point yet: the sheet asks for them on save, as it would a person.
  for (const [id, v] of [['#ps-lead', '7'], ['#ps-reorder', '30']]) {
    const field = page.locator(id + ':visible')
    if (!(await field.inputValue())) await field.fill(v)
  }
  await visibleTarget(page, 'stock-product-save').click()
})

tour15('stock.requestQuotes', BUYER_USER, async (page) => {
  await expectStep(page, 'row')
  await openRow(page, 'stock-product-row', /\/stock\/products\//)
  await expectStep(page, 'assistant')
  await next(page)
  await expectStep(page, 'request')
  await visibleTarget(page, 'stock-request-quotes').click()
  await expectStep(page, 'form')
  await expect(page).toHaveURL(/\/rfq\/new/)
  await next(page)
})

/** The sheet picks the product when it has stock to list at the user's branch; else the user picks one (and its batch). */
async function pickProductAndBatch(page) {
  await expectStep(page, 'product')
  const product = visibleTarget(page, 'lst-sheet-product')
  if (!(await product.innerText()).trim()) {
    await product.click()
    await pickFirstOption(page)
  } else await next(page)
  await expectStep(page, 'batch')
  if ((await visibleTarget(page, 'lst-sheet-batch').innerText()).trim()) await next(page)
  else {
    await visibleTarget(page, 'lst-sheet-batch').click()
    await pickFirstOption(page)
  }
}

/** The listing sheet steps: batch (Next), qty and price (fill when empty, Next), publish, the new row. */
async function listingSteps(page, { batch = true, price: setPrice = null } = {}) {
  if (batch) {
    await expectStep(page, 'batch')
    await next(page)
  }
  await expectStep(page, 'qty')
  const qty = visibleTarget(page, 'lst-sheet-qty')
  if (!(await qty.inputValue())) await qty.fill('20')
  await next(page)
  await expectStep(page, 'price')
  const price = visibleTarget(page, 'lst-sheet-price')
  if (setPrice) await price.fill(setPrice)
  else if (!(await price.inputValue())) await price.fill('30')
  await next(page)
  await expectStep(page, 'publish')
  await visibleTarget(page, 'lst-sheet-submit').click()
  await expectStep(page, 'result')
  await expect(page).toHaveURL(/\/listings/)
  await next(page)
}

tour15('stock.listAtDiscount', SALES_USER, async (page) => {
  await expectStep(page, 'row')
  await openRow(page, 'stock-product-row', /\/stock\/products\//)
  await expectStep(page, 'discount')
  await visibleTarget(page, 'stock-list-discount').click()
  await pickProductAndBatch(page)
  // A product picked by hand can come with a suggested price under the margin floor: a person types their own.
  await listingSteps(page, { batch: false, price: '30' })
})

tour15('stock.batches', STOCK_USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'stock-tab-batches').click()
  await expectStep(page, 'table')
  await next(page)
  await expectStep(page, 'status')
  await pickFilter(page, locale, 'stock-filter-batch-status', l.expired)
  await expectStep(page, 'result')
  await expect(page).toHaveURL(/status=expired/)
  await next(page)
})

tour15('stock.listBatch', SALES_USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'stock-tab-batches').click()
  await expectStep(page, 'menu')
  await menuItem(page, '[data-tour="stock-batch-row"] [aria-haspopup]', l.list)
  // The first live batch can sit at another branch (or be listed already): then the user picks theirs.
  await pickProductAndBatch(page)
  await listingSteps(page, { batch: false, price: '30' })
})

/** Write-off dialog steps from «batch» to the movements row (`reason`: the step is in the tour). */
async function writeOffSteps(page, { reason = false, qty = null } = {}) {
  await expectStep(page, 'batch')
  const batch = (await visibleTarget(page, 'stock-writeoff-batch').innerText()).match(/B-\d{4}-\d{4}/)?.[0]
  expect(batch).toBeTruthy()
  await next(page)
  await expectStep(page, 'qty')
  if (qty) await visibleTarget(page, 'stock-writeoff-qty').fill(qty)
  await next(page)
  if (reason) {
    await expectStep(page, 'reason')
    await next(page)
  }
  await expectStep(page, 'confirm')
  await visibleTarget(page, 'stock-writeoff-confirm').click()
  await expectStep(page, 'movements')
  await visibleTarget(page, 'stock-tab-movements').click()
  await expectStep(page, 'result')
  await expect(visibleTarget(page, 'stock-movements-table')).toContainText(batch)
  await next(page)
}

tour15('stock.writeOffDamaged', STOCK_USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'stock-tab-batches').click()
  await expectStep(page, 'menu')
  await menuItem(page, '[data-tour="stock-batch-row"] [aria-haspopup]', l.writeOff)
  await writeOffSteps(page, { reason: true, qty: '2' })
})

tour15('stock.nearExpiry', STOCK_USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'stock-tab-near-expiry').click()
  await expectStep(page, 'alert')
  await next(page)
  await expectStep(page, 'window')
  await pickFilter(page, locale, 'stock-expiry-window', l.within30)
  await expectStep(page, 'pills')
  await expect(page).toHaveURL(/window=30/)
  await next(page)
  await expectStep(page, 'table')
  await next(page)
})

tour15('stock.writeOffExpired', STOCK_USER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'stock-tab-near-expiry').click()
  await expectStep(page, 'open')
  await visibleTarget(page, 'stock-writeoff-expired').click()
  await writeOffSteps(page)
})

tour15('stock.bulkWriteOff', STOCK_USER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'stock-tab-near-expiry').click()
  await expectStep(page, 'tick')
  await page.waitForTimeout(600)
  await page.locator('[data-tour="stock-expiry-row"] [role="checkbox"]:visible').first().click()
  await expectStep(page, 'bar')
  await next(page)
  await expectStep(page, 'open')
  await visibleTarget(page, 'stock-bulk-writeoff').click()
  await writeOffSteps(page)
}, { onlyWide: true })

tour15('stock.batchHistory', STOCK_USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'stock-tab-movements').click()
  await expectStep(page, 'search')
  await searchField(page).fill('B-2605-0109')
  await next(page)
  await expectStep(page, 'period')
  await pickFilter(page, locale, 'stock-movements-period', l.allTime)
  await expectStep(page, 'table')
  await expect(page).toHaveURL(/period=all/)
  await expect(visibleTarget(page, 'stock-movements-table')).toContainText('B-2605-0109')
  await next(page)
})

tour15('stock.openOrder', STOCK_USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'stock-tab-movements').click()
  await expectStep(page, 'type')
  await pickFilter(page, locale, 'stock-movements-type', l.received)
  await expectStep(page, 'menu')
  await expect(page).toHaveURL(/type=receive/)
  await menuItem(page, '[data-tour="stock-ref-row"] [aria-haspopup]', l.openRef)
  await expectStep(page, 'order')
  await expect(page).toHaveURL(/\/purchase-orders\//)
  await next(page)
})

const BAD_CSV = [
  'كود المنتج,رقم التشغيلة,الفرع,الكمية,تكلفة الوحدة,سعر البيع,تاريخ الانتهاء',
  'NS-GLV-M100,B-2701-0711,فرع النخيل,60,18.5,24,1449/03/15',
  'NS-GLV-M100,B-2701-0712,فرع النخيل,abc,18.5,24,1449/04/20',
  'NS-GLV-M100,B-2701-0713,فرع النخيل,30,18.5,10,1449/04/20',
].join('\r\n')

tour15('stock.importErrors', STOCK_USER, async (page) => {
  await expectStep(page, 'open')
  await openFromPageTop(page, 'stock-upload-excel', 'stock-menu-upload', '[data-tour="stock-import-template"]:visible')
  await expectStep(page, 'file')
  await page.locator('[data-tour="stock-import-drop"]:visible input[type="file"]').setInputFiles({
    name: 'tour-errors.csv', mimeType: 'text/csv', buffer: Buffer.from(`\uFEFF${BAD_CSV}`),
  })
  await expect(visibleTarget(page, 'stock-import-summary')).toBeVisible()
  await next(page)
  await expectStep(page, 'errors')
  await next(page)
  await expectStep(page, 'download')
  const download = page.waitForEvent('download')
  await visibleTarget(page, 'stock-import-download-errors').click()
  await download
  await expectStep(page, 'another')
  await visibleTarget(page, 'stock-import-another').click()
})
