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
