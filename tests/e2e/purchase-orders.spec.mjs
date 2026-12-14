// Purchase orders (Wave 3): tabs are routes, the language switch keeps the tab, old Dashboard URLs redirect, the
// detail links out, and the two-step approval writes through the shared advancePoLocked. Writes run in the desktop
// project only and reset the demo data afterwards. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { SWITCH_TO, trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })

const TABS = [
  { path: '/purchase-orders', ar: 'جارية', en: 'In progress' },
  { path: '/purchase-orders/approval', ar: 'بانتظار الاعتماد', en: 'Awaiting approval' },
  { path: '/purchase-orders/completed', ar: 'مكتملة', en: 'Completed' },
]
const TITLE = { ar: 'أوامر الشراء', en: 'Purchase orders' }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)
const crumbNow = (page) => page.getByRole('navigation', { name: 'breadcrumb' }).locator('[aria-current="page"]')
const rowLink = (page, id) => page.getByRole('table').getByRole('link', { name: new RegExp(`^${esc(id)} · `) })
const rowOf = (page, id) => page.getByRole('table').getByRole('row').filter({ has: page.getByRole('link', { name: new RegExp(`^${esc(id)} · `) }) })

async function resetData(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
}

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
    await page.goto(`/${locale}/purchase-orders`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    for (const tab of [...TABS.slice(1), TABS[0]]) {
      await page.getByRole('tab', { name: tab[locale], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: tab[locale], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
      // Figma: the crumb has no tab level.
      await expect(crumbNow(page)).toHaveText(TITLE[locale])
      await expect(page.getByRole('table')).toBeVisible()
    }
    expect(errors).toEqual([])
  })
}

test('the language switch keeps the tab and its filters', async ({ page }) => {
  await page.goto('/ar/purchase-orders/approval?period=30')
  await expect(page.getByRole('tab', { name: 'بانتظار الاعتماد', exact: true })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: SWITCH_TO.ar }).click()
  await expect(page).toHaveURL(/\/en\/purchase-orders\/approval\?period=30$/)
  await expect(page.getByRole('tab', { name: 'Awaiting approval', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
})

test('old Dashboard URLs redirect to the routes', async ({ page }) => {
  await page.goto('/en/purchase-orders?po=PO-1448-125')
  await expect(page).toHaveURL(/\/en\/purchase-orders\/PO-1448-125$/)
  await page.goto('/ar/purchase-orders?tab=completed')
  await expect(page).toHaveURL(/\/ar\/purchase-orders\/completed$/)
  await expect(page.getByRole('tab', { name: 'مكتملة', exact: true })).toHaveAttribute('aria-selected', 'true')
})

test('a row opens the PO detail with its links', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/en/purchase-orders')
  await rowLink(page, 'PO-1448-125').click()
  await expect(page).toHaveURL(/\/en\/purchase-orders\/PO-1448-125$/)
  await expect(page.getByRole('heading', { level: 1, name: /PO-1448-125 · Al Waha Supplies Co\./ })).toBeVisible()
  await expect(crumbNow(page)).toHaveText('PO-1448-125')
  await expect(page.getByRole('heading', { name: 'Order status' })).toBeVisible()
  await expect(page.getByText('SAR 8,452.50').first()).toBeVisible()
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await expect(page.getByRole('link', { name: 'Receive shipment' })).toHaveAttribute('href', '/en/receiving/PO-1448-125')
  }
  await expect(page.getByRole('link', { name: 'WH-INV-20931' })).toHaveAttribute('href', '/en/invoices/WH-INV-20931')
  expect(errors).toEqual([])
})

test.describe('approvals', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)'))
  test.beforeAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })
  test.afterAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })

  test('PO-122 (within the limit): one approval → awaiting the provider', async ({ page }) => {
    await page.goto('/en/purchase-orders/approval')
    const dialog = page.getByRole('dialog', { name: 'Approve this purchase order?' })
    await clickUntil(rowLink(page, 'PO-1448-122'), dialog)
    await expect(page).toHaveURL(/approve=PO-1448-122/)
    await expect(dialog.getByText('This order is over your approval limit')).toHaveCount(0)
    await dialog.getByRole('button', { name: 'Approve order' }).click()
    await expect(page.getByText('You approved the purchase order')).toBeVisible()
    await expect(page.getByText('Sent to the provider to accept')).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(rowLink(page, 'PO-1448-122')).toHaveCount(0)
    await page.goto('/en/purchase-orders')
    await expect(rowOf(page, 'PO-1448-122').getByText('Awaiting provider')).toBeVisible()
  })

  test('PO-124 (over the limit): first approval keeps it pending for the finance manager', async ({ page }) => {
    await page.goto('/en/purchase-orders/approval')
    await expect(rowOf(page, 'PO-1448-124').getByText('Over the limit')).toBeVisible()
    const dialog = page.getByRole('dialog', { name: 'Approve this purchase order?' })
    await clickUntil(rowLink(page, 'PO-1448-124'), dialog)
    await expect(dialog.getByText('This order is over your approval limit')).toBeVisible()
    await expect(dialog.getByText(/Fahad Al Qahtani \(Finance manager\)/)).toBeVisible()
    await dialog.getByRole('button', { name: 'Approve order' }).click()
    await expect(page.getByText('Sent to Fahad Al Qahtani for the second approval')).toBeVisible()
    await expect(rowOf(page, 'PO-1448-124').getByText('Awaiting finance')).toBeVisible()
    await page.goto('/ar/purchase-orders/approval')
    await expect(rowOf(page, 'PO-1448-124').getByText('بانتظار المدير المالي')).toBeVisible()
    // Not Reem's to approve any more: the row opens the detail.
    await rowLink(page, 'PO-1448-124').click()
    await expect(page).toHaveURL(/\/ar\/purchase-orders\/PO-1448-124$/)
    await expect(page.getByText('اعتماد أول بواسطة ريم العتيبي')).toBeVisible()
    await expect(page.getByText('ينتظر اعتماد فهد القحطاني').first()).toBeVisible()
  })

  test('PO-124: the finance manager\'s second approval → approved', async ({ page }) => {
    // Dev-only act-as (sets a cookie read by the PO pages and actions only).
    await page.goto('/api/actions/purchase-orders/act-as?user=u-fahad-q&next=/en/purchase-orders/approval')
    await expect(page).toHaveURL(/\/en\/purchase-orders\/approval$/)
    await expect(rowOf(page, 'PO-1448-124').getByText('Awaiting approval')).toBeVisible()
    const dialog = page.getByRole('dialog', { name: 'Approve this purchase order?' })
    await clickUntil(rowLink(page, 'PO-1448-124'), dialog)
    await expect(dialog.getByText('This order is over your approval limit')).toHaveCount(0)
    await dialog.getByRole('button', { name: 'Approve order' }).click()
    await expect(page.getByText('Sent to the provider to accept')).toBeVisible()
    await page.goto('/api/actions/purchase-orders/act-as?next=/en/purchase-orders')
    await expect(rowOf(page, 'PO-1448-124').getByText('Awaiting provider')).toBeVisible()
    await page.goto('/en/purchase-orders/PO-1448-124')
    await expect(page.getByText('Approved by Fahad Al Qahtani')).toBeVisible()
    await expect(page.getByText('First approval by Reem Al Otaibi')).toBeVisible()
  })

  test('send back → draft', async ({ page, request }) => {
    await resetData(request)
    await page.goto('/en/purchase-orders/PO-1448-122')
    await clickUntil(page.getByRole('button', { name: 'Send back for changes' }).first(), page.getByText('Sent back for changes', { exact: true }).first())
    await expect(page.getByText('Draft', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Approve order' })).toHaveCount(0)
  })

  test('two parallel approvals by the same user: one wins, one gets 409', async ({ request }) => {
    await resetData(request)
    const post = () => request.post('/api/actions/purchase-orders/approve', { data: { poId: 'PO-1448-122' } })
    const res = await Promise.all([post(), post()])
    const codes = res.map((r) => r.status()).sort()
    expect(codes).toEqual([200, 409])
    const bodies = await Promise.all(res.map((r) => r.json()))
    expect(bodies.find((b) => b.ok)).toMatchObject({ status: 'approved' })
    expect(bodies.find((b) => !b.ok)).toMatchObject({ error: 'poTransition' })
    // Same for the first step of PO-124.
    const post124 = () => request.post('/api/actions/purchase-orders/approve', { data: { poId: 'PO-1448-124' } })
    const r124 = await Promise.all([post124(), post124()])
    expect(r124.map((r) => r.status()).sort()).toEqual([200, 409])
    // A user with no approval on it (dev act-as cookie: Saad, stock) gets 403.
    const notMine = await request.post('/api/actions/purchase-orders/approve', { data: { poId: 'PO-1448-124' }, headers: { cookie: 'nabdi-dev-act-as=u-saad' } })
    expect(notMine.status()).toBe(403)
  })
  test('a sent-back draft can be resubmitted → pending the approver again', async ({ page, request }) => {
    await resetData(request)
    const back = await request.post('/api/actions/purchase-orders/reject', { data: { poId: 'PO-1448-122' } })
    expect(back.status()).toBe(200)
    await page.goto('/en/purchase-orders/PO-1448-122')
    await expect(page.getByText('Draft', { exact: true }).first()).toBeVisible()
    await clickUntil(page.getByRole('button', { name: 'Resubmit for approval' }).first(), page.getByText('Sent for approval', { exact: true }).first())
    await expect(page.getByRole('button', { name: 'Resubmit for approval' })).toHaveCount(0)
    await page.goto('/en/purchase-orders/approval')
    await expect(rowOf(page, 'PO-1448-122')).toBeVisible()
    // Only a draft can be resubmitted.
    const again = await request.post('/api/actions/purchase-orders/submit', { data: { poId: 'PO-1448-122' } })
    expect(again.status()).toBe(409)
  })

  test('cancelling a draft from an RFQ award reopens the RFQ', async ({ page, request }) => {
    await resetData(request)
    const award = await request.post('/api/actions/compare/award', { data: { rfqId: 'RFQ-1448-048', offerId: 'OFR-1448-0481', notifyOthers: false } })
    expect(award.status()).toBe(200)
    const { poId, status } = await award.json()
    expect(status).toBe('pending-approval') // RFQ-048 is over the auto-approve limit
    expect(poId).toBeTruthy()
    // Separation of duties: Reem awarded it, so it waits for the finance manager, and Reem can't approve it.
    const po = await (await request.get(`/api/purchaseOrders/${poId}`)).json()
    expect(po.approvals).toEqual([expect.objectContaining({ userId: 'u-fahad-q', decision: 'pending', step: 2, reason: 'ownOrder' })])
    const own = await request.post('/api/actions/purchase-orders/approve', { data: { poId }, headers: { cookie: 'nabdi-dev-act-as=u-reem' } })
    expect(own.status()).toBe(403)
    const back = await request.post('/api/actions/purchase-orders/reject', { data: { poId }, headers: { cookie: 'nabdi-dev-act-as=u-fahad-q' } })
    expect(back.status()).toBe(200)
    await page.goto(`/en/purchase-orders/${poId}`)
    const dialog = page.getByRole('dialog', { name: /Cancel/ })
    await clickUntil(page.getByRole('button', { name: 'Cancel order' }).first(), dialog)
    await dialog.getByRole('button', { name: 'Cancel order' }).click()
    await expect(page.getByText('Cancelled', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel order' })).toHaveCount(0)
    // Cancel is draft-only.
    const again = await request.post('/api/actions/purchase-orders/cancel', { data: { poId } })
    expect(again.status()).toBe(409)
    // The RFQ is back to offers-in: it can be awarded again.
    const reAward = await request.post('/api/actions/compare/award', { data: { rfqId: 'RFQ-1448-048', offerId: 'OFR-1448-0483', notifyOthers: false } })
    expect(reAward.status()).toBe(200)
  })
})
