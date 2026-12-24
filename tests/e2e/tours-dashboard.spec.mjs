// v1.2 tours: Dashboard › read the dashboard (flow 1). All five roles; started from Help and from the first sign-in Alert.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, next, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

/** Next / Finish by text: while a Radix sheet is open the card sits under aria-hidden (hideOthers), so no role query. */
const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

const progressDone = async (request, userId, id) =>
  (await (await request.get(`/api/users/${userId}`)).json()).tourProgress?.[id]?.doneAt ?? null

/** Every step of dashboard.read with the real controls, from the first step to the done card. */
async function walk(page, locale, shots = true, assistant = true) {
  await expectStep(page, 'kpis')
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
  if (shots) await shot(page, `dashboard.read__${locale}__first`)
  await next(page)
  await expectStep(page, 'purchasing')
  await visibleTarget(page, 'dash-tab-purchasing').click()
  await expectStep(page, 'decisions')
  await next(page)
  await expectStep(page, 'sales')
  await visibleTarget(page, 'dash-tab-sales').click()
  await expectStep(page, 'incoming')
  if (shots) await shot(page, `dashboard.read__${locale}__middle`)
  await next(page)
  await expectStep(page, 'overview')
  await visibleTarget(page, 'dash-tab-overview').click()
  // Roles without the assistant (Accountant): the tour ends at the overview.
  if (!assistant) {
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    return
  }
  await expectStep(page, 'rec')
  await visibleTarget(page, 'dash-rec-first').locator('a').first().click()
  await expectStep(page, 'math')
  await expect(page).toHaveURL(/\/assistant\?rec=.+&open=math/, { timeout: 15000 })
  await expect(page.locator('[data-slot="sheet-content"]:visible')).toBeVisible({ timeout: 15000 })
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
  if (shots) await shot(page, `dashboard.read__${locale}__last`)
  await nextAny(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
}

for (const locale of LOCALES) {
  test(`dashboard.read runs every step as Admin from Help (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-reem')
    await startFromHelp(page, locale, 'dashboard.read')
    await walk(page, locale)
    await shot(page, `dashboard.read__${locale}__done`)
    await expect.poll(() => progressDone(request, 'u-reem', 'dashboard.read')).not.toBeNull()
    await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('dashboard.read starts from the first sign-in Alert «ابدأ الجولة»', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-reem')
  await page.goto('/ar/dashboard')
  const intro = page.locator('[data-tour="dashboard-intro"]')
  await expect(intro).toBeVisible()
  await shot(page, 'intro__ar')
  await intro.getByRole('button', { name: 'ابدأ الجولة' }).click()
  await expectStep(page, 'kpis')
  await walk(page, 'ar', false)
  await resetData(request)
})

// Every role can run it (desktop AR once per role).
for (const [roleId, userId] of Object.entries(ROLE_USER)) {
  test(`dashboard.read as ${roleId} (ar)`, async ({ page, request }, info) => {
    test.skip(info.project.name !== 'desktop', 'once per role at 1440')
    await resetData(request)
    await asUser(request, userId)
    await startFromHelp(page, 'ar', 'dashboard.read')
    await walk(page, 'ar', false, roleId !== 'role-accountant')
    await expect.poll(() => progressDone(request, userId, 'dashboard.read')).not.toBeNull()
    await resetData(request)
  })
}

// ─── v1.4: the Purchasing and Sales tabs in depth ────────────────────────────────────────────────────────────────────
const EXPLAINED = /شرحناها لك بس|only explained/
const DEPTH = {
  'dashboard.purchasing': { user: ROLE_USER['role-purchasing'], tab: 'dash-tab-purchasing', steps: ['kpis', 'decisions', 'alerts', 'orders'] },
  'dashboard.sales': { user: ROLE_USER['role-sales'], tab: 'dash-tab-sales', steps: ['kpis', 'incoming', 'shipping', 'orders'] },
}

for (const locale of LOCALES) {
  for (const [id, d] of Object.entries(DEPTH)) {
    test(`${id} runs every step (${locale})`, async ({ page, request }) => {
      const errors = trackErrors(page)
      await resetData(request)
      await asUser(request, d.user)
      await startFromHelp(page, locale, id)
      await expectStep(page, 'tab')
      await shot(page, `${id}__${locale}__first`)
      await visibleTarget(page, d.tab).click()
      for (const [i, key] of d.steps.entries()) {
        await expectStep(page, key)
        await expect(page.locator('[data-tour-ring]')).toBeVisible()
        if (i === 1) await shot(page, `${id}__${locale}__middle`)
        if (i === d.steps.length - 1) await shot(page, `${id}__${locale}__last`)
        await nextAny(page)
      }
      await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
      await expect(card(page)).not.toContainText(EXPLAINED)
      await expect.poll(() => progressDone(request, d.user, id)).not.toBeNull()
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}

test('dashboard.purchasing and dashboard.sales are open to the Accountant too', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-accountant'])
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('[data-tour-row="dashboard.purchasing"]')).toHaveCount(1)
  await expect(page.locator('[data-tour-row="dashboard.sales"]')).toHaveCount(1)
  await resetData(request)
})

// ─── v1.5: a tour for every Dashboard flow ───────────────────────────────────────────────────────────────────────────
const STOCK_USER = 'u-saad'
const BUYER = 'u-fahad-d'
const SELLER = 'u-majed'
const HIST = { ar: { accepted: 'مقبولة', edited: 'معدّلة', dismissed: 'متجاهلة' }, en: { accepted: 'Accepted', edited: 'Edited', dismissed: 'Dismissed' } }

/** Open a ⋯ menu and press its item `item` (a data-tour id); again until it sticks (a re-render can close the menu). */
async function menuTour(page, trigger, item) {
  await page.waitForTimeout(600)
  await expect(async () => {
    if (!(await page.locator('[role=menuitem]:visible').count())) await page.locator(`${trigger}:visible`).first().click()
    await page.locator(`[role=menuitem][data-tour="${item}"]:visible`).first().click({ timeout: 2000 })
  }).toPass({ timeout: 30000 })
}

/** Press a link until the page changes: the first press may land before hydration. */
async function press(page, selector, url) {
  await expect(async () => {
    if (!url.test(page.url())) await page.locator(`${selector}:visible`).first().click()
    await expect(page).toHaveURL(url, { timeout: 5000 })
  }).toPass({ timeout: 60000 }) // a page's first dev compile can take a while
}

async function historySteps(page, outcome) {
  await expectStep(page, 'history')
  await visibleTarget(page, 'assist-tab-history').click()
  await expectStep(page, 'result')
  await expect(visibleTarget(page, 'assist-history-newest')).toContainText(outcome)
  await nextAny(page)
}

function tour15(id, user, steps) {
  for (const locale of LOCALES) {
    test(`${id} runs every step (${locale})`, async ({ page, request }) => {
      const errors = trackErrors(page)
      await resetData(request)
      await asUser(request, user)
      await startFromHelp(page, locale, id)
      try {
        await steps(page, locale)
      } catch (e) {
        await page.screenshot({ path: `test-results/fail-${id}-${locale}.png` })
        throw e
      }
      await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
      await expect(card(page)).not.toContainText(EXPLAINED)
      await expect.poll(() => progressDone(request, user, id), { timeout: 20000 }).not.toBeNull()
      await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
      await expect(card(page)).toHaveCount(0)
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}

tour15('dashboard.alerts', STOCK_USER, async (page) => {
  await expectStep(page, 'alerts')
  await nextAny(page)
  await expectStep(page, 'expiring')
  await press(page, '[data-tour="dash-alert-expiring"]', /\/stock\/near-expiry/)
  await expectStep(page, 'page')
  await nextAny(page)
})

tour15('dashboard.kpis', STOCK_USER, async (page) => {
  await expectStep(page, 'kpis')
  await nextAny(page)
  await expectStep(page, 'stock')
  await press(page, '[data-tour="dash-kpi-stock"]', /\/stock/)
  await expectStep(page, 'page')
  await nextAny(page)
})

tour15('dashboard.charts', 'u-nouf', async (page) => {
  await expectStep(page, 'sales')
  await nextAny(page)
  await expectStep(page, 'stock')
  await nextAny(page)
})

tour15('dashboard.acceptRec', STOCK_USER, async (page, locale) => {
  await expectStep(page, 'menu')
  await menuTour(page, '[data-tour="dash-rec-first"] [data-row-menu]', 'dash-rec-accept')
  await expectStep(page, 'all')
  await press(page, '[data-tour="dash-all-recs"]', /\/assistant/)
  await historySteps(page, HIST[locale].accepted)
})

tour15('dashboard.editRec', STOCK_USER, async (page, locale) => {
  await expectStep(page, 'menu')
  await menuTour(page, '[data-tour="dash-rec-first"] [data-row-menu]', 'dash-rec-edit')
  await expectStep(page, 'fields')
  const input = page.locator('[data-tour="assist-edit-fields"] input:visible').first()
  const v = (await input.inputValue()).trim()
  const n = Number(v)
  await input.fill(v.includes('.') ? (n + 0.5).toFixed(2) : String(n > 1 ? n - 1 : n + 1))
  await nextAny(page)
  await expectStep(page, 'submit')
  await visibleTarget(page, 'assist-edit-submit').click()
  await historySteps(page, HIST[locale].edited)
})

tour15('dashboard.dismissRec', STOCK_USER, async (page, locale) => {
  await expectStep(page, 'menu')
  await menuTour(page, '[data-tour="dash-rec-first"] [data-row-menu]', 'dash-rec-dismiss')
  await expectStep(page, 'reason')
  await nextAny(page)
  await expectStep(page, 'submit')
  await visibleTarget(page, 'assist-dismiss-submit').click()
  await historySteps(page, HIST[locale].dismissed)
})

tour15('dashboard.newRfq', BUYER, async (page) => {
  await expectStep(page, 'open')
  await press(page, '[data-tour="dash-new-rfq"]', /\/rfq\/new/)
  await expectStep(page, 'form')
  await nextAny(page)
})

tour15('dashboard.uploadShortage', BUYER, async (page) => {
  // Below lg the Page actions row has no secondary button: the step shows its «wide screens» note instead.
  test.skip((page.viewportSize()?.width ?? 1440) < 1024, 'wide screens only')
  await expectStep(page, 'open')
  await press(page, '[data-tour="dash-upload-shortage"]', /\/rfq\/new\?from=upload/)
  await expectStep(page, 'form')
  await nextAny(page)
})

tour15('dashboard.repeatOrder', BUYER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-purchasing').click()
  await expectStep(page, 'open')
  await press(page, '[data-tour="dash-tab-action"]', /\/purchase-orders\/completed/)
  await expectStep(page, 'list')
  await nextAny(page)
})

tour15('dashboard.decisions', BUYER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-purchasing').click()
  await expectStep(page, 'decisions')
  await nextAny(page)
  await expectStep(page, 'open')
  await press(page, '[data-tour="dash-decisions"] a[href]', /\/(compare|receiving)/)
  await expectStep(page, 'page')
  await nextAny(page)
})

tour15('dashboard.stockAlerts', BUYER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-purchasing').click()
  await expectStep(page, 'alerts')
  await nextAny(page)
  await expectStep(page, 'product')
  await press(page, '[data-tour="dash-stock-alerts"] a[href*="/stock/products/"]', /\/stock\/products\//)
  await expectStep(page, 'page')
  await nextAny(page)
})

tour15('dashboard.rfqAll', BUYER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-purchasing').click()
  await expectStep(page, 'open')
  await press(page, '[data-tour="dash-rfq-all"]', /\/(rfq|assistant)/)
  await expectStep(page, 'page')
  await nextAny(page)
})

tour15('dashboard.poRow', BUYER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-purchasing').click()
  await expectStep(page, 'orders')
  await nextAny(page)
  await expectStep(page, 'menu')
  await menuTour(page, '[data-tour="dash-po-table"] [data-row-menu]', 'dash-po-open')
  await expect(page).toHaveURL(/\/purchase-orders\//, { timeout: 60000 }) // first dev compile
  await expectStep(page, 'page')
  await nextAny(page)
})

tour15('dashboard.listProduct', SELLER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-sales').click()
  await expectStep(page, 'open')
  await press(page, '[data-tour="dash-tab-action"]', /\/listings/)
  await expectStep(page, 'sheet')
  await nextAny(page)
})

tour15('dashboard.sendOffer', SELLER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-sales').click()
  await expectStep(page, 'incoming')
  await nextAny(page)
  await expectStep(page, 'send')
  await press(page, '[data-tour="dash-incoming"] a[href*="offer="]', /offer=/)
  await expectStep(page, 'sheet')
  await nextAny(page)
})

tour15('dashboard.shipping', SELLER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-sales').click()
  await expectStep(page, 'shipping')
  await nextAny(page)
  await expectStep(page, 'open')
  await press(page, '[data-tour="dash-shipping"] a[href]', /\/sales-orders\//)
  await expectStep(page, 'page')
  await nextAny(page)
})

tour15('dashboard.soRow', SELLER, async (page) => {
  await expectStep(page, 'tab')
  await visibleTarget(page, 'dash-tab-sales').click()
  await expectStep(page, 'orders')
  await nextAny(page)
  await expectStep(page, 'menu')
  await menuTour(page, '[data-tour="dash-so-table"] [data-row-menu]', 'dash-so-open')
  await expect(page).toHaveURL(/\/sales-orders\//, { timeout: 60000 }) // first dev compile
  await expectStep(page, 'page')
  await nextAny(page)
})
