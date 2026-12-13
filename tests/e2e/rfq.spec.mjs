// RFQs (Wave 3): tabs route and stay selected, AR/EN switch keeps the tab, the RFQ detail opens, old Dashboard URLs
// redirect, then the writes (desktop only, serial): send a draft (flow 1), submit an offer on an incoming RFQ (flow 2),
// close an RFQ. Data is reset before and after the writes.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { DIR, SWITCH_TO, mainNav, trackErrors } from './helpers.mjs'

const M = {
  ar: JSON.parse(readFileSync(new URL('../../messages/ar/rfq.json', import.meta.url), 'utf8')),
  en: JSON.parse(readFileSync(new URL('../../messages/en/rfq.json', import.meta.url), 'utf8')),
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
const rfq = async (request, id) => (await (await request.get(`/api/rfqs?id=${id}`)).json())
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** Toast text with an id (ids are wrapped in LTR isolates). */
const toastRe = (tmpl, id) => new RegExp(reEsc(tmpl).replace(reEsc('{id}'), `[\u2066\u2068]?${reEsc(id)}[\u2069]?`))
const first = (x) => (Array.isArray(x) ? x[0] : x?.data?.[0] ?? x?.items?.[0] ?? x)

for (const locale of ['ar', 'en']) {
  const t = M[locale]
  test.describe(`rfq · ${locale}`, () => {
    test('each tab routes and is selected', async ({ page }) => {
      const errors = trackErrors(page)
      await page.goto(`/${locale}/rfq`)
      await expect(page.getByRole('heading', { level: 1, name: t.title })).toBeVisible()
      await page.getByRole('tab', { name: t.tabs.incoming }).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/rfq/incoming/?(\\?.*)?$`))
      await expect(page.getByRole('tab', { name: t.tabs.incoming })).toHaveAttribute('aria-selected', 'true')
      await page.getByRole('tab', { name: t.tabs.mine }).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/rfq/?(\\?.*)?$`))
      await expect(page.getByRole('tab', { name: t.tabs.mine })).toHaveAttribute('aria-selected', 'true')
      expect(errors).toEqual([])
    })

    test('the language switch keeps the tab', async ({ page }) => {
      const other = locale === 'ar' ? 'en' : 'ar'
      await page.goto(`/${locale}/rfq/incoming`, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: SWITCH_TO[locale] }).click()
      await expect(page).toHaveURL(new RegExp(`/${other}/rfq/incoming/?$`))
      await expect(page.locator('html')).toHaveAttribute('dir', DIR[other])
      await expect(page.getByRole('tab', { name: M[other].tabs.incoming })).toHaveAttribute('aria-selected', 'true')
    })

    test('RFQ detail and New RFQ open', async ({ page }) => {
      const errors = trackErrors(page)
      await page.goto(`/${locale}/rfq/RFQ-1448-058`)
      await expect(page.getByRole('heading', { level: 1 })).toContainText('RFQ-1448-058')
      await expect(page.getByRole('button', { name: t.actions.compareOffers }).first()).toBeVisible()
      await page.goto(`/${locale}/rfq/new`)
      await expect(page.getByRole('button', { name: t.actions.sendRfq })).toBeVisible()
      expect(errors).toEqual([])
    })
  })
}

test.describe('old URLs redirect', () => {
  test('/rfq?new=1&from=upload → /rfq/new?from=upload', async ({ page }) => {
    await page.goto('/ar/rfq?new=1&from=upload')
    await expect(page).toHaveURL(/\/ar\/rfq\/new\?from=upload$/)
  })
  test('/rfq?tab=incoming&rfq=…&sheet=offer → /rfq/incoming?offer=…', async ({ page }) => {
    await page.goto('/ar/rfq?tab=incoming&rfq=RFQ-1448-061&sheet=offer')
    await expect(page).toHaveURL(/\/ar\/rfq\/incoming\?offer=RFQ-1448-061$/)
    await expect(page.getByRole('dialog')).toBeVisible()
  })
  test('a draft detail opens the editor', async ({ page }) => {
    await page.goto('/en/rfq/RFQ-1448-055')
    await expect(page).toHaveURL(/\/en\/rfq\/new\?draft=RFQ-1448-055$/)
  })
})

test.describe('writes', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)'))
  test.beforeAll(async ({ request }, info) => { if (info.project.name === 'desktop') await reset(request) })
  test.afterAll(async ({ request }, info) => { if (info.project.name === 'desktop') await reset(request) })

  test('flow 1: send a draft → it is sent to the market', async ({ page, request }) => {
    const t = M.en
    const errors = trackErrors(page)
    await page.goto('/en/rfq/new?draft=RFQ-1448-055')
    await page.getByRole('button', { name: t.actions.sendRfq }).click()
    const dialog = page.getByRole('dialog', { name: t.send.title })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: t.actions.sendRfq }).click()
    await expect(page.getByText(toastRe(t.toasts_proposed.sent, 'RFQ-1448-055'))).toBeVisible()
    await expect(page).toHaveURL(/\/en\/rfq\/?$/)
    const r = first(await rfq(request, 'RFQ-1448-055'))
    expect(r.status).toBe('sent')
    expect(r.sentAt).toBeTruthy()
    expect(errors).toEqual([])
  })

  test('flow 2: submit an offer on an incoming RFQ', async ({ page, request }) => {
    const t = M.ar
    const errors = trackErrors(page)
    await page.goto('/ar/rfq/incoming?offer=RFQ-1448-061')
    // Sidebar badge = incoming RFQs awaiting my offer.
    await expect(mainNav(page, 'ar').getByRole('link', { name: /^طلبات التسعير\s*3$/ })).toBeVisible()
    const sheet = page.getByRole('dialog')
    await expect(sheet).toBeVisible()
    await sheet.getByRole('button', { name: t.actions.sendOffer }).click()
    await expect(page.getByText(toastRe(t.toasts_proposed.offerSent, 'RFQ-1448-061'))).toBeVisible()
    await expect(mainNav(page, 'ar').getByRole('link', { name: /^طلبات التسعير\s*2$/ })).toBeVisible()
    const r = first(await rfq(request, 'RFQ-1448-061'))
    expect(r.myStatus).toBe('submitted')
    const offers = await (await request.get('/api/rfqOffers?rfqId=RFQ-1448-061')).json()
    const list = Array.isArray(offers) ? offers : offers.data ?? offers.items ?? []
    expect(list.some((o) => o.providerId === 'org' && o.status === 'submitted')).toBe(true)
    // A second submit is refused.
    const again = await request.post('/api/actions/rfq/submit-offer', { data: { rfqId: 'RFQ-1448-061', offer: list[0] } })
    expect(again.status()).toBeGreaterThanOrEqual(400)
    expect(errors).toEqual([])
  })

  test('close an RFQ from its detail', async ({ page, request }) => {
    const t = M.en
    await page.goto('/en/rfq/RFQ-1448-062?close=1')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: t.actions.closeRfq }).click()
    await expect(page.getByText(toastRe(t.toasts_proposed.closed, 'RFQ-1448-062'))).toBeVisible()
    expect(first(await rfq(request, 'RFQ-1448-062')).status).toBe('closed')
  })
})

