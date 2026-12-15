// v1.2 tours: Providers › invite a provider and rate a provider after delivery (flow 22), as Purchasing.
// AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

// Next by text, not role: while a modal overlay is open Radix marks the rest of the page (the tour card too) aria-hidden.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const progress = async (request, user, id) => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null
const close = async (page, locale) => {
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}
const USER = 'u-fahad-d' // Purchasing

test.describe.configure({ mode: 'serial' })

for (const locale of LOCALES) {
  test(`providers.invite runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'providers.invite')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `providers.invite__${locale}__first`)
    await visibleTarget(page, 'prov-invite').click()

    await expectStep(page, 'name')
    // the sheet opens through ?invite=1: let that navigation settle, or the form can remount and drop what was typed
    await page.waitForLoadState('networkidle')
    await visibleTarget(page, 'prov-invite-name').fill(locale === 'ar' ? 'مؤسسة الندى للمستلزمات الطبية' : 'Al Nada Medical Supplies Est.')
    await next(page)
    await expectStep(page, 'mobile')
    await visibleTarget(page, 'prov-invite-mobile').fill('0559876543')
    await next(page)
    await expectStep(page, 'email')
    await visibleTarget(page, 'prov-invite-email').fill('sales@alnada.example')
    await next(page)
    await expectStep(page, 'channels')
    await shot(page, `providers.invite__${locale}__middle`)
    await next(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'prov-invite-send').click()

    await expectStep(page, 'sent')
    await shot(page, `providers.invite__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, USER, 'providers.invite')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`providers.rate runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'providers.rate')

    await expectStep(page, 'history')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `providers.rate__${locale}__first`)
    await next(page)

    await expectStep(page, 'rateNow')
    await visibleTarget(page, 'prov-rate-now').click()

    await expectStep(page, 'stars')
    await page.waitForLoadState('networkidle') // the dialog opens through ?rate=…: let it settle (see invite)
    const groups = page.locator('[data-tour="prov-rate-stars"] [role=radiogroup]')
    await expect(groups).toHaveCount(4)
    for (let i = 0; i < 4; i++) await groups.nth(i).locator('[role=radio]').nth(4).click()
    for (let i = 0; i < 4; i++) await expect(groups.nth(i).locator('[role=radio]').nth(4)).toHaveAttribute('aria-checked', 'true')
    await shot(page, `providers.rate__${locale}__middle`)
    await next(page)
    await expectStep(page, 'note')
    await next(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'prov-rate-send').click()

    await expectStep(page, 'rated')
    await shot(page, `providers.rate__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, USER, 'providers.rate')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see the providers tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row^="providers."]')).toHaveCount(0)
  await resetData(request)
})
