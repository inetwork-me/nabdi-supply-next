// v1.2 pilot tour: RFQ › send a request for prices (flow 6), as Purchasing, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, next, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })

for (const locale of LOCALES) {
  test(`rfq.send runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.send')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `rfq.send__${locale}__first`)
    await visibleTarget(page, 'rfq-new-button').click()

    await expectStep(page, 'product')
    await visibleTarget(page, 'rfq-line-product').click()
    // the picker is open: the tour steps aside (pill, no ring)
    await expect(page.locator('[data-tour-card="pill"]')).toBeVisible()
    await expect(page.locator('[data-tour-ring]')).toHaveCount(0)
    await pickFirstOption(page)

    await expectStep(page, 'qty')
    await visibleTarget(page, 'rfq-line-qty').fill('120')
    await next(page)

    await expectStep(page, 'target')
    await next(page)
    await expectStep(page, 'recipients')
    await shot(page, `rfq.send__${locale}__middle`)
    await next(page)
    await expectStep(page, 'delivery')
    await next(page)

    await expectStep(page, 'send')
    await visibleTarget(page, 'rfq-send').click()
    await expectStep(page, 'confirm')
    // the target sits inside the dialog: highlighted as usual, the card stays clear of it
    const box = await visibleTarget(page, 'rfq-send-confirm').boundingBox()
    const cb = await card(page).boundingBox()
    expect(cb.x + cb.width <= box.x || cb.x >= box.x + box.width || cb.y + cb.height <= box.y || cb.y >= box.y + box.height).toBe(true)
    await visibleTarget(page, 'rfq-send-confirm').click()

    await expectStep(page, 'sent')
    await expect(visibleTarget(page, 'rfq-list-newest')).toContainText('RFQ-1448-064')
    await shot(page, `rfq.send__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await shot(page, `rfq.send__${locale}__done`)

    // progress saved on the user
    await expect.poll(async () => (await (await request.get('/api/users/u-fahad-d')).json()).tourProgress?.['rfq.send']?.doneAt ?? null).not.toBeNull()
    await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Sales does not see rfq.send; a direct start says so', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-majed')
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour-row="rfq.send"]')).toHaveCount(0)
  await page.goto('/ar/help/articles/art-007')
  await page.getByRole('button', { name: 'وريني في النظام' }).filter({ visible: true }).first().click()
  await expect(card(page)).toHaveAttribute('data-tour-card', 'denied')
  await expect(card(page)).toContainText('مسؤول مشتريات')
  await shot(page, 'rfq.send__ar__denied')
  await card(page).getByRole('button', { name: 'طيب' }).click()
  await expect(card(page)).toHaveCount(0)
  await resetData(request)
})

test('quick tour and the first sign-in alert', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-fahad-d')
  await page.goto('/en/dashboard')
  const intro = page.locator('[data-tour="dashboard-intro"]')
  await expect(intro).toBeVisible()
  await shot(page, 'intro__en')
  const saved = page.waitForResponse((r) => r.url().includes('/api/actions/tours/progress') && r.ok())
  await intro.getByRole('button', { name: 'Not now' }).click()
  await saved
  await expect(intro).toHaveCount(0)
  await page.reload()
  await expect(page.locator('h1').first()).toBeAttached()
  await expect(intro).toHaveCount(0)

  await page.goto('/en/rfq')
  await page.waitForLoadState('networkidle')
  const menu = page.getByRole('menuitem', { name: 'Quick tour' })
  await expect(async () => {
    await page.getByRole('button', { name: /^My account/ }).click()
    await expect(menu).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 15000 })
  await menu.click()
  await expectStep(page, 'open')
  await page.keyboard.press('Escape')
  await expect(card(page)).toHaveCount(0)
  await resetData(request)
})
