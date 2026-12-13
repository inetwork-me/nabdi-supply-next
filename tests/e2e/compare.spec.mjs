// Compare prices (Wave 3): tabs route and stay selected, AR/EN switch keeps the tab, the comparison opens, the old
// Dashboard URL redirects, then the writes (desktop only, serial): award the pick on RFQ-057 (flow 3) → toast, PO opens at
// /purchase-orders/<id>; two parallel awards on RFQ-063 make one PO. Data is reset before and after the writes.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { DIR, SWITCH_TO, trackErrors } from './helpers.mjs'

const M = {
  ar: JSON.parse(readFileSync(new URL('../../messages/ar/compare.json', import.meta.url), 'utf8')),
  en: JSON.parse(readFileSync(new URL('../../messages/en/compare.json', import.meta.url), 'utf8')),
}
const COLLECTIONS = [
  'org', 'users', 'roles', 'settings', 'providers', 'products', 'batches', 'movements', 'stockDocs', 'listings',
  'marketOffers', 'marketStats', 'cart', 'rfqs', 'rfqOffers', 'purchaseOrders', 'receipts', 'returns', 'salesOrders',
  'invoices', 'payments', 'recommendations', 'notifications', 'helpTopics', 'articles', 'tickets', 'helpContact', 'periodStats',
]
async function reset(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
  for (const c of COLLECTIONS) await request.get(`/api/${c}`)
}
const list = async (request, url) => {
  const x = await (await request.get(url)).json()
  return Array.isArray(x) ? x : x.data ?? x.items ?? []
}

for (const locale of ['ar', 'en']) {
  const t = M[locale]
  test.describe(`compare · ${locale}`, () => {
    test('each tab routes and is selected', async ({ page }) => {
      const errors = trackErrors(page)
      await page.goto(`/${locale}/compare`)
      await expect(page.getByRole('heading', { level: 1, name: t.title })).toBeVisible()
      await page.getByRole('tab', { name: t.tabs.awarded }).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/compare/awarded/?(\\?.*)?$`))
      await expect(page.getByRole('tab', { name: t.tabs.awarded })).toHaveAttribute('aria-selected', 'true')
      await page.getByRole('tab', { name: t.tabs.awaiting }).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/compare/?(\\?.*)?$`))
      await expect(page.getByRole('tab', { name: t.tabs.awaiting })).toHaveAttribute('aria-selected', 'true')
      expect(errors).toEqual([])
    })

    test('the language switch keeps the tab', async ({ page }) => {
      const other = locale === 'ar' ? 'en' : 'ar'
      await page.goto(`/${locale}/compare/awarded`, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: SWITCH_TO[locale] }).click()
      await expect(page).toHaveURL(new RegExp(`/${other}/compare/awarded/?$`))
      await expect(page.locator('html')).toHaveAttribute('dir', DIR[other])
      await expect(page.getByRole('tab', { name: M[other].tabs.awarded })).toHaveAttribute('aria-selected', 'true')
    })

    test('the comparison opens with the award action', async ({ page }) => {
      const errors = trackErrors(page)
      await page.goto(`/${locale}/compare/RFQ-1448-058`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByRole('button', { name: t.actions.awardBest })).toBeVisible()
      expect(errors).toEqual([])
    })
  })
}

test('old URL /compare?rfq=<id> → /compare/<id>', async ({ page }) => {
  await page.goto('/ar/compare?rfq=RFQ-1448-058')
  await expect(page).toHaveURL(/\/ar\/compare\/RFQ-1448-058$/)
})

test('an unknown RFQ shows not found', async ({ page }) => {
  await page.goto('/en/compare/RFQ-0000-000')
  await expect(page.getByText(M.en.detail.notFound_proposed)).toBeVisible()
  await expect(page.getByRole('link', { name: M.en.title, exact: true }).last()).toBeVisible()
})

test.describe('writes', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)'))
  test.beforeAll(async ({ request }, info) => { if (info.project.name === 'desktop') await reset(request) })
  test.afterAll(async ({ request }, info) => { if (info.project.name === 'desktop') await reset(request) })

  test('flow 3: award the best offer → a PO opens at /purchase-orders/<id>', async ({ page, request }) => {
    const t = M.ar
    const errors = trackErrors(page)
    await page.goto('/ar/compare/RFQ-1448-057')
    await page.getByRole('button', { name: t.actions.awardBest }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: t.award.confirm }).click()
    await expect(page.getByText(/^رسّينا الطلب على /)).toBeVisible()
    const [r] = await list(request, '/api/rfqs?id=RFQ-1448-057')
    expect(r.status).toBe('awarded')
    expect(r.poId).toBeTruthy()
    const pos = await list(request, '/api/purchaseOrders?rfqId=RFQ-1448-057')
    expect(pos).toHaveLength(1)
    expect(pos[0]).toMatchObject({ id: r.poId, source: 'rfq', rfqId: 'RFQ-1448-057', offerId: r.awardedOfferId })
    const offers = await list(request, '/api/rfqOffers?rfqId=RFQ-1448-057')
    expect(offers.filter((o) => o.status === 'awarded').map((o) => o.id)).toEqual([r.awardedOfferId])
    expect(offers.filter((o) => o.id !== r.awardedOfferId).every((o) => o.status === 'declined')).toBe(true)
    // The awarded tab lists it; the PO opens.
    await page.goto(`/ar/purchase-orders/${r.poId}`)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(r.poId)
    expect(errors).toEqual([])
  })

  test('two parallel awards make one PO', async ({ request }) => {
    const offers = await list(request, '/api/rfqOffers?rfqId=RFQ-1448-063')
    const ids = offers.filter((o) => o.status === 'received').map((o) => o.id)
    expect(ids.length).toBeGreaterThanOrEqual(2)
    const [a, b] = await Promise.all([
      request.post('/api/actions/compare/award', { data: { rfqId: 'RFQ-1448-063', offerId: ids[0], notifyOthers: true } }),
      request.post('/api/actions/compare/award', { data: { rfqId: 'RFQ-1448-063', offerId: ids[1], notifyOthers: true } }),
    ])
    expect([a.status(), b.status()].sort()).toEqual([200, 409])
    expect(await list(request, '/api/purchaseOrders?rfqId=RFQ-1448-063')).toHaveLength(1)
  })
})
