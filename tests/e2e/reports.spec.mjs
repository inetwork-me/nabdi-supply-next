// Reports (Wave 5): tabs are routes, the stats come from the seed ledger (decision 56), a product row opens the
// by-batch page whose Period summary equals the row, the branch filter changes the figures, the export gives a CSV
// with a BOM and Arabic headers, and the print view renders. Read-only: no writes, no reset needed.
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)

const TITLE = { ar: 'التقارير', en: 'Reports' }
const TABS = [
  { path: '/reports', ar: 'الربح والخسارة', en: 'Profit & loss' },
  { path: '/reports/ageing', ar: 'عمر المخزون', en: 'Stock age' },
  { path: '/reports/expiry', ar: 'خسائر الانتهاء', en: 'Expiry losses' },
]
const stat = (page, label) => page.locator('[data-slot="stat-card"]').filter({ hasText: label }).first()

test.describe.configure({ timeout: 180_000 })

for (const locale of ['ar', 'en']) {
  test(`tabs route; P&L stats from the seed · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/reports`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: TABS[0][locale], exact: true })).toHaveAttribute('aria-selected', 'true')
    const L = locale === 'ar'
    await expect(stat(page, L ? 'المبيعات' : 'Sales')).toContainText('43,719')
    await expect(stat(page, L ? 'المبيعات' : 'Sales')).toContainText(L ? 'أول فترة فيها أرقام' : 'First period with figures')
    await expect(stat(page, L ? 'تكلفة المبيعات' : 'Cost of sales')).toContainText('34,631')
    await expect(stat(page, L ? 'الربح الإجمالي' : 'Gross profit')).toContainText('9,088')
    await expect(stat(page, L ? 'الربح الإجمالي' : 'Gross profit')).toContainText('20.8%')
    await expect(stat(page, L ? 'خسائر الانتهاء' : 'Expiry losses')).toContainText('2,190')
    await expect(page.getByRole('table')).toBeVisible()
    for (const tab of [...TABS.slice(1), TABS[0]]) {
      await page.getByRole('tab', { name: tab[locale], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: tab[locale], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('table')).toBeVisible()
    }
    expect(errors).toEqual([])
  })

  test(`ageing and expiry stats; Dashboard links land · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    const L = locale === 'ar'
    await page.goto(`/${locale}/reports/ageing`)
    await expect(page.getByRole('tab', { name: TABS[1][locale], exact: true })).toHaveAttribute('aria-selected', 'true')
    await expect(stat(page, L ? 'قيمة المخزون' : 'Stock value')).toContainText('1,284,022')
    await expect(stat(page, L ? 'متوسط عمر المخزون' : 'Average stock age')).toContainText('135')
    await expect(page.getByRole('table')).toContainText(L ? 'راكد' : 'Not moving')
    await page.goto(`/${locale}/reports/expiry`)
    await expect(page.getByRole('tab', { name: TABS[2][locale], exact: true })).toHaveAttribute('aria-selected', 'true')
    await expect(stat(page, L ? 'خسائر الانتهاء' : 'Expiry losses')).toContainText('2,190')
    await expect(stat(page, L ? 'وفّرتها بعروض قرب الانتهاء' : 'Saved with near-expiry deals')).toContainText('1,656')
    await expect(stat(page, L ? 'نسبة الخسارة من المبيعات' : 'Loss as share of sales')).toContainText('5%')
    await expect(page.getByRole('table')).toContainText('B-2511-0090')
    expect(errors).toEqual([])
  })
}

test('product row → P&L by batch; the Period summary equals the row', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/ar/reports?q=B-2609-0233')
  const row = page.getByRole('table').getByRole('row').filter({ hasText: 'NS-GZE-1010' })
  await expect(row).toContainText('2,958.00')
  await expect(row).toContainText('2,905.00')
  await expect(row).toContainText('+53.00')
  await expect(row).toContainText('1.8%')
  await row.getByRole('link').first().click()
  await expect(page).toHaveURL(/\/ar\/reports\/products\/prd-gauze/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ربح وخسارة')
  const summary = page.getByTestId('period-summary')
  await expect(summary).toContainText('2,958.00')
  await expect(summary).toContainText('2,905.00')
  await expect(summary).toContainText('1.8%')
  await expect(summary).toContainText('+53.00')
  await expect(page.getByRole('alert').or(page.locator('[data-slot="alert"]')).first()).toContainText('B-2609-0233')
  await expect(page.getByRole('table')).toContainText('عرض قرب الانتهاء')
  expect(errors).toEqual([])
})

test('the branch filter changes the figures', async ({ page }, info) => {
  const errors = trackErrors(page)
  await page.goto('/en/reports?branch=br-olaya')
  await expect(stat(page, 'Sales')).toContainText('20,533')
  await page.goto('/en/reports')
  await expect(stat(page, 'Sales')).toContainText('43,719')
  if (info.project.name === 'desktop') {
    await page.getByRole('combobox', { name: 'Branch' }).click()
    await page.getByRole('option', { name: 'Al Olaya branch' }).click()
    await expect(page).toHaveURL(/branch=br-olaya/)
    await expect(stat(page, 'Sales')).toContainText('20,533')
  }
  expect(errors).toEqual([])
})

test('export: CSV with a BOM and Arabic headers; the dialog downloads it', async ({ page, request }, info) => {
  const res = await request.get('/api/export/reports?report=pnlProduct&format=csv&from=2026-06-16&to=2026-12-09&locale=ar')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('text/csv')
  const buf = await res.body()
  expect([...buf.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
  const text = buf.toString('utf8')
  expect(text).toContain('المنتج')
  expect(text).toContain('رسوم نبضي')
  expect(text).toContain('43719.43')
  const bad = await request.get('/api/export/reports?report=pnlProduct&format=csv&from=2026-12-09&to=2026-06-16&locale=ar')
  expect(bad.status()).toBe(400)
  const meta = await (await request.get('/api/export/reports?report=expiry&format=pdf&from=2026-06-16&to=2026-12-09&locale=en&meta=1')).json()
  expect(meta).toMatchObject({ ok: true, pages: 1 })
  expect(meta.printUrl).toMatch(/^\/en\/reports\?print=1&report=expiry/)

  if (info.project.name !== 'desktop') return
  const errors = trackErrors(page)
  await page.goto('/ar/reports')
  await page.getByRole('button', { name: 'صدّر التقرير' }).first().click()
  await expect(page).toHaveURL(/export=1/)
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'صدّر التقرير' })).toBeVisible()
  await dialog.getByRole('radio', { name: /ملف Excel/ }).click()
  const download = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'صدّر', exact: true }).click()
  expect((await download).suggestedFilename()).toMatch(/^reports-pnlProduct-.*\.csv$/)
  await expect(page.getByText('جهّز التقرير')).toBeVisible()
  await expect(page).not.toHaveURL(/export=1/)
  expect(errors).toEqual([])
})

test('the print view renders the formal layout', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/ar/reports?print=1&report=pnlProduct&from=2026-06-16&to=2026-12-09')
  const doc = page.getByTestId('print-report')
  await expect(doc).toContainText('صيدلية الريحان الطبية')
  await expect(doc).toContainText('الرقم الضريبي')
  await expect(doc).toContainText('الربح والخسارة حسب المنتج')
  await expect(doc).toContainText('43,719.43')
  await expect(doc.getByRole('table')).toBeVisible()
  await page.goto('/en/reports?print=1&report=ageing')
  await expect(page.getByTestId('print-report')).toContainText('Stock as of')
  expect(errors).toEqual([])
})
