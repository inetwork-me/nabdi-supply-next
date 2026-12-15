// v1.2 tours: Invoices › record a payment (flow 18a), pay a purchase invoice (18b), send an invoice (19). As Accountant,
// AR + EN, 1440 + 768. Flow 20 (issue a credit) is dropped: there's no credit-note feature.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

const USER = ROLE_USER['role-accountant']
/** Next / Finish by text: while a Radix dialog is open the card sits under aria-hidden (hideOthers), so no role query. */
const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const progressDone = async (request, id) => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null

async function finish(page, request, locale, id) {
  await nextAny(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(() => progressDone(request, id)).not.toBeNull()
  await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
  await expect(card(page)).toHaveCount(0)
}

/** Open the first highlighted unpaid invoice (its row link). */
async function openRow(page) {
  await expectStep(page, 'open')
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
}

for (const locale of LOCALES) {
  test(`invoices.record runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'invoices.record')
    await openRow(page)
    await shot(page, `invoices.record__${locale}__first`)
    await visibleTarget(page, 'inv-row-open').locator('a').first().click()
    await expectStep(page, 'record')
    await visibleTarget(page, 'inv-record').click()
    await expectStep(page, 'amount')
    await expect(visibleTarget(page, 'inv-record-amount')).not.toHaveValue('')
    await nextAny(page)
    await expectStep(page, 'method')
    await shot(page, `invoices.record__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'date')
    await nextAny(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'inv-record-submit').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'inv-payment')).toBeVisible()
    await shot(page, `invoices.record__${locale}__last`)
    await finish(page, request, locale, 'invoices.record')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`invoices.pay runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'invoices.pay')
    await openRow(page)
    await shot(page, `invoices.pay__${locale}__first`)
    await visibleTarget(page, 'inv-row-open').locator('a').first().click()
    await expectStep(page, 'pay')
    await visibleTarget(page, 'inv-pay').click()
    await expectStep(page, 'method')
    await shot(page, `invoices.pay__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'amount')
    await nextAny(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'inv-pay-submit').click()
    await expectStep(page, 'result')
    await shot(page, `invoices.pay__${locale}__last`)
    await finish(page, request, locale, 'invoices.pay')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`invoices.send runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'invoices.send')
    await openRow(page)
    await shot(page, `invoices.send__${locale}__first`)
    await visibleTarget(page, 'inv-row-open').locator('a').first().click()
    await expectStep(page, 'send')
    await visibleTarget(page, 'inv-send').click()
    await expectStep(page, 'channels')
    await shot(page, `invoices.send__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'message')
    await nextAny(page)
    await expectStep(page, 'submit')
    await visibleTarget(page, 'inv-send-submit').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'inv-sent')).toBeVisible()
    await shot(page, `invoices.send__${locale}__last`)
    await finish(page, request, locale, 'invoices.send')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Purchasing does not see the invoice tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-purchasing'])
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour="help-tours-card"]')).toBeVisible()
  for (const id of ['invoices.record', 'invoices.pay', 'invoices.send']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})
