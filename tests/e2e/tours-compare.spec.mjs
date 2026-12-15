// v1.2 tour: Compare › compare offers and award with a split award (flow 8), as Purchasing, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

// Next by text, not role: while a modal overlay is open Radix marks the rest of the page (the tour card too) aria-hidden.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

test.describe.configure({ mode: 'serial' })
const USER = 'u-fahad-d' // Purchasing

for (const locale of LOCALES) {
  test(`compare.award runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'compare.award')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await expect(visibleTarget(page, 'cmp-row')).toContainText('RFQ-1448-058')
    await shot(page, `compare.award__${locale}__first`)
    await visibleTarget(page, 'cmp-row').click()

    await expectStep(page, 'offers')
    await next(page)
    await expectStep(page, 'partial')
    await next(page)

    // split award: the first partial offer through its row menu
    await expectStep(page, 'partialMenu')
    await shot(page, `compare.award__${locale}__middle`)
    await page.locator('[data-tour="cmp-partial-row"] button[aria-haspopup]:visible').first().click()
    await expectStep(page, 'partialPick')
    await visibleTarget(page, 'cmp-award-partial').click()
    await expectStep(page, 'partialConfirm')
    await visibleTarget(page, 'cmp-award-confirm').click()

    await expectStep(page, 'ordered')
    await expect(visibleTarget(page, 'cmp-orders')).toContainText('PO-1448-')
    await next(page)

    await expectStep(page, 'rest')
    await visibleTarget(page, 'cmp-award-best').click()
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'cmp-award-confirm').click()

    await expectStep(page, 'awarded')
    await expect(visibleTarget(page, 'cmp-awarded')).toBeVisible()
    await shot(page, `compare.award__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')

    await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.['compare.award']?.doneAt ?? null).not.toBeNull()
    await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Sales does not see compare.award', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-majed')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row="compare.award"]')).toHaveCount(0)
  await resetData(request)
})
