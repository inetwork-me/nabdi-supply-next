// v1.2 tours: Smart assistant › list on market (flow 4), near-expiry math + edit (flows 3 + 5), dismiss (flow 5),
// as Stock, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial', timeout: 120000 })

// The card sits outside a modal sheet (aria-modal), so role queries cannot see it there: press Next by its text.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

const USER = 'u-saad'
const OUTCOME = {
  ar: { accepted: 'مقبولة', edited: 'معدّلة', dismissed: 'متجاهلة' },
  en: { accepted: 'Accepted', edited: 'Edited', dismissed: 'Dismissed' },
}

async function finish(page, request, locale, id) {
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

/** Change the first number in the Edit dialog to another valid one (discount/qty −1, price +0.50). */
async function changeEditValue(page) {
  const input = page.locator('[data-tour="assist-edit-fields"] input:visible').first()
  const v = (await input.inputValue()).trim()
  const n = Number(v)
  const value = v.includes('.') ? (n + 0.5).toFixed(2) : String(n > 1 ? n - 1 : n + 1)
  await input.fill(value)
}

for (const locale of LOCALES) {
  test(`assistant.listOnMarket runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.listOnMarket')

    await expectStep(page, 'type')
    await shot(page, `assistant.listOnMarket__${locale}__first`)
    await visibleTarget(page, 'assist-type-list').click()
    await expectStep(page, 'card')
    await expect(page).toHaveURL(/type=list/)
    await next(page)
    await expectStep(page, 'math')
    await visibleTarget(page, 'assist-see-math').click()
    await expectStep(page, 'read')
    await shot(page, `assistant.listOnMarket__${locale}__middle`)
    await next(page)
    await expectStep(page, 'accept')
    await visibleTarget(page, 'assist-math-accept').click()

    await expectStep(page, 'history')
    await visibleTarget(page, 'assist-tab-history').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'assist-history-newest')).toContainText(OUTCOME[locale].accepted)
    await shot(page, `assistant.listOnMarket__${locale}__last`)
    await finish(page, request, locale, 'assistant.listOnMarket')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`assistant.nearExpiry runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.nearExpiry')

    await expectStep(page, 'discounts')
    await shot(page, `assistant.nearExpiry__${locale}__first`)
    await visibleTarget(page, 'stock-apply-discounts').click()
    await expectStep(page, 'card')
    await next(page)
    await expectStep(page, 'math')
    // The tour points at the discount card (data-type=drop-price), not just the first card.
    await page.locator('[data-type="drop-price"] [data-tour="assist-see-math"]:visible').first().click()
    await expectStep(page, 'read')
    await next(page)
    await expectStep(page, 'edit')
    await visibleTarget(page, 'assist-math-edit').click()
    await expectStep(page, 'fields')
    await changeEditValue(page)
    await shot(page, `assistant.nearExpiry__${locale}__middle`)
    await next(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'assist-edit-submit').click()

    await expectStep(page, 'history')
    await visibleTarget(page, 'assist-tab-history').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'assist-history-newest')).toContainText(OUTCOME[locale].edited)
    await shot(page, `assistant.nearExpiry__${locale}__last`)
    await finish(page, request, locale, 'assistant.nearExpiry')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`assistant.dismiss runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'assistant.dismiss')

    await expectStep(page, 'card')
    await shot(page, `assistant.dismiss__${locale}__first`)
    await next(page)
    await expectStep(page, 'dismiss')
    await visibleTarget(page, 'assist-card-dismiss').click()
    await expectStep(page, 'reason')
    await shot(page, `assistant.dismiss__${locale}__middle`)
    await next(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'assist-dismiss-submit').click()

    await expectStep(page, 'history')
    await visibleTarget(page, 'assist-tab-history').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'assist-history-newest')).toContainText(OUTCOME[locale].dismissed)
    await shot(page, `assistant.dismiss__${locale}__last`)
    await finish(page, request, locale, 'assistant.dismiss')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Accountant does not see the assistant tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-nouf')
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  for (const id of ['assistant.listOnMarket', 'assistant.nearExpiry', 'assistant.dismiss']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})
