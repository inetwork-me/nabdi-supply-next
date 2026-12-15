// v1.2 tour: RFQ › answer an incoming request with an offer (flow 7), as Sales, AR + EN, 1440 + 768.
// (tours-rfq.spec.mjs holds the pilot rfq.send.)
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

// Next by text, not role: while a modal sheet is open Radix marks the rest of the page (the tour card too) aria-hidden.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

test.describe.configure({ mode: 'serial' })
const USER = 'u-majed' // Sales (rfq module, user decision 2026-12-15)

for (const locale of LOCALES) {
  test(`rfq.offer runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'rfq.offer')

    await expectStep(page, 'tab')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `rfq.offer__${locale}__first`)
    await visibleTarget(page, 'rfq-tab-incoming').click()

    await expectStep(page, 'row')
    await expect(visibleTarget(page, 'rfq-incoming-row')).toContainText('RFQ-1448-059')
    await visibleTarget(page, 'rfq-incoming-row').click()

    await expectStep(page, 'line')
    await shot(page, `rfq.offer__${locale}__middle`)
    await next(page)
    await expectStep(page, 'terms')
    await next(page)

    await expectStep(page, 'send')
    await visibleTarget(page, 'rfq-offer-send').click()

    await expectStep(page, 'sent')
    await shot(page, `rfq.offer__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')

    await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.['rfq.offer']?.doneAt ?? null).not.toBeNull()
    await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see rfq.offer', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row="rfq.offer"]')).toHaveCount(0)
  await resetData(request)
})
