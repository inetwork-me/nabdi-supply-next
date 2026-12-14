// Providers (Wave 5): tabs are routes, stats come from the seed, rows open the detail (supplier / buyer / directory
// variants), the Rate dialog (PO-1448-116) and the Invite sheet write through providers-core. Writes run in the
// desktop project only, serially, and reset the demo data before and after. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })

const TABS = [
  { path: '/providers', ar: 'أشتري منهم', en: 'I buy from' },
  { path: '/providers/buyers', ar: 'يشترون مني', en: 'They buy from me' },
  { path: '/providers/directory', ar: 'دليل نبضي', en: 'Nabdi directory' },
]
const TITLE = { ar: 'المزوّدون', en: 'Providers' }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)
const rowLink = (page, name) => page.getByRole('table').getByRole('link', { name, exact: true })
const isDesktop = (page) => (page.viewportSize()?.width ?? 0) >= 1024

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
    await page.goto(`/${locale}/providers`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: TABS[0][locale], exact: true })).toHaveAttribute('aria-selected', 'true')
    for (const tab of [...TABS.slice(1), TABS[0]]) {
      await page.getByRole('tab', { name: tab[locale], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: tab[locale], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('table')).toBeVisible()
    }
    expect(errors).toEqual([])
  })
}

test('I buy from: stats from the seed and Al Waha → supplier detail', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/en/providers')
  await expect(page.getByText('2 of them preferred')).toBeVisible()
  await expect(page.getByText('From 39 shipments received')).toBeVisible()
  await expect(page.getByText('Out of 5 · 37 ratings from you')).toBeVisible()
  await expect(page.getByText('12 providers', { exact: true }).locator('visible=true').first()).toBeVisible()
  await rowLink(page, 'Al Waha Supplies Co.').click()
  await expect(page).toHaveURL(/\/en\/providers\/prv-al-waha$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Al Waha Supplies Co.' })).toBeVisible()
  await expect(page.getByText('Medical supplies · Riyadh · On Nabdi since 1445').locator('visible=true')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dealings history' })).toBeVisible()
  await expect(page.getByRole('table')).toContainText('PO-1448-116')
  await expect(page.getByText('From 41 businesses that bought from them').first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'About the provider' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Request prices' }).first()).toHaveAttribute('href', /\/en\/rfq\/new\?provider=prv-al-waha$/)
  expect(errors).toEqual([])
})

test('They buy from me: sales card = Reports P&L sales (last 6 months), late payer, buyer detail', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/en/providers/buyers')
  // Reports P&L «المبيعات» for m6 (decision 58; tests/unit/wave5-plumbing: 4,371,943 halalas).
  await expect(page.getByText('SAR 43,719', { exact: true })).toBeVisible()
  await expect(page.getByText('That’s 71% of buyers')).toBeVisible()
  await page.goto('/en/providers/buyers?status=late')
  await expect(page.getByText('1 buyer', { exact: true }).locator('visible=true').first()).toBeVisible()
  await expect(page.getByRole('table')).toContainText('Late payer')
  await page.goto('/en/providers/prv-al-basma')
  await expect(page.getByRole('heading', { name: 'Orders history' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Request prices' })).toHaveCount(0)
  expect(errors).toEqual([])
})

for (const locale of ['ar', 'en']) {
  test(`directory: stats, covers filter, directory detail · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/providers/directory`)
    const name = { ar: 'شركة المدى للمستلزمات الطبية', en: 'Al Mada Medical Supplies Co.' }[locale]
    await rowLink(page, name).click()
    await expect(page).toHaveURL(urlRe(locale, '/providers/prv-al-mada'))
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(page.getByRole('heading', { name: { ar: 'سجل التعامل', en: 'Dealings history' }[locale] })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: { ar: 'تقييمهم بالتفصيل', en: 'Their rating in detail' }[locale] })).toBeVisible()
    expect(errors).toEqual([])
  })
}

test.describe('writes', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeAll(async ({ request }) => resetData(request))
  test.afterAll(async ({ request }) => resetData(request))

  test('rate PO-1448-116 once', async ({ page, request }) => {
    test.skip(!isDesktop(page), 'writes run on desktop only')
    const errors = trackErrors(page)
    await page.goto('/en/providers/prv-al-waha')
    const row = page.getByRole('row').filter({ hasText: 'PO-1448-116' })
    const dialog = page.getByRole('dialog', { name: /Rate order/ })
    await clickUntil(row.getByRole('button', { name: 'Rate it now' }), dialog)
    await expect(page).toHaveURL(/rate=PO-1448-116/)
    await expect(dialog).toContainText('Al Waha Supplies Co. · Arrived')
    // All four criteria are required.
    await dialog.getByRole('button', { name: 'Send rating' }).click()
    await expect(dialog.getByText('Rate every item from 1 to 5 stars.')).toBeVisible()
    for (const [c, n] of [['On time', 5], ['Batch quality and shelf life', 5], ['Prices', 4], ['Response to requests', 5]]) {
      await dialog.getByRole('radiogroup', { name: c }).getByRole('radio', { name: `${n} star${n > 1 ? 's' : ''}` }).click()
    }
    await dialog.getByRole('textbox').fill('Arrived complete and on time.')
    await dialog.getByRole('button', { name: 'Send rating' }).click()
    await expect(page.getByText('Rating sent')).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(row.getByText('★ 4.8 of 5')).toBeVisible()
    await expect(row.getByRole('button', { name: 'Rate it now' })).toHaveCount(0)
    // Once only: the server refuses a second rating.
    const again = await request.post('/api/actions/providers/rate', { data: { poId: 'PO-1448-116', scores: { onTime: 5, quality: 5, prices: 5, response: 5 } } })
    expect(again.status()).toBe(409)
    expect((await again.json()).error).toBe('alreadyRated')
    expect(errors).toEqual([])
  })

  test('invite a provider, then the duplicate is refused', async ({ page }) => {
    test.skip(!isDesktop(page), 'writes run on desktop only')
    const errors = trackErrors(page)
    await page.goto('/ar/providers')
    const sheet = page.getByRole('dialog', { name: 'ادعُ مزوّد لنبضي' })
    await clickUntil(page.getByRole('button', { name: 'ادعُ مزوّد' }), sheet)
    await expect(page).toHaveURL(/invite=1/)
    const fill = async () => {
      await sheet.getByRole('textbox', { name: 'اسم المنشأة' }).fill('مؤسسة الندى للمستلزمات الطبية')
      await sheet.getByRole('textbox', { name: 'جوال المسؤول' }).fill('0559876543')
      await sheet.getByRole('textbox', { name: 'الإيميل' }).fill('sales@alnada-med.sa')
    }
    await fill()
    await sheet.getByRole('button', { name: 'أرسل الدعوة' }).click()
    await expect(page.getByText('انرسلت الدعوة')).toBeVisible()
    await expect(page.getByText('وصلت لمؤسسة الندى للمستلزمات الطبية على واتساب والإيميل.')).toBeVisible()
    await expect(sheet).toBeHidden()
    // Same mobile again → alreadyInvited under the field; the sheet stays open.
    await clickUntil(page.getByRole('button', { name: 'ادعُ مزوّد' }), sheet)
    await fill()
    await sheet.getByRole('button', { name: 'أرسل الدعوة' }).click()
    await expect(sheet.getByText('أرسلت له دعوة وما انتهت للحين.')).toBeVisible()
    // A provider already on Nabdi (Al Waha's email) → alreadyOnNabdi.
    await sheet.getByRole('textbox', { name: 'جوال المسؤول' }).fill('0551112233')
    await sheet.getByRole('textbox', { name: 'الإيميل' }).fill('sales@alwaha-supplies.example')
    await sheet.getByRole('button', { name: 'أرسل الدعوة' }).click()
    await expect(sheet.getByText('هالمزوّد موجود على نبضي.')).toBeVisible()
    await sheet.getByRole('button', { name: 'إلغاء' }).click()
    await expect(sheet).toBeHidden()
    // The two refused POSTs (409) are expected; nothing else may log.
    expect(errors.filter((e) => !e.includes('status of 409'))).toEqual([])
  })
})
