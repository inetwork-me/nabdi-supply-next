// Receiving & returns (Wave 3): tabs are routes (AR/EN), old Dashboard URLs redirect, the receive flow writes a GRN +
// batches + movements + PO delivered (and a RET for damaged / short), a return from a receipt is held until collection, and two
// parallel receives of one PO give one GRN and one 409. Writes run in the desktop project only; every write test starts
// from the seed and the demo data is reset afterwards. Selectors use roles + accessible names.
import { execSync } from 'node:child_process'
import { test, expect as baseExpect } from '@playwright/test'
import { SWITCH_TO, trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })

const TABS = [
  { path: '/receiving', ar: 'بانتظار الاستلام', en: 'Awaiting receipt' },
  { path: '/receiving/receipts', ar: 'سندات الاستلام', en: 'Receipts' },
  { path: '/receiving/returns', ar: 'المرتجعات', en: 'Returns' },
]
const TITLE = { ar: 'الاستلام والمرتجعات', en: 'Receiving & returns' }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)
/** Text match where ids may be wrapped in LTR isolates (ltr() in ids.js): 'Shipment SHP-77398' → /Shipment ⁦?SHP-77398⁩?/. */
const idRe = (text) => new RegExp(text.split(/([A-Z]{2,4}-[\d-]+)/).map((p, i) => (i % 2 ? `\u2066?${p}\u2069?` : esc(p))).join(''))
const crumbNow = (page) => page.getByRole('navigation', { name: 'breadcrumb' }).locator('[aria-current="page"]')

/** Reset the demo data (seed → db) on the lead's dev server. */
function resetData() {
  // E2E_PORT: the same server Playwright uses (worktrees run side by side on their own ports).
  execSync(`curl -s -X POST -H "x-dev-reset: 1" localhost:${process.env.E2E_PORT ?? '3300'}/api/dev/reset`, { stdio: 'ignore' })
}

/** Click until `target` shows: the first click can land before hydration on a cold dev compile. */
async function clickUntil(trigger, target) {
  await expect(async () => {
    await trigger.click()
    await expect(target).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: 30_000 })
}

const PO125 = {
  poId: 'PO-1448-125', receivedOn: '2026-12-10', byUserId: 'u-saad', note: '', openReturn: true,
  lines: [
    { productId: 'prd-gloves-l', received: 250, batchId: 'B-2612-0318', expiry: '2028-01-26', condition: 'good' },
    { productId: 'prd-masks', received: 300, batchId: 'B-2611-0907', expiry: '2027-10-15', condition: 'good' },
    { productId: 'prd-caps', received: 120, batchId: 'B-2610-0221', expiry: '2028-07-03', condition: 'good' },
  ],
}

test.describe.configure({ timeout: 180_000 })

for (const locale of ['ar', 'en']) {
  test(`tabs route, crumb stays two levels · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/receiving`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    for (const tab of [...TABS.slice(1), TABS[0]]) {
      await page.getByRole('tab', { name: tab[locale], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: tab[locale], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
      await expect(crumbNow(page)).toHaveText(TITLE[locale])
    }
    expect(errors).toEqual([])
  })
}

test('the language switch keeps the tab and its filters', async ({ page }) => {
  await page.goto('/ar/receiving/receipts?status=discrepancy')
  await expect(page.getByRole('tab', { name: 'سندات الاستلام', exact: true })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: SWITCH_TO.ar }).click()
  await expect(page).toHaveURL(/\/en\/receiving\/receipts\?status=discrepancy$/)
  await expect(page.getByRole('tab', { name: 'Receipts', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.getByText('GRN-1448-089').first()).toBeVisible()
})

test('state previews render', async ({ page }) => {
  await page.goto('/en/receiving?state=empty')
  await expect(page.getByText('No shipments waiting to be received')).toBeVisible()
  await page.goto('/en/receiving/receipts?state=error')
  await expect(page.getByText('We couldn’t load the receipts')).toBeVisible()
})

test.describe('data and writes (desktop, serial, from the seed)', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)')
    resetData()
  })
  test.afterAll(({}, info) => {
    if (info.project.name === 'desktop') resetData()
  })

  test('awaiting rows: arrived first, receive page with the PO crumb', async ({ page }) => {
    await page.goto('/en/receiving')
    const rows = page.getByRole('table').getByRole('row')
    await expect(rows.nth(1)).toContainText('PO-1448-125')
    await expect(rows.nth(1)).toContainText('Arrived, receive it')
    await expect(page.getByRole('table')).toContainText(idRe('Shipment SHP-77398'))
    await page.getByRole('table').getByRole('link', { name: /PO-1448-125/ }).click()
    await expect(page).toHaveURL(/\/en\/receiving\/PO-1448-125$/)
    await expect(page.getByRole('heading', { level: 1, name: idRe('Receive shipment PO-1448-125') })).toBeVisible()
    await expect(crumbNow(page)).toHaveText(idRe('PO-1448-125'))
    await expect(page.getByRole('definition').filter({ hasText: 'SAR 8,452.50' })).toBeVisible()
  })

  test('old Dashboard URLs redirect', async ({ page }) => {
    await page.goto('/en/receiving?po=PO-1448-125')
    await expect(page).toHaveURL(/\/en\/receiving\/PO-1448-125$/)
    await page.goto('/en/receiving?tab=returns&ret=RET-1448-014')
    await expect(page).toHaveURL(/\/en\/receiving\/returns\?ret=RET-1448-014$/)
    await expect(page.getByRole('dialog', { name: 'Return request RET-1448-014' })).toBeVisible()
    await page.goto('/ar/receiving?tab=receipts&q=GRN-1448-089')
    await expect(page).toHaveURL(/\/ar\/receiving\/receipts\?q=GRN-1448-089$/)
    // A delivered PO has nothing to receive: its receive URL opens the PO.
    await page.goto('/en/receiving/PO-1448-118')
    await expect(page).toHaveURL(/\/en\/purchase-orders\/PO-1448-118$/)
  })

  test('receive PO-1448-125 in full: batches topped up, movements, PO delivered', async ({ page, request }) => {
    const before = await (await request.get('/api/batches/B-2612-0318')).json()
    await page.goto('/en/receiving/PO-1448-125')
    const dialog = page.getByRole('dialog', { name: 'Confirm the receipt?' })
    await clickUntil(page.getByRole('button', { name: 'Confirm receipt' }), dialog)
    await expect(dialog).toContainText(idRe('GRN-1448-092 (new)'))
    await expect(dialog).toContainText('670 units')
    await expect(dialog).toContainText('SAR 8,452.50')
    await dialog.getByRole('button', { name: 'Confirm receipt' }).click()
    await expect(page).toHaveURL(/\/en\/receiving\/receipts$/)
    await expect(page.getByText('Shipment received and added to stock')).toBeVisible()
    const row = page.getByRole('table').getByRole('row', { name: /GRN-1448-092/ })
    await expect(row).toContainText('Matched')
    await expect(row).toContainText('SAR 8,452.50')

    const after = await (await request.get('/api/batches/B-2612-0318')).json()
    expect(after.qtyOnHand).toBe(before.qtyOnHand + 250)
    expect((await (await request.get('/api/batches/B-2611-0907')).json()).qtyOnHand).toBe(60 + 300)
    const caps = await (await request.get('/api/batches/B-2610-0221')).json()
    expect(caps).toMatchObject({ qtyOnHand: 120, grnId: 'GRN-1448-092', costHalalas: 400 })
    const po = await (await request.get('/api/purchaseOrders/PO-1448-125')).json()
    expect(po.status).toBe('delivered')
    expect(po.receiptIds).toEqual(['GRN-1448-092'])

    // Stock › Movements shows a receipt's movements under its PO.
    await page.goto('/en/stock/movements?q=PO-1448-125')
    const mv = page.getByRole('table')
    await expect(mv.getByRole('row')).toHaveCount(4)
    for (const b of ['B-2612-0318', 'B-2611-0907', 'B-2610-0221']) await expect(mv).toContainText(b)
  })

  test('receive with a damaged and a short line: GRN, RET and payable', async ({ page, request }) => {
    await page.goto('/en/receiving/PO-1448-125')
    const masks = 'Surgical masks 3-ply (50)'
    const caps = 'Surgical caps (100 pcs)'
    // Open the select first: the retry also waits for hydration before typing.
    await clickUntil(page.getByRole('combobox', { name: `Condition · ${masks}` }), page.getByRole('option', { name: 'Damaged' }))
    await page.getByRole('option', { name: 'Damaged' }).click()
    await page.getByRole('textbox', { name: `Received · ${masks}` }).fill('280')
    await page.getByRole('textbox', { name: `Received · ${caps}` }).fill('100')
    await expect(page.getByRole('textbox', { name: `Received · ${masks}` })).toHaveValue('280')
    await expect(page.getByText('Mismatch on the Surgical masks')).toBeVisible()
    await expect(page.getByText('Short delivery on the Surgical caps')).toBeVisible()
    // Short is a warning, not an error (DS gap: no Input warning state).
    await expect(page.getByText('20 boxes fewer than ordered; we record the difference on the receipt.').first()).toBeVisible()
    await expect(page.getByRole('checkbox')).toBeChecked()
    // 250×22.80 + 280×3.90 + 100×4.00 = 7,192.00 + 1,078.80 VAT = 8,270.80
    await expect(page.getByRole('definition').filter({ hasText: 'SAR 8,270.80' })).toBeVisible()
    const dialog = page.getByRole('dialog', { name: 'Confirm the receipt?' })
    await page.getByRole('button', { name: 'Confirm receipt' }).click()
    await expect(dialog).toContainText(idRe('RET-1448-015 (new)'))
    await dialog.getByRole('button', { name: 'Confirm receipt' }).click()
    await expect(page).toHaveURL(/\/en\/receiving\/receipts$/)
    await expect(page.getByRole('table').getByRole('row', { name: /GRN-1448-092/ })).toContainText('Discrepancy')

    const grn = await (await request.get('/api/receipts/GRN-1448-092')).json()
    expect(grn).toMatchObject({ status: 'discrepancy', poId: 'PO-1448-125', payableHalalas: 827080, netHalalas: 719200, returnId: 'RET-1448-015' })
    expect(grn.lines.map((l) => [l.qtyOrdered, l.qtyReceived, l.qtyDamaged, l.qtyShort])).toEqual([[250, 250, 0, 0], [300, 280, 20, 0], [120, 100, 0, 20]])
    const ret = await (await request.get('/api/returns/RET-1448-015')).json()
    expect(ret).toMatchObject({ grnId: 'GRN-1448-092', status: 'awaiting-provider', fromReceipt: true })
    expect(ret.lines.map((l) => [l.productId, l.qty, l.reasonKey])).toEqual([['prd-masks', 20, 'damaged'], ['prd-caps', 20, 'short']])
    // Refused goods never entered stock: only the good qty moved.
    expect((await (await request.get('/api/batches/B-2611-0907')).json()).qtyOnHand).toBe(60 + 280)
    const mvs = await (await request.get('/api/movements')).json()
    expect(mvs.filter((m) => m.ref?.id === 'RET-1448-015')).toEqual([])

    await page.goto('/en/receiving/returns')
    await expect(page.getByRole('table').getByRole('row', { name: /RET-1448-015/ })).toContainText('Awaiting provider')
  })

  test('a return from a receipt holds the qty until the provider collects it', async ({ page, request }) => {
    const before = await (await request.get('/api/batches/B-2612-0544')).json()
    await page.goto('/en/receiving/receipts?return=new&grn=GRN-1448-091&batch=B-2612-0544')
    const sheet = page.getByRole('dialog', { name: 'New return request' })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByRole('combobox', { name: 'Receipt' })).toContainText('GRN-1448-091')
    await expect(sheet.getByRole('combobox', { name: 'Product and batch' })).toContainText('B-2612-0544')
    await sheet.getByRole('textbox', { name: 'Quantity' }).fill('15')
    await expect(sheet).toContainText('SAR 313.95')
    await sheet.getByRole('button', { name: 'Send return request' }).click()
    await expect(page).toHaveURL(/\/en\/receiving\/returns$/)
    await expect(page.getByText('Return request RET-1448-015 sent to the provider')).toBeVisible()
    await expect(page.getByRole('table').getByRole('row', { name: /RET-1448-015/ })).toContainText('From GRN-1448-091')

    const after = await (await request.get('/api/batches/B-2612-0544')).json()
    expect(after.qtyOnHand).toBe(before.qtyOnHand)
    expect(after.qtyReserved ?? 0).toBe((before.qtyReserved ?? 0) + 15)
    const mvs = await (await request.get('/api/movements')).json()
    expect(mvs.filter((m) => m.ref?.id === 'RET-1448-015')).toHaveLength(0)
  })

  const RET_BODY = { grnId: 'GRN-1448-091', batchId: 'B-2612-0544', qty: 15, reasonKey: 'damaged', compensation: 'credit' }

  test('cancelling a held return gives the qty back (row ⋯ › Cancel)', async ({ page, request }) => {
    const before = await (await request.get('/api/batches/B-2612-0544')).json()
    const sent = await (await request.post('/api/actions/receiving/return', { data: RET_BODY })).json()
    expect(sent.returnId).toBe('RET-1448-015')
    await page.goto('/en/receiving/returns?ret=RET-1448-015')
    const sheet = page.getByRole('dialog', { name: 'Return request RET-1448-015' })
    await expect(sheet).toContainText('Held until the provider collects: 15')
    await page.goto('/en/receiving/returns')
    const row = page.getByRole('table').getByRole('row', { name: /RET-1448-015/ })
    await clickUntil(row.getByRole('button', { name: /RET-1448-015/ }), page.getByRole('menuitem', { name: 'Cancel the request' }))
    await page.getByRole('menuitem', { name: 'Cancel the request' }).click()
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toContainText(/Cancel return request .?RET-1448-015/)
    await dialog.getByRole('button', { name: 'Cancel request' }).click()
    await expect(page.getByText(/Return request .?RET-1448-015.? cancelled/)).toBeVisible()
    await expect(row).toContainText('Cancelled')

    const after = await (await request.get('/api/batches/B-2612-0544')).json()
    expect(after.qtyOnHand).toBe(before.qtyOnHand)
    expect(after.qtyReserved ?? 0).toBe(before.qtyReserved ?? 0)
    const again = await request.post('/api/actions/receiving/cancel-return', { data: { returnId: 'RET-1448-015' } })
    expect(again.status()).toBe(409)
  })

  test('the provider collecting a held return takes the qty out (dev collect)', async ({ page, request }) => {
    const before = await (await request.get('/api/batches/B-2612-0544')).json()
    await request.post('/api/actions/receiving/return', { data: RET_BODY })
    const res = await request.post('/api/actions/receiving/collect-return', { data: { returnId: 'RET-1448-015' } })
    expect(await res.json()).toEqual({ ok: true, returnId: 'RET-1448-015', status: 'collected' })
    const after = await (await request.get('/api/batches/B-2612-0544')).json()
    expect(after.qtyOnHand).toBe(before.qtyOnHand - 15)
    expect(after.qtyReserved ?? 0).toBe(before.qtyReserved ?? 0)
    const mvs = await (await request.get('/api/movements')).json()
    expect(mvs.filter((m) => m.ref?.id === 'RET-1448-015').map((m) => [m.type, m.qty, m.batchId])).toEqual([['return', -15, 'B-2612-0544']])
    await page.goto('/en/receiving/returns')
    await expect(page.getByRole('table').getByRole('row', { name: /RET-1448-015/ })).toContainText('Collected by provider')
  })

  test('two parallel receives of the same PO: one GRN, one 409', async ({ request }) => {
    const post = () => request.post('/api/actions/receiving/confirm', { data: PO125 })
    const res = await Promise.all([post(), post()])
    const statuses = res.map((r) => r.status()).sort()
    expect(statuses).toEqual([200, 409])
    const bad = await res.find((r) => r.status() === 409).json()
    expect(bad).toEqual({ ok: false, error: 'poTransition' })
    const receipts = await (await request.get('/api/receipts?poId=PO-1448-125')).json()
    expect(receipts.map((r) => r.id)).toEqual(['GRN-1448-092'])
    const movements = await (await request.get('/api/movements')).json()
    expect(movements.filter((m) => m.ref?.id === 'GRN-1448-092')).toHaveLength(3)
  })
})
