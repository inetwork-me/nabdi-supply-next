// v1.2 tour: Marketplace › find a product, add it to the (shared) cart, check out (flow 13), as Purchasing.
// AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, next, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
const USER = 'u-fahad-d' // Purchasing: the cart is the store's, shared (user decision 2026-12-15)
const QUERY = { ar: 'قفازات', en: 'gloves' }

for (const locale of LOCALES) {
  test(`marketplace.buy runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'marketplace.buy')

    await expectStep(page, 'search')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `marketplace.buy__${locale}__first`)
    await page.locator('[data-slot=filter-bar] input[type=search]:visible').first().fill(QUERY[locale])
    await expect(page).toHaveURL(/[?&]q=/)
    await next(page)

    await expectStep(page, 'add')
    await expect(visibleTarget(page, 'mkt-add-to-cart')).toBeEnabled()
    await visibleTarget(page, 'mkt-add-to-cart').click()
    await expectStep(page, 'cart')
    await visibleTarget(page, 'mkt-cart').click()

    await expectStep(page, 'split')
    await next(page)
    await expectStep(page, 'checkout')
    await visibleTarget(page, 'mkt-checkout').click()

    await expectStep(page, 'delivery')
    await shot(page, `marketplace.buy__${locale}__middle`)
    await next(page)
    await expectStep(page, 'payment')
    await next(page)
    await expectStep(page, 'place')
    await visibleTarget(page, 'mkt-place').click()

    await expectStep(page, 'placed')
    await expect(visibleTarget(page, 'mkt-placed')).toContainText('PO-1448-')
    await shot(page, `marketplace.buy__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.['marketplace.buy']?.doneAt ?? null).not.toBeNull()
    await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see marketplace.buy', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row="marketplace.buy"]')).toHaveCount(0)
  await resetData(request)
})

// v1.4 tours: every marketplace flow has its own tour (deals, buy again, product page, cart). As Purchasing.
const nextText = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
async function finish(page, request, locale, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`marketplace.deals runs every step (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'marketplace.deals')
    await expectStep(page, 'tab')
    await shot(page, `marketplace.deals__${locale}__first`)
    await visibleTarget(page, 'mkt-tab-deals').click()
    await expectStep(page, 'why')
    await notExplained(page)
    await next(page)
    await expectStep(page, 'add')
    await visibleTarget(page, 'mkt-deal-add').click()
    await expectStep(page, 'cart')
    await shot(page, `marketplace.deals__${locale}__middle`)
    await visibleTarget(page, 'mkt-cart').click()
    await expectStep(page, 'next')
    await notExplained(page)
    await next(page)
    await finish(page, request, locale, 'marketplace.deals')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`marketplace.buyAgain runs every step (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'marketplace.buyAgain')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'mkt-tab-bought').click()
    await expectStep(page, 'compare')
    await notExplained(page)
    await next(page)
    await expectStep(page, 'menu')
    await page.locator('[data-tour="mkt-bought-row"]:visible button[aria-haspopup]').first().click()
    await expectStep(page, 'again')
    await shot(page, `marketplace.buyAgain__${locale}__middle`)
    await visibleTarget(page, 'mkt-buy-again').click()
    await expectStep(page, 'cart')
    await visibleTarget(page, 'mkt-cart').click()
    await expectStep(page, 'next')
    await notExplained(page)
    await next(page)
    await finish(page, request, locale, 'marketplace.buyAgain')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`marketplace.product runs every step (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'marketplace.product')
    await expectStep(page, 'open')
    await page.locator('[data-tour="mkt-product"]:visible a[data-card-link]').first().click()
    await expectStep(page, 'offers')
    await next(page)
    // v1.6: the product card with its image.
    await expectStep(page, 'card')
    await expect(visibleTarget(page, 'mkt-product-card').locator('[data-slot="product-image"] img')).toBeVisible()
    await next(page)
    await expectStep(page, 'choose')
    await visibleTarget(page, 'mkt-offer-row').click()
    await expectStep(page, 'market')
    await notExplained(page)
    await shot(page, `marketplace.product__${locale}__middle`)
    await next(page)
    await expectStep(page, 'qty')
    await visibleTarget(page, 'mkt-buy-qty').fill('300')
    await next(page)
    await expectStep(page, 'larger')
    await next(page)
    await expectStep(page, 'add')
    await visibleTarget(page, 'mkt-buy-add').click()
    await expectStep(page, 'cart')
    await notExplained(page)
    await shot(page, `marketplace.product__${locale}__last`)
    await next(page)
    await finish(page, request, locale, 'marketplace.product')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`marketplace.cart runs every step (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'marketplace.cart')
    await expectStep(page, 'open')
    await visibleTarget(page, 'mkt-cart').click()
    await expectStep(page, 'split')
    await next(page)
    await expectStep(page, 'qty')
    // the stepper's + (the last button of the stepper; the bin is the line's last button)
    const buttons = page.locator('[data-tour="mkt-cart-line"]:visible button')
    await buttons.nth(1).click()
    await expectStep(page, 'remove')
    await shot(page, `marketplace.cart__${locale}__middle`)
    await nextText(page)
    await expectStep(page, 'next')
    await notExplained(page)
    await nextText(page)
    await finish(page, request, locale, 'marketplace.cart')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// ─── v1.5: a tour for every marketplace flow (docs/tours-inventory/marketplace.md). As Purchasing. ─────────────────
const ML = {
  ar: {
    filters: /^الفلاتر/, show: 'اعرض النتائج',
    delivery: ['التوصيل', 'يوصل خلال يومين'], provider: ['كل المزوّدين', 'مستودع الخليج الطبي'], category: ['كل الفئات', 'وقاية'],
    expiry: ['الصلاحية', 'تنتهي بعد 60 يوم أو أكثر'], period: ['الفترة', 'آخر سنة'], nothing: 'جهاز رنين',
  },
  en: {
    filters: /^Filters/, show: 'Show results',
    delivery: ['Delivery', 'Delivers within 2 days'], provider: ['All providers', 'Gulf Medical Depot'], category: ['All categories', 'Protection'],
    expiry: ['Shelf life', 'Expires in 60+ days'], period: ['Period', 'Last year'], nothing: 'MRI scanner',
  },
}
const wide = (page) => (page.viewportSize()?.width ?? 1440) >= 1024

/** Pick a filter Select option: inline at 1024+, inside the Filters sheet below. */
async function pickFilter(page, locale, [name, option]) {
  if (!wide(page)) {
    const sheet = page.getByRole('dialog', { name: locale === 'ar' ? 'الفلاتر' : 'Filters' })
    if (!(await sheet.count())) await page.locator('[data-slot=filter-bar]:visible').getByRole('button', { name: ML[locale].filters }).click()
    await expect(sheet).toBeVisible()
  }
  await page.getByRole('combobox', { name, exact: true }).locator('visible=true').first().click()
  await page.getByRole('option', { name: option, exact: true }).click()
}
async function closeSheet(page, locale) {
  if (wide(page)) return
  const sheet = page.getByRole('dialog', { name: locale === 'ar' ? 'الفلاتر' : 'Filters' })
  if (await sheet.count()) await sheet.getByRole('button', { name: ML[locale].show }).click()
  await expect(sheet).toHaveCount(0)
}
/** Start a tour as Purchasing on fresh data; `body` does the steps; then the full done card. */
function tourTest(id, body, { user = USER } = {}) {
  for (const locale of LOCALES) {
    test(`${id} runs every step (${locale})`, async ({ page, request }) => {
      test.setTimeout(120000)
      const errors = trackErrors(page)
      await resetData(request)
      await asUser(request, user)
      await startFromHelp(page, locale, id)
      await body(page, locale, request)
      await expect(card(page)).toHaveAttribute('data-tour-card', 'done'), { timeout: 15000 }
      await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
      await expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
      await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
      await expect(card(page)).toHaveCount(0)
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}
const step = async (page, key) => {
  await expectStep(page, key)
  await notExplained(page)
}

tourTest('marketplace.browse', async (page) => {
  await step(page, 'tabs')
  await nextText(page)
  await step(page, 'card')
  await nextText(page)
  await step(page, 'tip')
  await nextText(page)
  await step(page, 'pager')
  await nextText(page)
})

tourTest('marketplace.filter', async (page, locale) => {
  await step(page, 'delivery')
  await pickFilter(page, locale, ML[locale].delivery)
  await expectStep(page, 'provider')
  await pickFilter(page, locale, ML[locale].provider)
  await closeSheet(page, locale)
  await step(page, 'results')
  await nextText(page)
  if (wide(page)) {
    await expectStep(page, 'reset')
    await page.locator('[data-slot=filter-bar]:visible > div:first-child > div:first-child > button:last-child').click()
    await expect(page).not.toHaveURL(/delivery=/)
  }
})

tourTest('marketplace.categories', async (page, locale) => {
  await step(page, 'add')
  await pickFilter(page, locale, ML[locale].category)
  await closeSheet(page, locale)
  await step(page, 'chip')
  await nextText(page)
  await step(page, 'remove')
  await page.locator('[data-slot=filter-bar]:visible [data-slot=filter-chip]').first().locator('button').click()
  await step(page, 'all')
  await expect(page).not.toHaveURL(/category=/)
  await nextText(page)
})

tourTest('marketplace.notFound', async (page, locale) => {
  await step(page, 'search')
  await page.locator('[data-slot=filter-bar] input[type=search]:visible').first().fill(ML[locale].nothing)
  await expect(page).toHaveURL(/[?&]q=/)
  await nextText(page)
  await step(page, 'empty')
  await nextText(page)
  await step(page, 'rfq')
  await visibleTarget(page, 'mkt-empty-rfq').click()
  await step(page, 'next')
  await expect(page).toHaveURL(/\/rfq\/new/)
  await nextText(page)
})

tourTest('marketplace.tip', async (page) => {
  await step(page, 'tip')
  await nextText(page)
  await step(page, 'open')
  await visibleTarget(page, 'mkt-tip').locator('a').first().click()
  await step(page, 'qty')
  await expect(page).toHaveURL(/offer=/)
  await nextText(page)
  await step(page, 'add')
  await visibleTarget(page, 'mkt-buy-add').click()
  await expect(page).toHaveURL(/\/marketplace\/cart/)
})

tourTest('marketplace.requestPrices', async (page) => {
  await expectStep(page, 'open')
  if (wide(page)) await visibleTarget(page, 'mkt-request-prices').click()
  else await nextText(page) // below 1024 the page top drops the secondary button: the step is explained, Next opens the page
  await expectStep(page, 'next')
  await expect(page).toHaveURL(/\/rfq\/new/)
  await nextText(page)
})

tourTest('marketplace.rfqLarger', async (page) => {
  await step(page, 'open')
  await page.locator('[data-tour="mkt-product"]:visible a[data-card-link]').first().click()
  await step(page, 'qty')
  await visibleTarget(page, 'mkt-buy-qty').fill('1000')
  await nextText(page)
  await step(page, 'larger')
  await visibleTarget(page, 'mkt-buy-rfq').click()
  await step(page, 'next')
  await expect(page).toHaveURL(/\/rfq\/new\?.*qty=1000/)
  await nextText(page)
})

tourTest('marketplace.viewProvider', async (page) => {
  await step(page, 'open')
  await page.locator('[data-tour="mkt-product"]:visible a[data-card-link]').first().click()
  await step(page, 'menu')
  await page.locator('[data-tour="mkt-offer-row"]:visible button[aria-haspopup]').first().click()
  await step(page, 'provider')
  await visibleTarget(page, 'mkt-view-provider').click()
  await expect(page).toHaveURL(/\/providers\//, { timeout: 30000 })
})

tourTest('marketplace.dealsFilter', async (page, locale) => {
  await step(page, 'tab')
  await visibleTarget(page, 'mkt-tab-deals').click()
  await step(page, 'expiry')
  await pickFilter(page, locale, ML[locale].expiry)
  await closeSheet(page, locale)
  await step(page, 'results')
  await nextText(page)
  if (wide(page)) {
    await expectStep(page, 'reset')
    await page.locator('[data-slot=filter-bar]:visible > div:first-child > div:first-child > button:last-child').click()
    await expect(page).not.toHaveURL(/expiry=/)
  }
})

tourTest('marketplace.boughtFilter', async (page, locale) => {
  await step(page, 'tab')
  await visibleTarget(page, 'mkt-tab-bought').click()
  await step(page, 'period')
  await pickFilter(page, locale, ML[locale].period)
  await closeSheet(page, locale)
  await step(page, 'table')
  await nextText(page)
})

tourTest('marketplace.viewOffers', async (page) => {
  await step(page, 'tab')
  await visibleTarget(page, 'mkt-tab-bought').click()
  await step(page, 'menu')
  await page.locator('[data-tour="mkt-bought-row"]:visible button[aria-haspopup]').first().click()
  await step(page, 'offers')
  await visibleTarget(page, 'mkt-view-offers').click()
  await step(page, 'read')
  await expect(page).toHaveURL(/\/marketplace\/products\//)
  await nextText(page)
})

tourTest('marketplace.cartRemove', async (page) => {
  await step(page, 'open')
  await visibleTarget(page, 'mkt-cart').click()
  await step(page, 'remove')
  await page.locator('[data-tour="mkt-cart-line"]:visible [data-slot=cart-item] > div:last-child button').first().click()
  await step(page, 'result')
  await expect(page.locator('[data-slot=cart-item]:visible')).toHaveCount(2)
  await nextText(page)
  await step(page, 'shop')
  await visibleTarget(page, 'mkt-continue').click()
  await expect(page).toHaveURL(/\/marketplace$/)
})

tourTest('marketplace.checkoutDetails', async (page) => {
  await step(page, 'open')
  await visibleTarget(page, 'mkt-checkout').click()
  await step(page, 'branch')
  await nextText(page)
  await step(page, 'date')
  await nextText(page)
  await step(page, 'note')
  await expect(visibleTarget(page, 'mkt-co-note')).not.toHaveValue('')
  await nextText(page)
  await step(page, 'saved')
  await nextText(page)
})

for (const [id, pay, last] of [['marketplace.payCard', 'card', 'po'], ['marketplace.payBank', 'bank', 'track']]) {
  tourTest(id, async (page) => {
    await step(page, 'open')
    await visibleTarget(page, 'mkt-checkout').click()
    await step(page, pay)
    await visibleTarget(page, `mkt-pay-${pay}`).click()
    await step(page, 'place')
    await visibleTarget(page, 'mkt-place').click()
    await step(page, 'placed')
    await expect(visibleTarget(page, 'mkt-placed')).toContainText('PO-1448-')
    await nextText(page)
    await step(page, last)
    await visibleTarget(page, last === 'po' ? 'mkt-placed-po' : 'mkt-track').click()
    await expect(page).toHaveURL(/\/purchase-orders/, { timeout: 30000 })
  })
}
