// v1.2 tours: Smart assistant › list on market (flow 4), near-expiry math + edit (flows 3 + 5), dismiss (flow 5),
// as Stock, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial', timeout: 120000 })

// The card sits outside a modal sheet (aria-modal), so role queries cannot see it there: press Next by its text.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

const USER = 'u-saad'
const OUTCOME = {
  ar: { accepted: 'مقبولة', edited: 'معدّلة', dismissed: 'متجاهلة' },
  en: { accepted: 'Accepted', edited: 'Edited', dismissed: 'Dismissed' },
}

async function finish(page, request, locale, id) {
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

/** Change the first number in the Edit dialog to another valid one (discount/qty −1, price +0.50). */
async function changeEditValue(page) {
  const input = page.locator('[data-tour="assist-edit-fields"] input:visible').first()
  const v = (await input.inputValue()).trim()
  const n = Number(v)
  const value = v.includes('.') ? (n + 0.5).toFixed(2) : String(n > 1 ? n - 1 : n + 1)
  await input.fill(value)
}

for (const locale of LOCALES) {
  test(`assistant.listOnMarket runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.listOnMarket')

    await expectStep(page, 'type')
    await shot(page, `assistant.listOnMarket__${locale}__first`)
    await visibleTarget(page, 'assist-type-list').click()
    await expectStep(page, 'card')
    await expect(page).toHaveURL(/type=list/)
    await next(page)
    await expectStep(page, 'math')
    await visibleTarget(page, 'assist-see-math').click()
    await expectStep(page, 'read')
    await shot(page, `assistant.listOnMarket__${locale}__middle`)
    await next(page)
    await expectStep(page, 'accept')
    await visibleTarget(page, 'assist-math-accept').click()

    await expectStep(page, 'history')
    await visibleTarget(page, 'assist-tab-history').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'assist-history-newest')).toContainText(OUTCOME[locale].accepted)
    await shot(page, `assistant.listOnMarket__${locale}__last`)
    await finish(page, request, locale, 'assistant.listOnMarket')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`assistant.nearExpiry runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.nearExpiry')

    await expectStep(page, 'discounts')
    await shot(page, `assistant.nearExpiry__${locale}__first`)
    await visibleTarget(page, 'stock-apply-discounts').click()
    await expectStep(page, 'card')
    await next(page)
    await expectStep(page, 'math')
    // The tour points at the discount card (data-type=drop-price), not just the first card.
    await page.locator('[data-type="drop-price"] [data-tour="assist-see-math"]:visible').first().click()
    await expectStep(page, 'read')
    await next(page)
    await expectStep(page, 'edit')
    await visibleTarget(page, 'assist-math-edit').click()
    await expectStep(page, 'fields')
    await changeEditValue(page)
    await shot(page, `assistant.nearExpiry__${locale}__middle`)
    await next(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'assist-edit-submit').click()

    await expectStep(page, 'history')
    await visibleTarget(page, 'assist-tab-history').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'assist-history-newest')).toContainText(OUTCOME[locale].edited)
    await shot(page, `assistant.nearExpiry__${locale}__last`)
    await finish(page, request, locale, 'assistant.nearExpiry')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`assistant.dismiss runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.dismiss')

    await expectStep(page, 'card')
    await shot(page, `assistant.dismiss__${locale}__first`)
    await next(page)
    await expectStep(page, 'dismiss')
    await visibleTarget(page, 'assist-card-dismiss').click()
    await expectStep(page, 'reason')
    await shot(page, `assistant.dismiss__${locale}__middle`)
    await next(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'assist-dismiss-submit').click()

    await expectStep(page, 'history')
    await visibleTarget(page, 'assist-tab-history').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'assist-history-newest')).toContainText(OUTCOME[locale].dismissed)
    await shot(page, `assistant.dismiss__${locale}__last`)
    await finish(page, request, locale, 'assistant.dismiss')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Accountant does not see the assistant tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-nouf')
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  for (const id of ['assistant.listOnMarket', 'assistant.nearExpiry', 'assistant.dismiss']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})

// ─── v1.4: one tour per assistant flow ───────────────────────────────────────────────────────────────────────────────
const EXPLAINED = /شرحناها لك بس|only explained/

async function finishFull(page, request, locale, id) {
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(EXPLAINED)
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`assistant.reorder runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.reorder')

    await expectStep(page, 'type')
    await shot(page, `assistant.reorder__${locale}__first`)
    await visibleTarget(page, 'assist-type-reorder').click()
    await expectStep(page, 'card')
    await expect(page).toHaveURL(/type=reorder/)
    await next(page)
    await expectStep(page, 'math')
    await page.locator('[data-type="reorder"] [data-tour="assist-see-math"]:visible').first().click()
    await expectStep(page, 'read')
    await shot(page, `assistant.reorder__${locale}__middle`)
    await next(page)
    await expectStep(page, 'accept')
    await visibleTarget(page, 'assist-math-accept').click()

    await expectStep(page, 'history')
    await visibleTarget(page, 'assist-tab-history').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'assist-history-newest')).toContainText(OUTCOME[locale].accepted)
    await expect(visibleTarget(page, 'assist-history-newest')).toContainText(/RFQ-/)
    await shot(page, `assistant.reorder__${locale}__last`)
    await finishFull(page, request, locale, 'assistant.reorder')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`assistant.analysis runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.analysis')

    await expectStep(page, 'tab')
    await shot(page, `assistant.analysis__${locale}__first`)
    await visibleTarget(page, 'assist-tab-analysis').click()
    await expectStep(page, 'alert')
    await next(page)
    await expectStep(page, 'table')
    await shot(page, `assistant.analysis__${locale}__middle`)
    await next(page)
    await expectStep(page, 'row')
    await visibleTarget(page, 'assist-analysis-row').click()
    await expectStep(page, 'read')
    await expect(visibleTarget(page, 'assist-math-body')).toBeVisible()
    await shot(page, `assistant.analysis__${locale}__last`)
    await finishFull(page, request, locale, 'assistant.analysis')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`assistant.history runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.history')

    await expectStep(page, 'tab')
    await shot(page, `assistant.history__${locale}__first`)
    await visibleTarget(page, 'assist-tab-history').click()
    await expectStep(page, 'table')
    await shot(page, `assistant.history__${locale}__middle`)
    await next(page)
    await expectStep(page, 'row')
    await visibleTarget(page, 'assist-history-newest').click()
    await expectStep(page, 'read')
    await expect(visibleTarget(page, 'assist-math-body')).toBeVisible()
    await shot(page, `assistant.history__${locale}__last`)
    await finishFull(page, request, locale, 'assistant.history')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// ─── v1.5: a tour for every assistant flow ───────────────────────────────────────────────────────────────────────────
const L15 = {
  ar: {
    filters: 'الفلاتر', show: 'اعرض النتائج', high: 'عالية', short: 'ناقص', dismissed: 'متجاهلة', days90: 'آخر 90 يوم',
    openProduct: 'افتح المنتج', openRfq: 'افتح طلب التسعير', search: 'قفاز',
  },
  en: {
    filters: 'Filters', show: 'Show results', high: 'High', short: 'Short', dismissed: 'Dismissed', days90: 'Last 90 days',
    openProduct: 'Open product', openRfq: 'Open quote request', search: 'glove',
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

const chip = (page) => page.locator('[data-slot="filter-bar"] [data-slot="filter-chip"] button:visible').first()
const searchField = (page) => page.locator('[data-slot="filter-bar"] input:visible').first()

/** History tab, then the newest row shows `outcome`. */
async function historySteps(page, outcome) {
  await expectStep(page, 'history')
  await visibleTarget(page, 'assist-tab-history').click()
  await expectStep(page, 'result')
  await expect(visibleTarget(page, 'assist-history-newest')).toContainText(outcome)
  await next(page)
}

function tour15(id, user, steps) {
  for (const locale of LOCALES) {
    test(`${id} runs every step (${locale})`, async ({ page, request }) => {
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
      await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
      await expect(card(page)).not.toContainText(EXPLAINED)
      await expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null, { timeout: 20000 }).not.toBeNull()
      await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
      await expect(card(page)).toHaveCount(0)
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}

tour15('assistant.overview', USER, async (page) => {
  for (const key of ['stats', 'types', 'card']) {
    await expectStep(page, key)
    await next(page)
  }
  // «Show more» is optional: the step is skipped when every card already shows.
  await expect(card(page)).toHaveAttribute('data-tour-step', /^(more|refresh)$/, { timeout: 15000 })
  if ((await card(page).getAttribute('data-tour-step')) === 'more') await visibleTarget(page, 'assist-more').click()
  await expectStep(page, 'refresh')
  await visibleTarget(page, 'assist-refresh').click()
})

tour15('assistant.filter', USER, async (page, locale, l) => {
  await expectStep(page, 'confidence')
  await pickFilter(page, locale, 'assist-filter-confidence', l.high)
  await expectStep(page, 'filtered')
  await expect(page).toHaveURL(/confidence=high/)
  await next(page)
  await expectStep(page, 'chip')
  await chip(page).click()
  await expectStep(page, 'search')
  await expect(page).not.toHaveURL(/confidence=/)
  await searchField(page).fill(l.search)
  await next(page)
  await expectStep(page, 'found')
  await next(page)
})

for (const [id, type] of [['assistant.editList', 'list'], ['assistant.editReorder', 'reorder']]) {
  tour15(id, USER, async (page, locale) => {
    await expectStep(page, 'type')
    await visibleTarget(page, `assist-type-${type}`).click()
    await expectStep(page, 'edit')
    await page.locator(`[data-type="${type}"] [data-tour="assist-card-edit"]:visible`).first().click()
    await expectStep(page, 'fields')
    await changeEditValue(page)
    await next(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'assist-edit-submit').click()
    await historySteps(page, OUTCOME[locale].edited)
  })
}

tour15('assistant.applyDiscount', USER, async (page, locale) => {
  await expectStep(page, 'type')
  await visibleTarget(page, 'assist-type-near-expiry').click()
  await expectStep(page, 'card')
  await next(page)
  await expectStep(page, 'apply')
  await page.locator('[data-type="drop-price"] [data-tour="assist-card-accept"]:visible').first().click()
  await historySteps(page, OUTCOME[locale].accepted)
})

tour15('assistant.sellFirst', USER, async (page, locale) => {
  await expectStep(page, 'type')
  await visibleTarget(page, 'assist-type-near-expiry').click()
  await expectStep(page, 'card')
  await next(page)
  await expectStep(page, 'math')
  await page.locator('[data-type="sell-first"] [data-tour="assist-see-math"]:visible').first().click()
  await expectStep(page, 'read')
  await next(page)
  await expectStep(page, 'accept')
  await visibleTarget(page, 'assist-math-accept').click()
  await historySteps(page, OUTCOME[locale].accepted)
})

tour15('assistant.writeOff', USER, async (page, locale) => {
  await expectStep(page, 'type')
  await visibleTarget(page, 'assist-type-near-expiry').click()
  await expectStep(page, 'card')
  await next(page)
  await expectStep(page, 'confirm')
  await page.locator('[data-type="write-off"] [data-tour="assist-card-accept"]:visible').first().click()
  await historySteps(page, OUTCOME[locale].accepted)
})

tour15('assistant.settings', 'u-reem', async (page) => {
  // Below lg the Page actions row has no secondary button: the step shows its «wide screens» note instead.
  test.skip(!wide(page), 'wide screens only')
  await expectStep(page, 'open')
  await visibleTarget(page, 'assist-settings').click()
  await expectStep(page, 'page')
  await expect(page).toHaveURL(/\/settings\/assistant/)
  await next(page)
})

tour15('assistant.analysisFilter', USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'assist-tab-analysis').click()
  await expectStep(page, 'status')
  await pickFilter(page, locale, 'assist-analysis-status', l.short)
  await expectStep(page, 'filtered')
  await expect(page).toHaveURL(/status=short/)
  await next(page)
  await expectStep(page, 'chip')
  await chip(page).click()
  await expectStep(page, 'search')
  await searchField(page).fill(l.search)
  await next(page)
  await expectStep(page, 'found')
  await next(page)
})

tour15('assistant.analysisProduct', USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'assist-tab-analysis').click()
  await expectStep(page, 'menu')
  await menuItem(page, '[data-tour="assist-analysis-row"] [aria-haspopup]', l.openProduct)
  await expectStep(page, 'product')
  await expect(page).toHaveURL(/\/stock\/products\//)
  await next(page)
})

tour15('assistant.historyFilter', USER, async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'assist-tab-history').click()
  await expectStep(page, 'outcome')
  await pickFilter(page, locale, 'assist-history-outcome', l.dismissed)
  await expectStep(page, 'period')
  await pickFilter(page, locale, 'assist-history-period', l.days90)
  await expectStep(page, 'table')
  await expect(page).toHaveURL(/period=90d/)
  await next(page)
  await expectStep(page, 'chip')
  await chip(page).click()
})

tour15('assistant.historyRfq', 'u-fahad-d', async (page, locale, l) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'assist-tab-history').click()
  await expectStep(page, 'menu')
  await menuItem(page, '[data-tour="assist-history-rfq"] [aria-haspopup]', l.openRfq)
  await expectStep(page, 'rfq')
  await expect(page).toHaveURL(/\/rfq\//)
  await next(page)
})
