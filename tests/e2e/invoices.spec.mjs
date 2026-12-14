// Invoices & payments (Wave 5): tabs are routes, stats come from the seed, rows open the detail, the overlays live in
// the URL, and the writes (send, record payment partial + full, pay by transfer → «قيد التحويل», dev confirm) go
// through the shared invoices-core. Writes run in the desktop project only, serial, from the seed, and reset the
// demo data before and after. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })

const TABS = [
  { path: '/invoices', ar: 'فواتير المبيعات', en: 'Sales invoices' },
  { path: '/invoices/purchases', ar: 'فواتير المشتريات', en: 'Purchase invoices' },
  { path: '/invoices/payments', ar: 'المدفوعات', en: 'Payments' },
]
const TITLE = { ar: 'الفواتير والمدفوعات', en: 'Invoices & payments' }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)
/** Text with ids / money that may be wrapped in LTR isolate marks. */
const loose = (s) => new RegExp(esc(s).replace(/ /g, '\\s*[\\u2066-\\u2069\\u200e]*\\s*'))
const rowLink = (page, id) => page.getByRole('table').getByRole('link', { name: new RegExp(`^${esc(id)} · `) })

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
    await page.goto(`/${locale}/invoices`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: TABS[0][locale], exact: true })).toHaveAttribute('aria-selected', 'true')
    for (const tab of [...TABS.slice(1), TABS[0]]) {
      await page.getByRole('tab', { name: tab[locale], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: tab[locale], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('table').first()).toBeVisible()
    }
    expect(errors).toEqual([])
  })
}

test('stats from the seed (AR)', async ({ page }) => {
  await page.goto('/ar/invoices/payments')
  await expect(page.getByText(loose('6,318.60 ر.س'))).toBeVisible()
  await expect(page.getByText('4 فواتير ما انسدّت')).toBeVisible()
  await expect(page.getByText(loose('518.00 ر.س'))).toBeVisible()
  await expect(page.getByText('فاتورة وحدة متأخرة 10 أيام')).toBeVisible()
  await expect(page.getByText(loose('34,007.80 ر.س'))).toBeVisible()
  await expect(page.getByText('أقربها تستحق بعد 3 أيام')).toBeVisible()
  await expect(page.getByText(loose('2,178.10 ر.س'))).toBeVisible()
  await expect(page.getByText('من 3 دفعات وصلتك')).toBeVisible()
})

test('sales rows, statuses and the detail of INV-1448-0318 (EN)', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/en/invoices?period=all&q=INV-1448-0297')
  await expect(page.getByRole('table')).toContainText('10 days overdue')
  await page.goto('/en/invoices')
  const table = page.getByRole('table')
  await expect(table).toContainText('INV-1448-0319')
  await expect(table).toContainText('Not sent')
  await expect(table).toContainText('Due')
  await rowLink(page, 'INV-1448-0318').click()
  await expect(page).toHaveURL(/\/en\/invoices\/INV-1448-0318$/)
  await expect(page.getByRole('heading', { level: 1, name: loose('Tax invoice INV-1448-0318') })).toBeVisible()
  await expect(page.getByText('Approved e-invoice')).toBeVisible()
  await expect(page.getByRole('definition').filter({ hasText: 'Al Rayhan · Al Nakheel branch' })).toBeVisible()
  await expect(page.getByText(/NS-GZE-1010/).locator('visible=true').first()).toBeVisible()
  await expect(page.getByText('B-2609-0233').locator('visible=true').first()).toBeVisible()
  await expect(page.getByText('SAR 846.40').locator('visible=true').first()).toBeVisible()
  await expect(page.getByText('30-day terms, 28 days left')).toBeVisible()
  await expect(page.getByText('Opened 01/07/1448')).toBeVisible()
  // The order id links back to the sales order.
  await expect(page.getByRole('link', { name: 'SO-1448-071' }).first()).toHaveAttribute('href', /\/sales-orders\/SO-1448-071$/)
  expect(errors).toEqual([])
})

test('purchase detail links back to the PO and unknown ids show not found', async ({ page }) => {
  await page.goto('/ar/invoices/WH-INV-20931')
  await expect(page.getByRole('heading', { level: 1, name: loose('فاتورة مزوّد WH-INV-20931') })).toBeVisible()
  await expect(page.getByRole('link', { name: 'PO-1448-125' }).first()).toHaveAttribute('href', /\/purchase-orders\/PO-1448-125$/)
  await page.goto('/ar/invoices/NOPE-1')
  await expect(page.getByText('ما لقينا الفاتورة.')).toBeVisible()
})

test('export statement downloads a CSV of the tab', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop', 'export button is desktop only (Figma drops it at 768)')
  await page.goto('/ar/invoices/purchases')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'صدّر كشف حساب' }).click()])
  expect(download.suggestedFilename()).toMatch(/^invoices-purchases-2026-12-10\.csv$/)
  const res = await request.get('/api/export/invoices?tab=payments&locale=en&period=all')
  expect(res.headers()['content-type']).toContain('text/csv')
  const text = await res.text()
  expect(text.charCodeAt(0)).toBe(0xfeff)
  expect(text).toContain('PAY-1448-0141')
})

test('768: round Record payment opens the dialog with the invoice select', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet', 'tablet layout only')
  await page.goto('/ar/invoices')
  const round = page.getByRole('button', { name: 'سجّل دفعة', exact: true }).first()
  const dialog = page.getByRole('dialog', { name: 'سجّل دفعة وصلتك' })
  await clickUntil(round, dialog)
  await expect(dialog.getByText('الفاتورة', { exact: true }).first()).toBeVisible()
  // Default = the oldest overdue invoice (INV-1448-0297).
  await expect(dialog).toContainText('INV-1448-0297')
  await dialog.getByRole('button', { name: 'إلغاء' }).click()
  await expect(dialog).toBeHidden()
})

test.describe('writes (desktop, serial, from the seed)', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)')
  })
  test.afterAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })

  test('send INV-1448-0319 from the row menu', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/en/invoices')
    const menu = page.getByRole('button', { name: 'More options · INV-1448-0319' })
    const item = page.getByRole('menuitem', { name: 'Send invoice' })
    await clickUntil(menu, item)
    await item.click()
    const sheet = page.getByRole('dialog', { name: loose('Send invoice INV-1448-0319') })
    await expect(sheet).toBeVisible()
    await expect(page).toHaveURL(/send=INV-1448-0319/)
    await expect(sheet.getByRole('textbox')).toHaveValue(/SO-1448-065/)
    await sheet.getByRole('button', { name: 'Send invoice' }).click()
    await expect(page.getByText(/Invoice sent to /)).toBeVisible()
    await expect(page.getByText(/By WhatsApp and email/)).toBeVisible()
    await expect(sheet).toBeHidden()
    await page.goto('/en/invoices/INV-1448-0319')
    await expect(page.getByText(/^Sent 01\/07\/1448$/).first()).toBeVisible()
    expect(errors).toEqual([])
  })

  test('record a partial then the full payment on INV-1448-0318', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/en/invoices/INV-1448-0318')
    const open = page.getByRole('button', { name: 'Record payment' }).first()
    const dialog = page.getByRole('dialog', { name: 'Record a payment you received' })
    await clickUntil(open, dialog)
    const amount = dialog.getByLabel('Amount received')
    await expect(amount).toHaveValue('846.40')
    await amount.fill('900')
    await dialog.getByRole('button', { name: 'Record payment' }).click()
    await expect(dialog.getByText('The amount is more than the invoice balance.')).toBeVisible()
    await amount.fill('346.40')
    await dialog.getByRole('button', { name: 'Record payment' }).click()
    await expect(page.getByText(/payment is recorded/)).toBeVisible()
    await expect(page.getByText(/SAR 346\.40; SAR 500\.00 still due\./)).toBeVisible()
    await expect(dialog).toBeHidden()
    await page.goto('/en/invoices')
    await expect(page.getByRole('table')).toContainText('Partly paid')
    // Full: from the list's header with the invoice select.
    await page.goto('/en/invoices?record=1&invoice=INV-1448-0318')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByLabel('Amount received')).toHaveValue('500.00')
    await dialog.getByRole('button', { name: 'Record payment' }).click()
    await expect(page.getByText(/SAR 500\.00; the invoice is fully paid\./)).toBeVisible()
    await page.goto('/en/invoices/INV-1448-0318')
    await expect(page.getByText(/^Fully paid /)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Record payment' })).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('pay WH-INV-20931 by bank transfer → «قيد التحويل», then the dev confirm', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/ar/invoices/purchases?pay=WH-INV-20931')
    const sheet = page.getByRole('dialog', { name: 'سدّد فاتورة شركة الواحة للمستلزمات' })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByRole('radio', { name: /تحويل بنكي/ })).toHaveAttribute('aria-checked', 'true')
    await sheet.getByRole('button', { name: loose('سدّد 8,452.50 ر.س') }).click()
    await expect(page.getByText('انصرفت دفعة شركة الواحة للمستلزمات')).toBeVisible()
    await expect(sheet).toBeHidden()
    await expect(page.getByRole('table')).toContainText('قيد التحويل')
    // A transfer in progress no longer counts in «عليك للمزوّدين».
    await expect(page.getByText(loose('25,555.30 ر.س'))).toBeVisible()
    await page.goto('/ar/invoices/payments')
    await expect(page.getByRole('table')).toContainText('قيد التحويل')
    await page.goto('/ar/invoices/WH-INV-20931')
    const confirm = page.getByRole('button', { name: 'المزوّد أكّد الاستلام (تجربة)' })
    await clickUntil(confirm, page.getByText('أكّد المزوّد استلام الدفعة'))
    await expect(page.getByText(/^انسدّت كاملة /)).toBeVisible()
    expect(errors).toEqual([])
  })
})
