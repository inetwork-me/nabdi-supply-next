// Smart assistant (Wave 2): tabs route, the AR/EN switch keeps the tab, the math sheet opens, deep links open overlays,
// accepting a list card shows the toast, removes the card and drops the sidebar badge, then edit and dismiss; the
// actions are serialised (parallel accepts make one RFQ) and validate edits. Data is reset after the run.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { DIR, SWITCH_TO, mainNav, trackErrors } from './helpers.mjs'

const M = {
  ar: JSON.parse(readFileSync(new URL('../../messages/ar/assistant.json', import.meta.url), 'utf8')),
  en: JSON.parse(readFileSync(new URL('../../messages/en/assistant.json', import.meta.url), 'utf8')),
}
const TABS = [
  { key: 'recommendations', path: '/assistant' },
  { key: 'analysis', path: '/assistant/analysis' },
  { key: 'history', path: '/assistant/history' },
]
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const NAV_LABEL = { ar: 'المساعد الذكي', en: 'Smart assistant' }
const navLink = (page, locale, count) =>
  mainNav(page, locale).getByRole('link', { name: new RegExp(`^${esc(NAV_LABEL[locale])}${count == null ? '' : `\\s*${count}`}$`) })
// Same list as src/lib/server/repo.js COLLECTIONS (server-only, can't be imported here).
const COLLECTIONS = [
  'org', 'users', 'roles', 'settings', 'providers', 'products', 'batches', 'movements', 'stockDocs', 'listings',
  'marketOffers', 'marketStats', 'cart', 'rfqs', 'rfqOffers', 'purchaseOrders', 'receipts', 'returns', 'salesOrders',
  'invoices', 'payments', 'recommendations', 'notifications', 'helpTopics', 'articles', 'tickets', 'helpContact', 'periodStats',
]
/**
 * Reset the demo data, then read every collection once through a Route Handler so data/db is seeded again.
 * Workaround (see report): in dev the pages keep their own store module whose "already seeded" cache survives a reset
 * made by the API route, so their next read hits ENOENT until the files exist again.
 */
async function reset(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
  for (const c of COLLECTIONS) await request.get(`/api/${c}`)
}

for (const locale of ['ar', 'en']) {
  const t = M[locale]
  test.describe(`assistant · ${locale}`, () => {
    test('each tab routes and is selected', async ({ page }) => {
      const errors = trackErrors(page)
      await page.goto(`/${locale}/assistant`)
      await expect(page.getByRole('heading', { level: 1, name: t.title })).toBeVisible()
      for (const tab of [TABS[1], TABS[2], TABS[0]]) {
        await page.getByRole('tab', { name: t.tabs[tab.key] }).click()
        await expect(page).toHaveURL(new RegExp(`/${locale}${esc(tab.path)}/?(\\?.*)?$`))
        await expect(page.getByRole('tab', { name: t.tabs[tab.key] })).toHaveAttribute('aria-selected', 'true')
      }
      await expect(page.getByRole('heading', { level: 3 }).first()).toBeVisible()
      expect(errors).toEqual([])
    })

    test('the language switch keeps the tab and its filters', async ({ page }) => {
      const other = locale === 'ar' ? 'en' : 'ar'
      await page.goto(`/${locale}/assistant/history?outcome=accepted`, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: SWITCH_TO[locale] }).click()
      await expect(page).toHaveURL(new RegExp(`/${other}/assistant/history\\?outcome=accepted$`))
      await expect(page.locator('html')).toHaveAttribute('dir', DIR[other])
      await expect(page.getByRole('tab', { name: M[other].tabs.history })).toHaveAttribute('aria-selected', 'true')
    })

    test('the math sheet opens from a card', async ({ page }) => {
      await page.goto(`/${locale}/assistant`)
      await page.getByRole('button', { name: t.card.seeMath }).first().click()
      const sheet = page.getByRole('dialog')
      await expect(sheet).toBeVisible()
      await expect(sheet.getByText(t.math.yourSales, { exact: true })).toBeVisible()
      await expect(sheet.getByRole('button', { name: t.math.edit, exact: true })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(sheet).toBeHidden()
    })

    test('deep link ?rec=&open= opens the overlay; closing clears the params', async ({ page }) => {
      await page.goto(`/${locale}/assistant?rec=rec-071&open=edit`)
      const dialog = page.getByRole('dialog', { name: t.edit.title })
      await expect(dialog).toBeVisible()
      await expect(dialog.getByLabel(t.edit.discount)).toHaveValue('15')
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(page).toHaveURL(new RegExp(`/${locale}/assistant/?$`))
      await page.goto(`/${locale}/assistant?rec=rec-068&open=math`)
      await expect(page.getByRole('dialog').getByText(t.math.yourSales, { exact: true })).toBeVisible()
    })

    test('?type=near-expiry selects the near-expiry pill; ?state previews the states', async ({ page }) => {
      await page.goto(`/${locale}/assistant?type=near-expiry`)
      await expect(page.getByRole('tab', { name: new RegExp(`^${esc(t.types.nearExpiry.split('{')[0].trim())}`) })).toHaveAttribute('aria-selected', 'true')
      await page.goto(`/${locale}/assistant?state=empty`)
      await expect(page.getByText(t.empty.title)).toBeVisible()
      await page.goto(`/${locale}/assistant/history?state=error`)
      await expect(page.locator('[data-slot="alert"][role="alert"]')).toContainText(t.error.title)
    })

    // v1.5: «All time» stays picked (the hook used to drop 'all', so the period fell back to 30 days).
    test('history period «all time» stays picked', async ({ page }) => {
      await page.goto(`/${locale}/assistant/history`)
      const rows = page.getByRole('table').getByRole('row')
      await expect.poll(() => rows.count()).toBeGreaterThan(1)
      const field = page.getByRole('combobox', { name: t.history.periodLabel })
      await field.click()
      await page.getByRole('option', { name: t.history.period.all }).click()
      await expect(page).toHaveURL(/period=all/)
      await expect(field).toContainText(t.history.period.all)
    })

    test('analysis rows open the math sheet', async ({ page }) => {
      await page.goto(`/${locale}/assistant/analysis`)
      await page.getByRole('table').getByRole('row').nth(1).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expect(page.getByRole('dialog').getByText(t.math.yourSales, { exact: true })).toBeVisible()
    })
  })
}

// Writes: desktop project only, in order, on fresh (seeded) data; reset afterwards. No reset before: a reset while the
// other project's pages read can fail those reads (store race, see report).
test.describe('assistant · writes', () => {
  test.describe.configure({ mode: 'serial' })
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, 'writes run once (desktop)')
  // Hooks still run in the project whose tests are skipped: only the desktop worker resets.
  test.afterAll(async ({ request }, info) => { if ((info.project.use.viewport?.width ?? 0) >= 1024) await reset(request) })

  const t = M.ar

  test('accept a list card → toast, the card leaves, the badge drops', async ({ page }) => {
    await page.goto('/ar/assistant')
    await expect(navLink(page, 'ar', 6)).toBeVisible()
    const card = page.getByRole('article', { name: 'اعرض 380 علبة مسحات كحولية' })
    await card.getByRole('button', { name: t.card.primary.list }).click()
    await expect(page.getByText('انعرضت 380 علبة مسحات كحولية بالسوق')).toBeVisible()
    await expect(card).toHaveCount(0)
    await expect(navLink(page, 'ar', 5)).toBeVisible()
    await expect(page.getByText(t.list.showing.replace('{shown}', '8').replace('{total}', '17'))).toBeVisible()
  })

  test('edit a list card, then dismiss another', async ({ page }) => {
    await page.goto('/ar/assistant')
    const thermo = page.getByRole('article', { name: /ميزان حرارة رقمي/ })
    await thermo.getByRole('button', { name: t.card.edit }).click()
    const dialog = page.getByRole('dialog', { name: t.edit.title })
    await dialog.getByLabel(t.edit.quantity).fill('99')
    await expect(dialog.getByText(/الكمية أكثر من الفائض/)).toBeVisible()
    await dialog.getByLabel(t.edit.quantity).fill('30')
    await dialog.getByRole('button', { name: t.edit.submit }).click()
    await expect(page.getByText(/انعرضت 30 جهاز ميزان حرارة رقمي بالسوق/)).toBeVisible()
    await expect(thermo).toHaveCount(0)

    const syringes = page.getByRole('article', { name: /سرنجات 5 مل/ })
    await syringes.getByRole('button', { name: t.card.dismiss }).click()
    const dd = page.getByRole('dialog', { name: t.dismiss.title })
    await expect(dd.getByRole('combobox', { name: t.dismiss.reason })).toHaveText(t.dismiss.reasons.otherPlan)
    await dd.getByRole('button', { name: t.dismiss.submit, exact: true }).click()
    await expect(page.getByText(t.toast.dismissed)).toBeVisible()
    await expect(syringes).toHaveCount(0)

    await page.getByRole('tab', { name: t.tabs.history }).click()
    await expect(page.getByRole('row', { name: /ميزان حرارة رقمي.*تعديل لـ 30/ })).toBeVisible()
  })

  const post = (request, name, data) => request.post(`/api/actions/assistant/${name}`, { data })

  test('three parallel accepts on a reorder card make exactly one RFQ; the others get 409 recNotOpen', async ({ request }) => {
    const res = await Promise.all([0, 1, 2].map(() => post(request, 'accept', { id: 'rec-070' })))
    const statuses = res.map((r) => r.status()).sort()
    expect(statuses).toEqual([200, 409, 409])
    for (const r of res.filter((x) => x.status() === 409)) expect((await r.json()).error).toBe('recNotOpen')
    const ok = await res.find((r) => r.status() === 200).json()
    expect(ok.result.href).toBe(`/rfq/new?draft=${ok.result.rfqId}`)
    const rfqs = await (await request.get('/api/rfqs?recommendationId=rec-070')).json()
    expect(rfqs).toHaveLength(1)
    expect(rfqs[0].status).toBe('draft')
  })

  test('edits are validated: above the ceiling, nothing changed, no field', async ({ request }) => {
    // rec-081 list chlorhexidine: price band 28.08–35.35 SAR, suggested 34.00
    let r = await post(request, 'edit', { id: 'rec-081', priceHalalas: 3600 })
    expect([r.status(), (await r.json()).error]).toEqual([400, 'priceAboveCeiling'])
    r = await post(request, 'edit', { id: 'rec-081', qty: 120, priceHalalas: 3400 })
    expect([r.status(), (await r.json()).error]).toEqual([400, 'invalidBody'])
    r = await post(request, 'edit', { id: 'rec-081' })
    expect([r.status(), (await r.json()).error]).toEqual([400, 'invalidBody'])
    const card = (await (await request.get('/api/recommendations?id=rec-081')).json())[0]
    expect(card.status).toBe('open')
  })

  test('accepting a drop-price card sets the batch deal price', async ({ request }) => {
    const r = await post(request, 'edit', { id: 'rec-068', discountPct: 15 })
    expect(r.status()).toBe(200)
    const { result } = await r.json()
    const batch = (await (await request.get('/api/batches?id=B-2609-0233')).json())[0]
    expect(batch.dealPriceHalalas).toBeGreaterThan(0)
    const listing = (await (await request.get(`/api/listings?id=${result.listingId ?? ''}`)).json())[0]
    if (listing) expect(batch.dealPriceHalalas).toBe(listing.priceHalalas)
    expect(result.href.startsWith('/listings/lst-') || result.href.startsWith('/stock/batches?q=')).toBe(true)
  })
})
