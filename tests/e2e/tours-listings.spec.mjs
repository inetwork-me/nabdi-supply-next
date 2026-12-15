// v1.2 tours: My listings › publish (flow 14), near-expiry deal (flow 3, list side), edit/pause/resume (flow 15),
// as Sales, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial', timeout: 120000 })

// The card sits outside a modal sheet (aria-modal), so role queries cannot see it there: press Next by its text.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

const USER = 'u-sara'

async function finish(page, request, locale, id) {
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`listings.publish runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.publish')

    await expectStep(page, 'open')
    await shot(page, `listings.publish__${locale}__first`)
    await visibleTarget(page, 'lst-new').click()
    await expectStep(page, 'product')
    await visibleTarget(page, 'lst-sheet-product').click()
    await pickFirstOption(page)
    await expectStep(page, 'batch')
    const product = (await visibleTarget(page, 'lst-sheet-product').innerText()).trim()
    await next(page)
    await expectStep(page, 'qty')
    await next(page)
    await expectStep(page, 'price')
    await shot(page, `listings.publish__${locale}__middle`)
    await next(page)
    await expectStep(page, 'terms')
    await next(page)
    await expectStep(page, 'publish')
    await visibleTarget(page, 'lst-sheet-submit').click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'lst-row-first')).toContainText(product)
    await shot(page, `listings.publish__${locale}__last`)
    await finish(page, request, locale, 'listings.publish')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`listings.nearExpiryDeal runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.nearExpiryDeal')

    await expectStep(page, 'pill')
    await shot(page, `listings.nearExpiryDeal__${locale}__first`)
    await visibleTarget(page, 'stock-expiry-pill-near').click()
    await expectStep(page, 'menu')
    await expect(page).toHaveURL(/pill=near/)
    await expect(visibleTarget(page, 'stock-expiry-row')).not.toContainText('B-2605-0117')
    const batch = (await visibleTarget(page, 'stock-expiry-row').innerText()).match(/B-\d{4}-\d{4}/)?.[0]
    expect(batch).toBeTruthy()
    // the card takes focus when a step starts; a menu opened in that same instant would close again (a person is slower)
    await page.waitForTimeout(600)
    await page.locator('[data-tour="stock-expiry-row"] [aria-haspopup]:visible').first().click()
    await expect(page.locator('[data-tour-card="pill"]')).toBeVisible()
    await page.locator('[role=menuitem]:visible').filter({ hasText: locale === 'ar' ? 'اعرضها بالسوق' : 'List on the market' }).first().click()

    await expectStep(page, 'batch')
    await expect(page).toHaveURL(new RegExp(`batch=${batch}`))
    await next(page)
    await expectStep(page, 'qty')
    await shot(page, `listings.nearExpiryDeal__${locale}__middle`)
    await next(page)
    await expectStep(page, 'price')
    await next(page)
    await expectStep(page, 'publish')
    await visibleTarget(page, 'lst-sheet-submit').click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'lst-row-first')).toBeVisible()
    await shot(page, `listings.nearExpiryDeal__${locale}__last`)
    await finish(page, request, locale, 'listings.nearExpiryDeal')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`listings.manage runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.manage')

    await expectStep(page, 'row')
    await shot(page, `listings.manage__${locale}__first`)
    await visibleTarget(page, 'lst-row-first').locator('a').first().click()
    await expectStep(page, 'edit')
    await visibleTarget(page, 'lst-edit').click()
    await expectStep(page, 'qty')
    const qty = visibleTarget(page, 'lst-sheet-qty')
    const n = Number(await qty.inputValue())
    await qty.fill(String(n > 1 ? n - 1 : n))
    await next(page)
    await expectStep(page, 'price')
    await next(page)
    await expectStep(page, 'save')
    await visibleTarget(page, 'lst-sheet-submit').click()

    await expectStep(page, 'pause')
    await shot(page, `listings.manage__${locale}__middle`)
    await visibleTarget(page, 'lst-pause').click()
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'lst-pause-confirm').click()
    await expectStep(page, 'paused')
    await expect(page).toHaveURL(/\/listings\/paused/)
    await visibleTarget(page, 'lst-row-paused').locator('a').first().click()
    await expectStep(page, 'resume')
    await visibleTarget(page, 'lst-resume').click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'lst-pause')).toBeVisible()
    await shot(page, `listings.manage__${locale}__last`)
    await finish(page, request, locale, 'listings.manage')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see the listings tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  for (const id of ['listings.publish', 'listings.nearExpiryDeal', 'listings.manage']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})
