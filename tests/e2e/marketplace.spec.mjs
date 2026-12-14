// Marketplace (Wave 4): browse tabs are routes, the product page, cart, checkout and order placed render in AR and EN;
// the grid "Add to cart" stays on the page with a toast; a full checkout makes one market PO per provider waiting for
// the second approver (the creator never approves); a stale cart answers 409 cartChanged. Writes run in the desktop
// project only and reset the demo data afterwards. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, p) => new RegExp(`/${locale}${esc(p)}/?(?:[?#].*)?$`)
const crumbNow = (page) => page.getByRole('navigation', { name: 'breadcrumb' }).locator('[aria-current="page"]')
/** The visible copy of a text (the Page Header renders a desktop and a mobile copy; one is hidden). */
const txt = (page, text) => page.getByText(text).filter({ visible: true })
const h1 = (page, name) => page.getByRole('heading', { level: 1, name, exact: true })

const T = {
  ar: { title: 'السوق', tabs: ['كل المنتجات', 'عروض قرب الانتهاء', 'اشتريتها قبل'], cart: 'السلة', checkout: 'إتمام الطلب', add: 'أضف للسلة', viewCart: 'شوف السلة', placed: 'طلبك وصل للمزوّدين', place: 'أكّد الطلب وأنشئ أوامر الشراء' },
  en: { title: 'Marketplace', tabs: ['All products', 'Near-expiry deals', 'Bought before'], cart: 'Cart', checkout: 'Checkout', add: 'Add to cart', viewCart: 'View cart', placed: 'Your order reached the providers', place: 'Confirm and create purchase orders' },
}
const TAB_PATHS = ['/marketplace', '/marketplace/deals', '/marketplace/bought-before']
const GLOVES = { ar: 'قفازات نيتريل مقاس M (100 قطعة)', en: 'Nitrile gloves size M (100 pcs)' }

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
  test(`browse tabs route and keep the page · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/marketplace`)
    await expect(h1(page, T[locale].title)).toBeVisible()
    await expect(page.getByRole('link', { name: new RegExp(`^${esc(T[locale].cart)}`) }).first()).toHaveAttribute('href', `/${locale}/marketplace/cart`)
    for (const i of [1, 2, 0]) {
      await page.getByRole('tab', { name: T[locale].tabs[i], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, TAB_PATHS[i]))
      await expect(page.getByRole('tab', { name: T[locale].tabs[i], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(h1(page, T[locale].title)).toBeVisible()
      await expect(crumbNow(page)).toHaveText(T[locale].title)
    }
    // All products: 8 cards a page; Deals: 6 offer cards; Bought before: a table.
    await expect(page.locator('[data-slot=product-card]')).toHaveCount(8)
    await page.goto(`/${locale}/marketplace/deals`)
    await expect(page.locator('[data-slot=offer-card]')).toHaveCount(6)
    await page.goto(`/${locale}/marketplace/bought-before`)
    if ((page.viewportSize()?.width ?? 0) >= 768) await expect(page.getByRole('table')).toBeVisible()
    expect(errors).toEqual([])
  })

  test(`product, cart and checkout render · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/marketplace/products/prd-gloves-m`)
    await expect(h1(page, GLOVES[locale])).toBeVisible()
    await expect(txt(page, locale === 'ar' ? 'NS-GLV-M100 · مستهلكات · 5 مزوّدين يبيعونه الحين' : 'NS-GLV-M100 · Consumables · 5 providers selling it now')).toBeVisible()
    await expect(page.getByRole('heading', { name: locale === 'ar' ? 'اشترِ من العرض المختار' : 'Buy the chosen offer' })).toBeVisible()
    await expect(txt(page, locale === 'ar' ? '5,152.00 ر.س' : 'SAR 5,152.00')).toBeVisible()

    await page.goto(`/${locale}/marketplace/cart`)
    await expect(h1(page, T[locale].cart)).toBeVisible()
    await expect(crumbNow(page)).toHaveText(T[locale].cart)
    await expect(txt(page, locale === 'ar' ? '9,234.50 ر.س' : 'SAR 9,234.50')).toBeVisible()

    await page.goto(`/${locale}/marketplace/checkout`)
    await expect(h1(page, T[locale].checkout)).toBeVisible()
    await expect(crumbNow(page)).toHaveText(T[locale].checkout)
    await expect(page.getByRole('radiogroup')).toBeVisible()
    await expect(txt(page, locale === 'ar' ? /فهد القحطاني/ : /Fahad Al Qahtani/)).toBeVisible()
    expect(errors).toEqual([])
  })
}

test.describe('writes', () => {
  test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== 'desktop', 'writes run once (desktop)'))
  test.afterEach(async ({ request }) => resetData(request))

  test('grid "Add to cart" adds the cheapest offer at its minimum and stays on the page', async ({ page, request }) => {
    await resetData(request)
    const errors = trackErrors(page)
    await page.goto('/en/marketplace?q=syringes 5 ml')
    const add = page.getByRole('button', { name: /^Add to cart: Syringes 5 ml/ })
    await clickUntil(add, page.getByRole('button', { name: 'View cart' }))
    await expect(page).toHaveURL(/\/en\/marketplace\?q=/)
    await expect(page.getByRole('link', { name: 'Cart · 4' })).toBeVisible()
    const cart = await (await request.get('/api/cart')).json()
    expect(cart.lines).toHaveLength(4)
    await page.getByRole('button', { name: 'View cart' }).click()
    await expect(page).toHaveURL(/\/en\/marketplace\/cart$/)
    expect(errors).toEqual([])
  })

  test('full checkout: two POs pending approval for Fahad, offers drop, cart empties', async ({ page, request }) => {
    await resetData(request)
    const before = await (await request.get('/api/marketOffers/off-gl-m-gulf')).json()
    await page.goto('/en/marketplace/checkout')
    await page.getByRole('button', { name: T.en.place }).click()
    await expect(page).toHaveURL(/\/en\/marketplace\/placed\?pos=PO-1448-128,PO-1448-129$/)
    await expect(h1(page, T.en.placed)).toBeVisible()
    await expect(txt(page, 'Split into 2 purchase orders awaiting approval by Fahad Al Qahtani')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Gulf Medical Depot' })).toHaveAttribute('href', '/en/purchase-orders/PO-1448-128')
    await expect(page.getByRole('link', { name: 'Track purchase orders' })).toHaveAttribute('href', '/en/purchase-orders/approval')

    for (const [id, provider] of [['PO-1448-128', 'prv-gulf'], ['PO-1448-129', 'prv-al-waha']]) {
      const po = await (await request.get(`/api/purchaseOrders/${id}`)).json()
      expect(po).toMatchObject({ source: 'market', providerId: provider, status: 'pending-approval', createdBy: 'u-reem', branchId: 'br-nakheel' })
      expect(po.approvals).toEqual([expect.objectContaining({ userId: 'u-fahad-q', decision: 'pending', step: 2, reason: 'ownOrder' })])
    }
    const gulf = await (await request.get('/api/purchaseOrders/PO-1448-128')).json()
    expect(gulf.totalHalalas).toBe(727950)
    const after = await (await request.get('/api/marketOffers/off-gl-m-gulf')).json()
    expect(after.available).toBe(before.available - 200)
    const cart = await (await request.get('/api/cart')).json()
    expect(cart.lines).toEqual([])

    // Reload-safe; the cart page shows the empty state and checkout redirects to it.
    await page.reload()
    await expect(h1(page, T.en.placed)).toBeVisible()
    await page.goto('/en/marketplace/checkout')
    await expect(page).toHaveURL(/\/en\/marketplace\/cart$/)
    await expect(txt(page, 'Your cart is empty')).toBeVisible()
  })

  test('a stale cart answers 409 cartChanged and blocks checkout until the line is fixed', async ({ page, request }) => {
    await resetData(request)
    await page.goto('/ar/marketplace/checkout')
    await expect(h1(page, T.ar.checkout)).toBeVisible()
    // Another buyer takes most of the Gulf gloves batch (the cart holds 200; only 100 are left).
    await request.get('/api/marketOffers')
    const file = path.join(process.cwd(), 'data', 'db', 'marketOffers.json')
    const rows = JSON.parse(await fs.readFile(file, 'utf8'))
    await fs.writeFile(file, JSON.stringify(rows.map((o) => (o.id === 'off-gl-m-gulf' ? { ...o, available: 100 } : o)), null, 2))

    const api = await request.post('/api/actions/marketplace/checkout', { data: { branchId: 'br-nakheel', deliverBy: '2026-12-14', paymentMethod: 'terms-30', note: null } })
    expect(api.status()).toBe(409)
    expect((await api.json()).error).toBe('cartChanged')

    await page.getByRole('button', { name: T.ar.place }).click()
    await expect(txt(page, 'السلة تغيرت، راجعها وأكّد مرة ثانية.')).toBeVisible()
    expect((await (await request.get('/api/purchaseOrders/PO-1448-128')).status())).toBe(404)

    await page.goto('/ar/marketplace/cart')
    await expect(txt(page, 'هالعرض ما عاد متوفر، شيله من السلة أو اختر عرض ثاني.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'كمّل الطلب' })).toBeDisabled()
    await page.getByRole('button', { name: `شيل من السلة: ${GLOVES.ar}` }).click()
    await expect(page.getByRole('button', { name: 'كمّل الطلب' })).toBeEnabled()
    const cart = await (await request.get('/api/cart')).json()
    expect(cart.lines.map((l) => l.offerId)).toEqual(['off-msk-gulf', 'off-gz-waha'])
  })
})
