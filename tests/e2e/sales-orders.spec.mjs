// Sales orders (Wave 4): tabs are routes, old Dashboard URLs redirect, and the writes (accept, ship, decline, cancel)
// go through the shared sales-orders-core. Writes run in the desktop project only, from the seed, and reset the demo
// data afterwards. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { MAIN_NAV, trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })

const TABS = [
  { path: '/sales-orders', ar: 'جديدة', en: 'New' },
  { path: '/sales-orders/in-progress', ar: 'قيد التنفيذ', en: 'In progress' },
  { path: '/sales-orders/completed', ar: 'مكتملة', en: 'Completed' },
]
const TITLE = { ar: 'طلبات البيع', en: 'Sales orders' }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)
/** Text with an id that may be wrapped in LTR isolate marks. */
const idRe = (s) => new RegExp(esc(s).replace(/(SO|SHP|B)-[\d-]+/g, (m) => `[\\u2066\\u200e]?${m}[\\u2069\\u200e]?`))
const rowLink = (page, id) => page.getByRole('table').getByRole('link', { name: new RegExp(`^${esc(id)} · `) })

async function resetData(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
}
const getJson = async (request, url) => (await request.get(url)).json()
const movementsOf = async (request, soId) => (await getJson(request, '/api/movements')).filter((m) => m.ref?.type === 'salesOrder' && m.ref.id === soId)

/** Click until `target` shows: the first click can land before hydration on a cold dev compile. */
async function clickUntil(trigger, target) {
  await expect(async () => {
    if (!(await target.isVisible())) await trigger.click({ timeout: 5_000 })
    await expect(target).toBeVisible({ timeout: 5_000 })
  }).toPass({ timeout: 40_000 })
}

test.describe.configure({ timeout: 180_000 })

for (const locale of ['ar', 'en']) {
  test(`tabs route and keep the page · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/sales-orders`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: TABS[0][locale], exact: true })).toHaveAttribute('aria-selected', 'true')
    for (const tab of [...TABS.slice(1), TABS[0]]) {
      await page.getByRole('tab', { name: tab[locale], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: tab[locale], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
      await expect(page.getByRole('table')).toBeVisible()
    }
    expect(errors).toEqual([])
  })
}

test('old Dashboard URLs redirect to the routes', async ({ page }) => {
  await page.goto('/en/sales-orders?so=SO-1448-070')
  await expect(page).toHaveURL(/\/en\/sales-orders\/SO-1448-070$/)
  await expect(page.getByRole('heading', { level: 1, name: idRe('Sales order SO-1448-070') })).toBeVisible()
  await page.goto('/ar/sales-orders?tab=in-progress')
  await expect(page).toHaveURL(/\/ar\/sales-orders\/in-progress$/)
  await expect(page.getByRole('tab', { name: 'قيد التنفيذ', exact: true })).toHaveAttribute('aria-selected', 'true')
})

test('New tab rows and the detail of SO-1448-074 (FEFO plan, totals)', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/en/sales-orders')
  const rows = page.getByRole('table').getByRole('row')
  await expect(rows.nth(1)).toContainText('SO-1448-072')
  await expect(rows.nth(1)).toContainText('2 hours left to reply')
  await expect(rows.nth(2)).toContainText('Awaiting your reply')
  await rowLink(page, 'SO-1448-074').click()
  await expect(page).toHaveURL(/\/en\/sales-orders\/SO-1448-074$/)
  await expect(page.getByRole('heading', { level: 1, name: idRe('Sales order SO-1448-074') })).toBeVisible()
  await expect(page.getByText('Reply before 1:40 PM today')).toBeVisible()
  // A new order shows the plan (nothing reserved yet): the line's batch B-2611-0457 first (as in Figma), then FEFO.
  await expect(page.getByText('Reserved from the earliest-expiring batches as soon as you accept')).toBeVisible()
  await expect(page.getByRole('table')).toContainText('B-2611-0457')
  await expect(page.getByText('SAR 1,842.30').first()).toBeVisible()
  await expect(page.getByText('SAR 1,290.00')).toBeVisible()
  expect(errors).toEqual([])
})

test.describe('writes (desktop, serial, from the seed)', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeEach(async ({ request }, info) => {
    test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)')
    await resetData(request)
  })
  test.afterAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })

  test('accept SO-1448-074: reserve movements, In progress, sidebar count drops', async ({ page, request }) => {
    await page.goto('/ar/sales-orders/SO-1448-074')
    const nav = page.getByRole('navigation', { name: MAIN_NAV.ar })
    await expect(nav.getByRole('link', { name: /^طلبات البيع\s*1$/ })).toBeVisible()
    await page.getByRole('button', { name: 'اقبل الطلب' }).first().click()
    await expect(page.getByText('قبلت طلب مجمع الشفاء الطبي')).toBeVisible()
    await expect(page.getByRole('button', { name: 'شوف الطلب' })).toBeVisible()
    await expect(page).toHaveURL(/\/ar\/sales-orders\/in-progress$/)
    // The badge counts the branch in view (Al Nakheel): its one new order is now accepted, so the badge is gone.
    await expect(nav.getByRole('link', { name: /^طلبات البيع$/ })).toBeVisible()
    await expect(rowLink(page, 'SO-1448-074')).toBeVisible()

    const so = await getJson(request, '/api/salesOrders/SO-1448-074')
    expect(so.status).toBe('accepted')
    expect(so.lines[0].picks).toEqual([{ batchId: 'B-2611-0457', qty: 60 }])
    const mv = await movementsOf(request, 'SO-1448-074')
    expect(mv.filter((m) => m.type === 'reserve').map((m) => [m.batchId, m.qty])).toEqual(expect.arrayContaining([['B-2611-0457', 60]]))
    expect(mv.every((m) => m.type === 'reserve' && m.qty > 0)).toBe(true)
    expect((await getJson(request, '/api/batches/B-2611-0457')).qtyReserved).toBe(60)
  })

  test('ship SO-1448-070: sale movement, shipment number, sent on the channels', async ({ page, request }) => {
    const before = await getJson(request, '/api/batches/B-2608-0129')
    await page.goto('/en/sales-orders/in-progress')
    const sheet = page.getByRole('dialog', { name: idRe('Ship order SO-1448-070') })
    await clickUntil(rowLink(page, 'SO-1448-070'), sheet)
    await expect(page).toHaveURL(/\/en\/sales-orders\/in-progress\?ship=SO-1448-070$/)
    const shp = await sheet.getByRole('textbox', { name: 'Shipment number' }).inputValue()
    expect(shp).toMatch(/^SHP-\d{5}$/)
    await sheet.getByRole('button', { name: 'Confirm shipment' }).click()
    await expect(page.getByText('The order for Al Yasmeen Al Oula Pharmacy has shipped')).toBeVisible()
    await expect(page).toHaveURL(/\/en\/sales-orders\/in-progress$/)

    const so = await getJson(request, '/api/salesOrders/SO-1448-070')
    expect(so.status).toBe('shipped')
    expect(so.shipping).toMatchObject({ trackingNo: shp, method: 'own-driver', driverId: 'drv-fahad-a', shippedOn: '2026-12-10' })
    expect(so.sentVia.whatsapp?.at).toBeTruthy()
    expect(so.sentVia.sms?.at).toBeTruthy()
    expect(so.sentVia.email?.at).toBeTruthy()
    const sale = (await movementsOf(request, 'SO-1448-070')).filter((m) => m.type === 'sale')
    expect(sale.map((m) => [m.batchId, m.qty])).toEqual([['B-2608-0129', -24]])
    const after = await getJson(request, '/api/batches/B-2608-0129')
    expect(after.qtyOnHand).toBe(before.qtyOnHand - 24)
    expect(after.qtyReserved).toBe(before.qtyReserved - 24)
  })

  test('decline SO-1448-072: reason stored, nothing reserved or released', async ({ page, request }) => {
    await page.goto('/en/sales-orders/SO-1448-072')
    const dialog = page.getByRole('dialog', { name: 'Decline this order?' })
    await clickUntil(page.getByRole('button', { name: 'Decline order' }).first(), dialog)
    await expect(page).toHaveURL(/\?decline=1$/)
    await expect(dialog).toContainText('the quantity stays listed for others')
    await dialog.getByRole('button', { name: 'Decline order' }).click()
    await expect(page.getByText('You declined the order from')).toBeVisible()
    await expect(page).toHaveURL(/\/en\/sales-orders$/)
    const so = await getJson(request, '/api/salesOrders/SO-1448-072')
    expect(so).toMatchObject({ status: 'declined', declineReason: { key: 'notEnough' } })
    expect(await movementsOf(request, 'SO-1448-072')).toEqual([])
  })

  test('cancel SO-1448-069 (preparing): the reservation is released', async ({ page, request }) => {
    const before = await getJson(request, '/api/batches/B-2607-0381')
    await page.goto('/en/sales-orders/SO-1448-069')
    const dialog = page.getByRole('dialog', { name: 'Cancel this order?' })
    await clickUntil(page.getByRole('button', { name: 'Cancel order' }).first(), dialog)
    await dialog.getByRole('button', { name: 'Cancel order' }).click()
    await expect(page.getByText('You cancelled the order from')).toBeVisible()
    const so = await getJson(request, '/api/salesOrders/SO-1448-069')
    expect(so.status).toBe('cancelled')
    const released = (await movementsOf(request, 'SO-1448-069')).filter((m) => m.type === 'reserve' && m.qty < 0)
    expect(released.map((m) => [m.batchId, m.qty])).toEqual(expect.arrayContaining([['B-2607-0381', -8], ['B-2610-0520', -8]]))
    expect((await getJson(request, '/api/batches/B-2607-0381')).qtyReserved).toBe(before.qtyReserved - 8)
    await page.goto('/en/sales-orders/completed')
    await expect(rowLink(page, 'SO-1448-069')).toBeVisible()
  })

  test('a parallel double accept gives one 200 and one 409', async ({ request }) => {
    const post = () => request.post('/api/actions/sales-orders/accept', { data: { id: 'SO-1448-074' } })
    const res = await Promise.all([post(), post()])
    expect(res.map((r) => r.status()).sort()).toEqual([200, 409])
    const bodies = await Promise.all(res.map((r) => r.json()))
    expect(bodies.find((b) => !b.ok).error).toBe('soTransition')
    const reserves = (await movementsOf(request, 'SO-1448-074')).filter((m) => m.type === 'reserve')
    expect(reserves.reduce((s, m) => s + m.qty, 0)).toBe(90)
  })
})
