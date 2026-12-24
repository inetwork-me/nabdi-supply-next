// v1.2 pilot tour: RFQ › send a request for prices (flow 6), as Purchasing, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, next, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })

for (const locale of LOCALES) {
  test(`rfq.send runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.send')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `rfq.send__${locale}__first`)
    await visibleTarget(page, 'rfq-new-button').click()

    await expectStep(page, 'product')
    await visibleTarget(page, 'rfq-line-product').click()
    // the picker is open: the tour steps aside (pill, no ring)
    await expect(page.locator('[data-tour-card="pill"]')).toBeVisible()
    await expect(page.locator('[data-tour-ring]')).toHaveCount(0)
    await pickFirstOption(page)

    await expectStep(page, 'qty')
    await visibleTarget(page, 'rfq-line-qty').fill('120')
    await next(page)

    await expectStep(page, 'target')
    await next(page)
    await expectStep(page, 'recipients')
    await shot(page, `rfq.send__${locale}__middle`)
    await next(page)
    await expectStep(page, 'delivery')
    await next(page)

    await expectStep(page, 'send')
    await visibleTarget(page, 'rfq-send').click()
    await expectStep(page, 'confirm')
    // the target sits inside the dialog: highlighted as usual, the card stays clear of it
    const box = await visibleTarget(page, 'rfq-send-confirm').boundingBox()
    const cb = await card(page).boundingBox()
    expect(cb.x + cb.width <= box.x || cb.x >= box.x + box.width || cb.y + cb.height <= box.y || cb.y >= box.y + box.height).toBe(true)
    await visibleTarget(page, 'rfq-send-confirm').click()

    await expectStep(page, 'sent')
    await expect(visibleTarget(page, 'rfq-list-newest')).toContainText('RFQ-1448-064')
    await shot(page, `rfq.send__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await shot(page, `rfq.send__${locale}__done`)

    // progress saved on the user
    await expect.poll(async () => (await (await request.get('/api/users/u-fahad-d')).json()).tourProgress?.['rfq.send']?.doneAt ?? null).not.toBeNull()
    await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see rfq.send; a direct start says so', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour-row="rfq.send"]')).toHaveCount(0)
  await page.goto('/ar/help/articles/art-007')
  await page.getByRole('button', { name: 'وريني في النظام' }).filter({ visible: true }).first().click()
  await expect(card(page)).toHaveAttribute('data-tour-card', 'denied')
  await expect(card(page)).toContainText('مسؤول مشتريات')
  await shot(page, 'rfq.send__ar__denied')
  await card(page).getByRole('button', { name: 'طيب' }).click()
  await expect(card(page)).toHaveCount(0)
  await resetData(request)
})

test('quick tour and the first sign-in alert', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-fahad-d')
  await page.goto('/en/dashboard')
  const intro = page.locator('[data-tour="dashboard-intro"]')
  await expect(intro).toBeVisible()
  await shot(page, 'intro__en')
  const saved = page.waitForResponse((r) => r.url().includes('/api/actions/tours/progress') && r.ok())
  await intro.getByRole('button', { name: 'Not now' }).click()
  await saved
  await expect(intro).toHaveCount(0)
  await page.reload()
  await expect(page.locator('h1').first()).toBeAttached()
  await expect(intro).toHaveCount(0)

  await page.goto('/en/rfq')
  await page.waitForLoadState('networkidle')
  const menu = page.getByRole('menuitem', { name: 'Quick tour' })
  await expect(async () => {
    await page.getByRole('button', { name: /^My account/ }).click()
    await expect(menu).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 15000 })
  // v1.4: the RFQ module has several tours, so «Quick tour» is a sub-menu: the page's own tour comes first.
  await menu.click()
  const items = page.getByRole('menu', { name: 'Quick tour' }).getByRole('menuitem')
  await expect(items.first()).toHaveText('Send a request for prices')
  await expect(page.getByRole('menuitem', { name: 'Follow an RFQ' })).toBeVisible()
  await items.first().click()
  await expectStep(page, 'open')
  await page.keyboard.press('Escape')
  await expect(card(page)).toHaveCount(0)
  await resetData(request)
})

// v1.4 tours: save a draft and finish later, follow an RFQ, close one, read incoming RFQs. As Purchasing.
const nextText = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
async function finish(page, request, locale, id, user = 'u-fahad-d') {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`rfq.draft runs every step (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.draft')
    await expectStep(page, 'open')
    await visibleTarget(page, 'rfq-new-button').click()
    await expectStep(page, 'product')
    await visibleTarget(page, 'rfq-line-product').click()
    await pickFirstOption(page)
    await expectStep(page, 'qty')
    await visibleTarget(page, 'rfq-line-qty').fill('80')
    await next(page)
    await expectStep(page, 'save')
    await visibleTarget(page, 'rfq-save-draft').click()
    await expectStep(page, 'row')
    await expect(visibleTarget(page, 'rfq-row-draft')).toContainText('RFQ-1448-064')
    await shot(page, `rfq.draft__${locale}__middle`)
    await visibleTarget(page, 'rfq-row-draft').click()
    await expectStep(page, 'back')
    await expect(page).toHaveURL(/draft=RFQ-1448-064/)
    await expect(visibleTarget(page, 'rfq-line-qty').locator('xpath=self::input|.//input').first()).toHaveValue('80')
    await next(page)
    await expectStep(page, 'finish')
    await notExplained(page)
    await next(page)
    await finish(page, request, locale, 'rfq.draft')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`rfq.track runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.track')
    await expectStep(page, 'open')
    await visibleTarget(page, 'rfq-row-open').click()
    for (const key of ['status', 'items', 'offers', 'details', 'compare']) {
      await expectStep(page, key)
      await notExplained(page)
      if (key === 'offers') await shot(page, `rfq.track__${locale}__middle`)
      await next(page)
    }
    await finish(page, request, locale, 'rfq.track')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`rfq.close runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.close')
    await expectStep(page, 'open')
    const id = (await visibleTarget(page, 'rfq-row-open').textContent()).match(/RFQ-1448-\d+/)[0]
    await visibleTarget(page, 'rfq-row-open').click()
    await expectStep(page, 'close')
    await visibleTarget(page, 'rfq-close').click()
    await expectStep(page, 'confirm')
    await shot(page, `rfq.close__${locale}__middle`)
    // the Next dev badge (bottom-left) can cover a dialog footer in Arabic
    await visibleTarget(page, 'rfq-close-confirm').click({ force: true })
    await expectStep(page, 'closed')
    await notExplained(page)
    await nextText(page)
    await finish(page, request, locale, 'rfq.close')
    expect((await (await request.get(`/api/rfqs/${id}`)).json()).status).toBe('closed')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`rfq.incoming runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.incoming')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rfq-tab-incoming').click()
    await expectStep(page, 'kpis')
    await next(page)
    await expectStep(page, 'row')
    await visibleTarget(page, 'rfq-incoming-sent').click()
    await expectStep(page, 'line')
    await notExplained(page)
    await shot(page, `rfq.incoming__${locale}__middle`)
    await nextText(page)
    await expectStep(page, 'terms')
    await nextText(page)
    await finish(page, request, locale, 'rfq.incoming')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// v1.5 tours: every other RFQ flow (docs/tours-inventory/rfq.md). One table-driven runner: each step is a key and what
// a user does on it ('next', a data-tour id to click, or a function).
const FILTERS = { ar: /^الفلاتر/, en: /^Filters/ }
const small = (page) => (page.viewportSize()?.width ?? 0) < 1024
/** Open the Filters sheet below 1024 (the selects live there); no-op when it is open or on desktop. */
async function openFilters(page, locale) {
  if (!small(page) || (await page.locator('[role=dialog] [data-tour="filter-reset"]:visible').count())) return
  await page.locator('[data-slot=filter-bar]:visible').getByRole('button', { name: FILTERS[locale] }).click()
}
/** Pick a filter option the way a user does: the select by its accessible name, then the option. */
async function chooseFilter(page, locale, label, option) {
  await openFilters(page, locale)
  await page.locator(`[aria-label="${label}"]:visible`).first().click()
  await page.getByRole('option', { name: option, exact: true }).click()
}
async function clearFilters(page, locale) {
  await openFilters(page, locale)
  await page.locator('[data-tour="filter-reset"]:visible').first().dispatchEvent('click')
}
async function runTour(page, request, locale, { id, user = 'u-fahad-d', steps, explained = [] }) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, user)
  await startFromHelp(page, locale, id)
  for (const [key, act] of steps) {
    await expectStep(page, key)
    if (!explained.includes(key)) await notExplained(page)
    if (act === 'next') await nextText(page)
    else if (typeof act === 'string') await visibleTarget(page, act).click()
    else await act(page)
  }
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  if (!explained.length) await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
  expect(errors).toEqual([])
  await resetData(request)
}
const L = {
  status: { ar: 'الحالة', en: 'Status' },
  period: { ar: 'الفترة', en: 'Period' },
  branch: { ar: 'الفرع', en: 'Branch' },
  offersIn: { ar: 'وصلت عروض', en: 'Offers in' },
  d30: { ar: 'آخر 30 يوم', en: 'Last 30 days' },
  nakheel: { ar: 'فرع النخيل', en: 'Al Nakheel branch' },
  awaiting: { ar: 'بانتظار عرضك', en: 'Awaiting your offer' },
  ended: { ar: 'انتهى', en: 'Ended' },
}
const rowMenu = (hook) => (page) => page.locator(`[data-tour="${hook}"]:visible button[aria-haspopup]`).first().click()
const search = (text) => async (page) => {
  await page.locator('[data-slot=filter-bar] input[type=search]:visible').first().fill(text)
  await nextText(page)
}
const pickProduct = (hook) => async (page) => {
  await visibleTarget(page, hook).click()
  await pickFirstOption(page)
}
const fillNext = (hook, value) => async (page) => {
  await visibleTarget(page, hook).fill(value)
  await nextText(page)
}
const download = (hook) => async (page) => {
  const dl = page.waitForEvent('download')
  await visibleTarget(page, hook).click()
  expect((await dl).suggestedFilename()).toMatch(/\.csv$/)
}

for (const locale of LOCALES) {
  const f = (k, v) => (page) => chooseFilter(page, locale, L[k][locale], L[v][locale])
  const clear = (page) => clearFilters(page, locale)
  const TOURS = [
    { id: 'rfq.list', steps: [['kpis', 'next'], ['table', 'next'], ['menu', 'next']] },
    { id: 'rfq.search', steps: [['search', search('058')], ['results', async (page) => {
      await expect(page.locator('[data-tour="rfq-table"]:visible')).toContainText('RFQ-1448-058')
      await nextText(page)
    }], ['clear', clear]] },
    { id: 'rfq.filter', steps: [['status', f('status', 'offersIn')], ['period', f('period', 'd30')], ['branch', f('branch', 'nakheel')], ['clear', clear]] },
    { id: 'rfq.export', steps: [['list', 'next'], ['export', download('rfq-export')]] },
    { id: 'rfq.fromAssistant', steps: [['open', async (page) => {
      if (small(page)) await nextText(page) // the Outline button shows from 1024: explained, Next opens the tips
      else await visibleTarget(page, 'rfq-from-assistant').click()
      await expect(page).toHaveURL(/\/assistant\?type=reorder/)
    }], ['tips', 'next']] },
    { id: 'rfq.lines', steps: [
      ['open', 'rfq-new-button'], ['product', pickProduct('rfq-line-product')], ['qty', fillNext('rfq-line-qty', '50')], ['shelf', 'next'],
      ['add', 'rfq-add-line'], ['product2', pickProduct('rfq-line-product-2')], ['qty2', fillNext('rfq-line-qty-2', '30')],
      ['remove', async (page) => {
        await visibleTarget(page, 'rfq-line-remove').click()
        await expect(page.locator('[data-tour="rfq-line-product-2"]')).toHaveCount(0)
      }],
      ['finish', 'next'],
    ] },
    { id: 'rfq.chosen', steps: [
      ['open', 'rfq-new-button'], ['product', pickProduct('rfq-line-product')], ['qty', fillNext('rfq-line-qty', '40')], ['scope', 'rfq-scope-chosen'],
      ['choose', 'rfq-choose-providers'], ['pick', (page) => page.locator('[data-tour="rfq-picker-list"] label').first().click()],
      ['done', 'rfq-picker-done'], ['send', 'rfq-send'], ['confirm', (page) => visibleTarget(page, 'rfq-send-confirm').dispatchEvent('click')],
      ['sent', async (page) => {
        await expect(visibleTarget(page, 'rfq-list-newest')).toContainText('RFQ-1448-064')
        await nextText(page)
      }],
    ] },
    { id: 'rfq.terms', steps: [
      ['open', 'rfq-new-button'], ['branch', 'next'], ['deliverBy', 'next'], ['closes', 'next'], ['payment', 'next'],
      ['note', fillNext('rfq-note', 'Cold chain please')], ['finish', 'next'],
    ] },
    { id: 'rfq.menuCompare', steps: [['menu', rowMenu('rfq-row-open')], ['pick', 'rfq-menu-compare'], ['compare', async (page) => {
      await expect(page).toHaveURL(/\/compare\/RFQ-1448-\d+/)
      await nextText(page)
    }]] },
    { id: 'rfq.menuClose', steps: [
      ['menu', rowMenu('rfq-row-open')], ['pick', 'rfq-menu-close'], ['confirm', (page) => visibleTarget(page, 'rfq-close-confirm').dispatchEvent('click')], ['closed', 'next'],
    ] },
    { id: 'rfq.openPo', steps: [['menu', rowMenu('rfq-row-awarded')], ['pick', 'rfq-menu-po'], ['po', async (page) => {
      await expect(page).toHaveURL(/\/purchase-orders\/PO-1448-\d+/)
      await nextText(page)
    }]] },
    { id: 'rfq.viewProduct', steps: [['open', 'rfq-row-open'], ['menu', rowMenu('rfq-item-row')], ['pick', async (page) => {
      await visibleTarget(page, 'rfq-view-product').click()
      await expect(page).toHaveURL(/\/stock\/products\//, { timeout: 30000 })
    }], ['product', 'next']] },
    { id: 'rfq.incomingSearch', steps: [['tab', 'rfq-tab-incoming'], ['search', search('059')], ['results', 'next'], ['clear', clear]] },
    { id: 'rfq.incomingFilter', steps: [['tab', 'rfq-tab-incoming'], ['status', f('status', 'awaiting')], ['period', f('period', 'd30')], ['branch', f('branch', 'nakheel')], ['clear', clear]] },
    { id: 'rfq.incomingExport', steps: [['tab', 'rfq-tab-incoming'], ['list', 'next'], ['export', download('rfq-export')]] },
    { id: 'rfq.openSo', user: 'u-majed', steps: [['tab', 'rfq-tab-incoming'], ['ended', f('status', 'ended')], ['row', async (page) => {
      if (small(page)) await page.locator('[role=dialog]:visible').getByRole('button', { name: locale === 'ar' ? 'اعرض النتائج' : 'Show results' }).click() // close the Filters sheet
      await visibleTarget(page, 'rfq-incoming-won').click()
      await expect(page).toHaveURL(/\/sales-orders\/SO-1448-063/, { timeout: 30000 })
    }], ['so', 'next']] },
  ]
  for (const t of TOURS) {
    test(`${t.id} runs every step (${locale})`, async ({ page, request }, info) => {
      test.setTimeout(90000)
      const explained = t.id === 'rfq.fromAssistant' && info.project.name === 'tablet' ? ['open'] : []
      await runTour(page, request, locale, { ...t, explained })
    })
  }
}
