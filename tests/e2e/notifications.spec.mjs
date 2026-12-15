// Notifications (Wave 6, map §3): tabs are routes, rows render from the seed with groups / counts / New badges, the
// Channels card, the settings sheet in the URL (?settings=1), the dev state previews; and the writes (mark all as read
// per tab, row click → read + its target route, settings save). Writes run in the desktop project only, serial, from
// the seed, and reset the demo data before and after. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })

const TABS = [
  { key: 'all', path: '/notifications', ar: 'الكل', en: 'All', title: { ar: 'كل الإشعارات', en: 'All notifications' } },
  { key: 'orders', path: '/notifications/orders', ar: 'الطلبات', en: 'Orders', title: { ar: 'إشعارات الطلبات', en: 'Order notifications' } },
  { key: 'stock', path: '/notifications/stock', ar: 'المخزون والانتهاء', en: 'Stock and expiry', title: { ar: 'إشعارات المخزون والانتهاء', en: 'Stock and expiry notifications' } },
  { key: 'payments', path: '/notifications/payments', ar: 'المدفوعات', en: 'Payments', title: { ar: 'إشعارات المدفوعات', en: 'Payment notifications' } },
]
const TITLE = { ar: 'الإشعارات', en: 'Notifications' }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, p) => new RegExp(`/${locale}${esc(p)}/?(?:[?#].*)?$`)
/** Text with ids / money that may be wrapped in LTR isolate marks. */
const loose = (s) => new RegExp(esc(s).replace(/ /g, '\\s*[\\u2066-\\u2069\\u200e]*\\s*').replace(/(PO|SO|RFQ|INV|B)-/g, '[\\u2066-\\u2069]*$1-'))
const listCard = (page, locale, tab = 'all') => page.locator('[data-slot=card]').filter({ has: page.getByRole('heading', { level: 2, name: TABS.find((x) => x.key === tab).title[locale], exact: true }) })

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
  test(`tabs route and show their list · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/notifications`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: TABS[0][locale], exact: true })).toHaveAttribute('aria-selected', 'true')
    for (const tab of [...TABS.slice(1), TABS[0]]) {
      await page.getByRole('tab', { name: tab[locale], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: tab[locale], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('heading', { level: 2, name: tab.title[locale], exact: true })).toBeVisible()
    }
    expect(errors).toEqual([])
  })
}

test('All (AR): groups, rows from the seed, links and the Channels card', async ({ page, request }) => {
  // Relative times read the demo clock, which moves on with every write: start from the seed (clock at 10:40).
  await resetData(request)
  await page.goto('/ar/notifications')
  const card = listCard(page, 'ar')
  await expect(card.getByRole('heading', { level: 3 })).toHaveText(['اليوم', 'أمس', 'هذا الأسبوع'])
  await expect(card.getByRole('link')).toHaveCount(9)
  const po = card.getByRole('link', { name: loose('أمر الشراء PO-1448-125 انشحن') })
  await expect(po).toHaveAttribute('href', '/ar/purchase-orders/PO-1448-125')
  await expect(po).toContainText('شركة الواحة للمستلزمات شحنت 3 أصناف، ويوصل فرع النخيل اليوم.')
  await expect(po).toContainText('قبل 20 دقيقة')
  await expect(card.getByRole('link', { name: /مخزون منخفض في فرع العليا/ })).toContainText('الأحد')
  await expect(card.getByRole('link', { name: /فاتورة مزوّد تستحق بعد 3 أيام/ })).toHaveAttribute('href', '/ar/invoices/NV-77804')
  const ch = page.locator('[data-slot=card]').filter({ has: page.getByRole('heading', { name: 'توصلك الإشعارات على' }) })
  await expect(ch).toContainText('داخل النظام')
  await expect(ch).toContainText('ملخص يومي الساعة 8 الصبح')
  await expect(ch.getByRole('button', { name: 'عدّل إعدادات الإشعارات' })).toBeVisible()
})

test('Stock (EN): count, New badges, targets', async ({ page }) => {
  await page.goto('/en/notifications/stock')
  const card = listCard(page, 'en', 'stock')
  await expect(card.getByRole('link')).toHaveCount(3)
  await expect(card.getByRole('link', { name: /A batch is nearing expiry/ })).toHaveAttribute('href', '/en/stock/near-expiry?q=B-2609-0233')
  await expect(card.getByRole('link', { name: /The assistant suggests a reorder/ })).toHaveAttribute('href', '/en/assistant?rec=rec-066&open=math')
  await expect(card.getByRole('link', { name: /Low stock at Al Olaya/ })).toContainText('enough for 2 days')
})

test('settings sheet opens from the URL and closes back to the tab', async ({ page }, info) => {
  const errors = trackErrors(page)
  await page.goto('/en/notifications/orders')
  const open = info.project.name === 'desktop'
    ? page.getByRole('button', { name: 'Notification settings', exact: true })
    : page.getByRole('button', { name: 'Edit notification settings' })
  const sheet = page.getByRole('dialog', { name: 'Notification settings' })
  await clickUntil(open, sheet)
  await expect(page).toHaveURL(/\/en\/notifications\/orders\?settings=1$/)
  await expect(sheet.getByRole('switch', { name: 'Orders' })).toBeChecked()
  await expect(sheet.getByRole('checkbox', { name: /In the app/ })).toBeDisabled()
  await expect(sheet.getByRole('checkbox', { name: /In the app/ })).toBeChecked()
  await sheet.getByRole('button', { name: 'Cancel' }).click()
  await expect(sheet).toBeHidden()
  await expect(page).toHaveURL(urlRe('en', '/notifications/orders'))
  await page.goto('/ar/notifications?settings=1')
  await expect(page.getByRole('dialog', { name: 'إعدادات الإشعارات' })).toBeVisible()
  expect(errors).toEqual([])
})

test('state previews: loading, empty, error', async ({ page }) => {
  await page.goto('/ar/notifications?state=empty')
  await expect(page.getByText('ما عندك إشعارات للحين')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'توصلك الإشعارات على' })).toHaveCount(0)
  await page.goto('/en/notifications/payments?state=error')
  await expect(page.getByText('We couldn’t load your notifications')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await page.goto('/en/notifications?state=loading')
  await expect(page.locator('[aria-busy=true]').first()).toBeVisible()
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

  test('seed counts, quiet hours, then mark all as read on Stock', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/ar/notifications')
    await expect(page.getByText('5 جديدة من 9')).toBeVisible()
    await expect(listCard(page, 'ar').getByText('جديد', { exact: true })).toHaveCount(5)
    await expect(page.getByText('من 10 الليل إلى 7 الصبح ما يوصلك إلا العاجل.')).toBeVisible()
    await page.goto('/en/notifications/stock')
    await expect(page.getByText('2 new of 3')).toBeVisible()
    const mark = page.getByRole('button', { name: 'Mark all as read' })
    const toast = page.getByText('All notifications marked as read')
    await clickUntil(mark, toast)
    await expect(page.getByText('3 notifications, nothing new.')).toBeVisible()
    await expect(page.getByText('Nothing new · 3 notifications')).toBeVisible()
    await expect(mark).toBeDisabled()
    await expect(listCard(page, 'en', 'stock').getByText('New', { exact: true })).toHaveCount(0)
    await page.goto('/en/notifications')
    await expect(page.getByText('3 new of 9')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('every row lands on its target and is read after', async ({ page }) => {
    const targets = [
      [/Purchase order .*PO-1448-125.* shipped/, /\/en\/purchase-orders\/PO-1448-125$/],
      [/New sales order .*SO-1448-074/, /\/en\/sales-orders\/SO-1448-074$/],
      [/A batch is nearing expiry/, /\/en\/stock\/near-expiry\?q=B-2609-0233$/],
      [/Payment received/, /\/en\/invoices\/INV-1448-0312$/],
      [/The assistant suggests a reorder/, /\/en\/assistant\?rec=rec-066&open=math$/],
      [/New quote on .*RFQ-1448-031/, /\/en\/compare\/RFQ-1448-031$/],
      [/Invoice 10 days overdue/, /\/en\/invoices\/INV-1448-0297$/],
      [/Low stock at Al Olaya/, /\/en\/stock\/products\/prd-gauze$/],
      [/Provider invoice due in 3 days/, /\/en\/invoices\/NV-77804$/],
    ]
    for (const [name, url] of targets) {
      await page.goto('/en/notifications')
      const link = listCard(page, 'en').getByRole('link', { name })
      await expect(async () => {
        await link.click({ timeout: 5_000 })
        await expect(page).toHaveURL(url, { timeout: 10_000 })
      }).toPass({ timeout: 40_000 })
    }
    await expect(async () => {
      await page.goto('/en/notifications')
      await expect(page.getByText('Nothing new · 9 notifications')).toBeVisible({ timeout: 5_000 })
    }).toPass({ timeout: 30_000 })
    await expect(page.getByRole('button', { name: 'Mark all as read' })).toBeDisabled()
  })

  test('save notification settings (admin): SMS on, quiet hours off', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/en/notifications')
    const sheet = page.getByRole('dialog', { name: 'Notification settings' })
    await clickUntil(page.getByRole('button', { name: 'Notification settings', exact: true }), sheet)
    await sheet.getByRole('checkbox', { name: /^SMS/ }).click()
    await sheet.getByRole('switch', { name: 'Quiet hours' }).click()
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Notification settings saved')).toBeVisible()
    await expect(page.getByText('Changes apply from the next notification.')).toBeVisible()
    await expect(sheet).toBeHidden()
    await expect(page).toHaveURL(urlRe('en', '/notifications'))
    const ch = page.locator('[data-slot=card]').filter({ has: page.getByRole('heading', { name: 'Where notifications reach you' }) })
    await expect(ch.getByText(/^[\u2066-\u2069]*055 000 7721[\u2066-\u2069]*$/)).toBeVisible()
    await expect(ch.getByText('Quiet hours')).toHaveCount(0)
    expect(errors).toEqual([])
  })
})
