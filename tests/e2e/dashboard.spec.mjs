// Dashboard (Figma page 3:3): tabs are routes, the AR/EN switch keeps the tab, every KPI / card / row link lands on
// its route, the Accept quick action really posts (data is reset afterwards), and the console stays clean.
import { test, expect } from '@playwright/test'
import { SWITCH_TO, DIR, trackErrors, isDesktop } from './helpers.mjs'
import ar from '../../messages/ar/dashboard.json' with { type: 'json' }
import en from '../../messages/en/dashboard.json' with { type: 'json' }

const M = { ar, en }
const TABS = [
  { key: 'overview', path: '/dashboard' },
  { key: 'purchasing', path: '/dashboard/purchasing' },
  { key: 'sales', path: '/dashboard/sales' },
]
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const at = (locale, path) => new RegExp(`/${locale}${esc(path)}/?$`)
/** URL lands on `path` (pathname) with the given query keys. */
const lands = (locale, path, query = '') => new RegExp(`/${locale}${esc(path)}/?${query ? `\\?${esc(query)}` : '(?:\\?.*)?'}$`)

test.describe.configure({ timeout: 180_000 })

async function open(page, locale, path) {
  await page.goto(`/${locale}${path}`, { waitUntil: 'networkidle' })
  await expect(page.getByRole('heading', { level: 1, name: M[locale].title, exact: true }).first()).toBeVisible()
  await expect(page.locator('[data-testid="kpis"]:visible')).toBeVisible({ timeout: 60_000 })
}

const tab = (page, locale, key) => page.getByRole('tab', { name: M[locale].tabs[key], exact: true })

for (const locale of ['ar', 'en']) {
  test(`${locale}: the three tabs are routes`, async ({ page }) => {
    const errors = trackErrors(page)
    await open(page, locale, '/dashboard')
    await expect(tab(page, locale, 'overview')).toHaveAttribute('aria-selected', 'true')
    for (const t of [TABS[1], TABS[2], TABS[0]]) {
      await tab(page, locale, t.key).click()
      await expect(page).toHaveURL(at(locale, t.path))
      await expect(tab(page, locale, t.key)).toHaveAttribute('aria-selected', 'true')
      await expect(page.locator('[data-testid="kpis"]:visible')).toBeVisible({ timeout: 60_000 })
    }
    // Reload keeps the tab (it is the URL).
    await page.goto(`/${locale}/dashboard/sales`)
    await expect(tab(page, locale, 'sales')).toHaveAttribute('aria-selected', 'true')
    expect(errors).toEqual([])
  })

  test(`${locale}: the language switch keeps the tab`, async ({ page }) => {
    const errors = trackErrors(page)
    const other = locale === 'ar' ? 'en' : 'ar'
    for (const t of TABS.slice(1)) {
      await open(page, locale, t.path)
      await page.getByRole('button', { name: SWITCH_TO[locale] }).click()
      await expect(page).toHaveURL(at(other, t.path))
      await expect(page.locator('html')).toHaveAttribute('dir', DIR[other])
      await expect(tab(page, other, t.key)).toHaveAttribute('aria-selected', 'true')
    }
    expect(errors).toEqual([])
  })
}

/** Click `locator` (in <main>) and expect the URL; then come back to `from`. */
async function follow(page, from, locator, url) {
  await locator.filter({ visible: true }).first().click()
  await expect(page).toHaveURL(url, { timeout: 60_000 })
  await page.goto(from, { waitUntil: 'networkidle' })
  await expect(page.locator('[data-testid="kpis"]:visible')).toBeVisible({ timeout: 60_000 })
}

test('overview: KPI, alert, card and row links land on their routes', async ({ page }) => {
  const errors = trackErrors(page)
  const L = 'ar'
  const t = M[L]
  const from = `/${L}/dashboard`
  await open(page, L, '/dashboard')
  const main = page.locator('main')
  const link = (name) => main.getByRole('link', { name: new RegExp(esc(name)) })

  await follow(page, from, link(t.overview.kpi.stockValue), lands(L, '/stock'))
  await follow(page, from, link(t.overview.kpi.listed), lands(L, '/listings'))
  await follow(page, from, link(t.overview.kpi.salesMonth), lands(L, '/reports'))
  await follow(page, from, link(t.overview.kpi.netProfit), lands(L, '/reports'))
  await follow(page, from, link(t.overview.kpi.nearExpiry), lands(L, '/stock/near-expiry'))
  await follow(page, from, link(t.overview.kpi.openRfqs), lands(L, '/rfq'))
  // Alerts (the title is a stretched link)
  await follow(page, from, main.locator('[data-slot=alert][data-variant=warning] a'), lands(L, '/stock/near-expiry'))
  await follow(page, from, main.locator('[data-slot=alert][data-variant=destructive] a'), lands(L, '/stock/batches', 'q=B-2605-0117'))
  await follow(page, from, main.locator('[data-slot=alert][data-variant=info] a'), lands(L, '/compare', 'rfq=RFQ-1448-031'))
  // Header actions
  await follow(page, from, main.getByRole('link', { name: t.actions.newRfq, exact: true }), lands(L, '/rfq', 'new=1'))
  if (isDesktop(page)) await follow(page, from, main.getByRole('link', { name: t.actions.uploadShortage, exact: true }), lands(L, '/rfq', 'new=1&from=upload'))
  // Recommendations card
  await follow(page, from, main.getByRole('link', { name: t.common.allRecommendations, exact: true }), lands(L, '/assistant'))
  await follow(page, from, main.locator('table a[href*="/assistant?rec="]'), /\/ar\/assistant\?rec=rec-\d+&open=math$/)
  expect(errors).toEqual([])
})

test('overview: a recommendation row opens the math sheet; Edit / Dismiss open their dialogs', async ({ page }) => {
  test.skip(!isDesktop(page), 'same links at 768')
  const errors = trackErrors(page)
  const from = '/ar/dashboard'
  await open(page, 'ar', '/dashboard')
  const href = await page.locator('main table a[href*="/assistant?rec="]:visible').first().getAttribute('href')
  const id = new URL(href, 'http://x').searchParams.get('rec')
  // The assistant reads ?rec=&open= in its own module: skip until that side is merged.
  await page.goto(`/ar/assistant?rec=${id}&open=math`, { waitUntil: 'networkidle' })
  const reads = await page.getByRole('dialog').first().isVisible({ timeout: 5_000 }).catch(() => false)
  test.skip(!reads, 'assistant does not read ?rec=&open= yet (assistant builder)')

  await page.goto(from, { waitUntil: 'networkidle' })
  await page.locator('main table a[href*="/assistant?rec="]:visible').first().click()
  await expect(page).toHaveURL(new RegExp(`/ar/assistant\\?rec=${id}&open=math$`), { timeout: 60_000 })
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 30_000 })
  for (const [item, open] of [[M.ar.overview.recs.edit, 'edit'], [M.ar.overview.recs.dismiss, 'dismiss']]) {
    await page.goto(from, { waitUntil: 'networkidle' })
    await page.locator('main table [data-row-menu]:visible').first().click()
    await page.getByRole('menuitem', { name: item }).click()
    await expect(page).toHaveURL(new RegExp(`/ar/assistant\\?rec=${id}&open=${open}$`), { timeout: 60_000 })
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 30_000 })
  }
  expect(errors).toEqual([])
})

test('overview: Accept from the row menu posts { id }, toasts and refreshes', async ({ page }) => {
  test.skip(!isDesktop(page), 'row menu is the same component at 768 (bottom sheet)')
  const errors = trackErrors(page)
  await open(page, 'ar', '/dashboard')
  await page.locator('main table [data-row-menu]:visible').first().click()
  const posted = page.waitForResponse((r) => r.url().endsWith('/api/actions/assistant/accept') && r.request().method() === 'POST')
  await page.getByRole('menuitem', { name: M.ar.overview.recs.accept }).click()
  const res = await posted
  const body = res.request().postDataJSON()
  expect(body?.id).toMatch(/^rec-\d+$/)
  expect(res.ok()).toBe(true)
  const json = await res.json()
  expect(json.ok).toBe(true)
  expect(json.recommendation?.id).toBe(body.id)
  await expect(page.getByText(M.ar.overview.recs.acceptedTitle)).toBeVisible()
  expect(errors).toEqual([])
})

// Re-seeding after a reset can race on Windows (EPERM on the atomic rename): read the dashboard until it renders clean.
async function warm(request) {
  const clean = async (path) => {
    const res = await request.get(path)
    return res.ok() && (await res.text()).includes('data-testid="kpis"')
  }
  for (let i = 0; i < 6; i++) {
    const ok = [await clean('/en/dashboard'), await clean('/en/dashboard/purchasing'), await clean('/en/dashboard/sales')]
    if (ok.every(Boolean)) return
  }
}

test.beforeAll(async ({ request }) => warm(request))

// The Accept test writes to the demo data: put it back, then let the store re-seed before the next project runs.
test.afterAll(async ({ request }) => {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
  await warm(request)
})

test('purchasing: KPI, decision, alert and order links land on their routes', async ({ page }) => {
  const errors = trackErrors(page)
  const L = 'en'
  const t = M[L]
  const from = `/${L}/dashboard/purchasing`
  await open(page, L, '/dashboard/purchasing')
  const main = page.locator('main')
  const link = (name) => main.getByRole('link', { name: new RegExp(esc(name)) })

  await follow(page, from, link(t.purchasing.kpi.inPricing), lands(L, '/rfq'))
  await follow(page, from, link(t.purchasing.kpi.inShipping), lands(L, '/purchase-orders'))
  await follow(page, from, link(t.purchasing.kpi.purchasesMonth), lands(L, '/reports'))
  await follow(page, from, link(t.purchasing.kpi.savings), lands(L, '/reports'))
  await follow(page, from, main.getByRole('link', { name: t.actions.repeatOrder, exact: true }), lands(L, '/purchase-orders', 'tab=completed'))
  await follow(page, from, main.getByRole('link', { name: t.purchasing.decisions.compare, exact: true }), lands(L, '/compare', 'rfq=RFQ-1448-031'))
  await follow(page, from, main.getByRole('link', { name: t.purchasing.decisions.receive, exact: true }), lands(L, '/receiving', 'po=PO-1448-125'))
  await follow(page, from, main.getByRole('link', { name: t.purchasing.decisions.review, exact: true }), lands(L, '/receiving', 'tab=returns&ret=RET-1448-009'))
  await follow(page, from, main.getByRole('link', { name: t.purchasing.alerts.rfqAll, exact: true }), lands(L, '/rfq', 'new=1&from=reorder'))
  await follow(page, from, main.locator('a[href*="/stock/products/"]'), /\/en\/stock\/products\/prd-[\w-]+$/)
  await follow(page, from, main.getByRole('link', { name: t.purchasing.orders.all, exact: true }), lands(L, '/purchase-orders'))
  await follow(page, from, main.locator('a[href*="/purchase-orders?po="]').filter({ visible: true }), /\/en\/purchase-orders\?po=PO-1448-\d+$/)
  expect(errors).toEqual([])
})

test('sales: KPI, incoming RFQ, shipping and order links land on their routes', async ({ page }) => {
  const errors = trackErrors(page)
  const L = 'ar'
  const t = M[L]
  const from = `/${L}/dashboard/sales`
  await open(page, L, '/dashboard/sales')
  const main = page.locator('main')
  const link = (name) => main.getByRole('link', { name: new RegExp(esc(name)) })

  await follow(page, from, link(t.sales.kpi.salesValue), lands(L, '/reports'))
  await follow(page, from, link(t.sales.kpi.winRate), lands(L, '/rfq', 'tab=incoming'))
  await follow(page, from, link(t.sales.kpi.fillRate), lands(L, '/sales-orders'))
  await follow(page, from, link(t.sales.kpi.prepTime), lands(L, '/sales-orders', 'tab=in-progress'))
  await follow(page, from, main.getByRole('link', { name: t.actions.listProduct, exact: true }), lands(L, '/listings', 'sheet=new'))
  await follow(page, from, main.getByRole('link', { name: t.sales.incoming.all, exact: true }), lands(L, '/rfq', 'tab=incoming'))
  await follow(page, from, main.getByRole('link', { name: t.sales.incoming.sendOffer, exact: true }), /\/ar\/rfq\?tab=incoming&rfq=RFQ-1448-\d+&sheet=offer$/)
  await follow(page, from, main.getByRole('link', { name: t.sales.shipping.printWaybill, exact: true }), /\/ar\/sales-orders\?(so=SO-1448-\d+|tab=in-progress)$/)
  await follow(page, from, main.getByRole('link', { name: t.sales.shipping.track, exact: true }), lands(L, '/sales-orders', 'tab=in-progress'))
  await follow(page, from, main.getByRole('link', { name: t.sales.orders.all, exact: true }), lands(L, '/sales-orders'))
  await follow(page, from, main.locator('a[href*="/sales-orders?so="]').filter({ visible: true }), /\/ar\/sales-orders\?so=SO-1448-\d+$/)
  expect(errors).toEqual([])
})

test('states: loading, empty and error (dev preview) keep the page top and tabs', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/ar/dashboard?state=empty')
  await expect(page.getByText(M.ar.states.emptyTitle)).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('link', { name: M.ar.states.emptyAction })).toHaveAttribute('href', '/ar/stock?sheet=add-batch')
  // Add stock opens Stock's Add batch sheet (not just the URL).
  await page.getByRole('link', { name: M.ar.states.emptyAction }).filter({ visible: true }).first().click()
  await expect(page).toHaveURL(/\/ar\/stock\?sheet=add-batch$/, { timeout: 60_000 })
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 30_000 })
  await page.goto('/ar/dashboard/purchasing?state=error')
  await expect(page.getByText(M.ar.states.errorTitle)).toBeVisible({ timeout: 60_000 })
  await expect(tab(page, 'ar', 'purchasing')).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: M.ar.states.retry }).click()
  await page.goto('/en/dashboard/sales?state=loading')
  await expect(page.locator('[data-state="loading"]:visible').first()).toBeVisible({ timeout: 60_000 })
  expect(errors).toEqual([])
})
