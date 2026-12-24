// v1.2 tour: Compare › compare offers and award with a split award (flow 8), as Purchasing, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

// Next by text, not role: while a modal overlay is open Radix marks the rest of the page (the tour card too) aria-hidden.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

test.describe.configure({ mode: 'serial' })
const USER = 'u-fahad-d' // Purchasing

for (const locale of LOCALES) {
  test(`compare.award runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'compare.award')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await expect(visibleTarget(page, 'cmp-row')).toContainText('RFQ-1448-058')
    await shot(page, `compare.award__${locale}__first`)
    await visibleTarget(page, 'cmp-row').click()

    await expectStep(page, 'offers')
    await next(page)
    await expectStep(page, 'partial')
    await next(page)

    // split award: the first partial offer through its row menu
    await expectStep(page, 'partialMenu')
    await shot(page, `compare.award__${locale}__middle`)
    await page.locator('[data-tour="cmp-partial-row"] button[aria-haspopup]:visible').first().click()
    await expectStep(page, 'partialPick')
    await visibleTarget(page, 'cmp-award-partial').click()
    await expectStep(page, 'partialConfirm')
    await visibleTarget(page, 'cmp-award-confirm').click()

    await expectStep(page, 'ordered')
    await expect(visibleTarget(page, 'cmp-orders')).toContainText('PO-1448-')
    await next(page)

    await expectStep(page, 'rest')
    await visibleTarget(page, 'cmp-award-best').click()
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'cmp-award-confirm').click()

    await expectStep(page, 'awarded')
    await expect(visibleTarget(page, 'cmp-awarded')).toBeVisible()
    await shot(page, `compare.award__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')

    await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.['compare.award']?.doneAt ?? null).not.toBeNull()
    await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Sales does not see compare.award', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-majed')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row="compare.award"]')).toHaveCount(0)
  await resetData(request)
})

// v1.4 tours: read a comparison, award an offer you choose, review the Awarded tab. As Purchasing.
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
async function finish(page, request, locale, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`compare.read runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'compare.read')
    await expectStep(page, 'open')
    await visibleTarget(page, 'cmp-row').click()
    for (const key of ['pick', 'offers', 'partial', 'export']) {
      await expectStep(page, key)
      await notExplained(page)
      if (key === 'offers') await shot(page, `compare.read__${locale}__middle`)
      await next(page)
    }
    await finish(page, request, locale, 'compare.read')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`compare.awardOne runs every step (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'compare.awardOne')
    await expectStep(page, 'open')
    await visibleTarget(page, 'cmp-row').click()
    await expectStep(page, 'offers')
    await next(page)
    await expectStep(page, 'award')
    await visibleTarget(page, 'cmp-award-card').click()
    await expectStep(page, 'notify')
    await notExplained(page)
    await shot(page, `compare.awardOne__${locale}__middle`)
    await next(page)
    await expectStep(page, 'confirm')
    // the Next dev badge (bottom-left) can cover a dialog footer in Arabic
    await visibleTarget(page, 'cmp-award-confirm').click({ force: true })
    await expectStep(page, 'awarded')
    await expect(visibleTarget(page, 'cmp-awarded')).toContainText('PO-1448-')
    await next(page)
    await finish(page, request, locale, 'compare.awardOne')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`compare.awarded runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'compare.awarded')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'cmp-tab-awarded').click()
    await expectStep(page, 'saved')
    await next(page)
    await expectStep(page, 'row')
    await visibleTarget(page, 'cmp-awarded-row').click()
    await expectStep(page, 'result')
    await notExplained(page)
    await shot(page, `compare.awarded__${locale}__middle`)
    await next(page)
    await expectStep(page, 'po')
    await notExplained(page)
    await next(page)
    await finish(page, request, locale, 'compare.awarded')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// v1.5 tours: every other flow of the module (docs/tours-inventory/). One table-driven runner: each step is a key and
// what a user does on it ('next', a data-tour id to click, or a function); { optional: true } = the tour may skip it.
const FILTERS = { ar: /^الفلاتر/, en: /^Filters/ }
const small = (page) => (page.viewportSize()?.width ?? 0) < 1024
const nextBtn = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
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
async function runTour(page, request, locale, { id, user, steps, explained = [] }) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, user)
  await startFromHelp(page, locale, id)
  let prev = null
  for (const [key, act, opts] of steps) {
    if (opts?.optional) {
      // Wait for the card to leave the previous step, then run this one only if the tour landed on it.
      await expect.poll(() => card(page).getAttribute('data-tour-step'), { timeout: 15000 }).not.toBe(prev)
      if ((await card(page).getAttribute('data-tour-step')) !== key) continue
    }
    prev = key
    await expectStep(page, key)
    if (!explained.includes(key)) await expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
    if (act === 'next') await nextBtn(page)
    else if (typeof act === 'string') await visibleTarget(page, act).click()
    else await act(page)
  }
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  if (!explained.length) await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null, { timeout: 15000 }).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
  expect(errors).toEqual([])
  await resetData(request)
}
const rowMenu = (hook) => (page) => page.locator(`[data-tour="${hook}"]:visible button[aria-haspopup]`).first().click()
const search = (text) => async (page) => {
  await page.locator('[data-slot=filter-bar] input[type=search]:visible').first().fill(text)
  await nextBtn(page)
}
const download = (hook) => async (page) => {
  const dl = page.waitForEvent('download')
  await visibleTarget(page, hook).click()
  expect((await dl).suggestedFilename()).toMatch(/\.csv$/)
}
const urlThenNext = (re) => async (page) => {
  await expect(page).toHaveURL(re, { timeout: 30000 })
  await nextBtn(page)
}
const press = (hook) => (page) => visibleTarget(page, hook).dispatchEvent('click') // the Next dev badge can cover dialog footers
const L = {
  status: { ar: 'الحالة', en: 'Status' },
  period: { ar: 'الفترة', en: 'Period' },
  branch: { ar: 'الفرع', en: 'Branch' },
  ready: { ar: 'جاهز للمقارنة', en: 'Ready to compare' },
  inProgress: { ar: 'قيد التنفيذ', en: 'In progress' },
  d30: { ar: 'آخر 30 يوم', en: 'Last 30 days' },
  year: { ar: 'هالسنة', en: 'This year' },
  nakheel: { ar: 'فرع النخيل', en: 'Al Nakheel branch' },
}

for (const locale of LOCALES) {
  const f = (k, v) => (page) => chooseFilter(page, locale, L[k][locale], L[v][locale])
  const clear = (page) => clearFilters(page, locale)
  const TOURS = [
    { id: 'compare.list', steps: [['kpis', 'next'], ['table', 'next'], ['menu', 'next']] },
    { id: 'compare.search', steps: [['search', search('058')], ['results', async (page) => {
      await expect(page.locator('[data-tour="cmp-table"]:visible')).toContainText('RFQ-1448-058')
      await nextBtn(page)
    }], ['clear', clear]] },
    { id: 'compare.filter', steps: [['status', f('status', 'ready')], ['period', f('period', 'd30')], ['branch', f('branch', 'nakheel')], ['clear', clear]] },
    { id: 'compare.export', steps: [['list', 'next'], ['export', download('cmp-export-list')]] },
    { id: 'compare.viewRfq', steps: [['menu', rowMenu('cmp-row')], ['pick', 'cmp-menu-rfq'], ['rfq', urlThenNext(/\/rfq\/RFQ-1448-058/)]] },
    { id: 'compare.awardBest', steps: [
      ['open', 'cmp-row'], ['pick', 'next'], ['award', 'cmp-award-best'], ['notify', 'next', { optional: true }], ['confirm', press('cmp-award-confirm')],
      ['awarded', async (page) => {
        await expect(page.locator('[data-tour="cmp-awarded"]:visible, [data-tour="cmp-orders"]:visible').first()).toContainText('PO-1448-')
        await nextBtn(page)
      }],
    ] },
    { id: 'compare.requestMissing', steps: [
      ['open', 'cmp-row'], ['menu', rowMenu('cmp-partial-row')], ['pick', 'cmp-request-missing'], ['lines', urlThenNext(/\/rfq\/new\?from=RFQ-1448-058/)],
      ['send', 'rfq-send'], ['confirm', press('rfq-send-confirm')],
      ['sent', async (page) => {
        await expect(visibleTarget(page, 'rfq-list-newest')).toContainText('RFQ-1448-064')
        await nextBtn(page)
      }],
    ] },
    { id: 'compare.exportComparison', steps: [['open', 'cmp-row'], ['export', download('cmp-export')]] },
    { id: 'compare.awardedSearch', steps: [['tab', 'cmp-tab-awarded'], ['search', search('052')], ['results', 'next'], ['clear', clear]] },
    { id: 'compare.awardedFilter', steps: [['tab', 'cmp-tab-awarded'], ['status', f('status', 'inProgress')], ['period', f('period', 'year')], ['branch', f('branch', 'nakheel')], ['clear', clear]] },
    { id: 'compare.awardedExport', steps: [['tab', 'cmp-tab-awarded'], ['list', 'next'], ['export', download('cmp-export-list')]] },
    { id: 'compare.openPo', steps: [['tab', 'cmp-tab-awarded'], ['menu', rowMenu('cmp-awarded-row')], ['pick', 'cmp-menu-po'], ['po', urlThenNext(/\/purchase-orders\/PO-1448-\d+/)]] },
  ]
  for (const t of TOURS) {
    test(`${t.id} runs every step (${locale})`, async ({ page, request }) => {
      test.setTimeout(90000)
      await runTour(page, request, locale, { user: USER, ...t })
    })
  }
}
