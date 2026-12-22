// v1.2 tours: Receiving › receive a delivery into batches (flow 11) and raise a return with a reason (flow 12), as
// Stock. AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

// Next by text, not role: while a modal overlay is open Radix marks the rest of the page (the tour card too) aria-hidden.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const progress = async (request, user, id) => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null
const close = async (page, locale) => {
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}
const USER = 'u-saad' // Stock

test.describe.configure({ mode: 'serial' })

for (const locale of LOCALES) {
  test(`receiving.receive runs every step as Stock (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'receiving.receive')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    const row = visibleTarget(page, 'rcv-row')
    const poId = (await row.textContent()).match(/PO-\d{4}-\d{3}/)[0]
    await shot(page, `receiving.receive__${locale}__first`)
    await row.click()

    await expectStep(page, 'how')
    await next(page)
    for (const key of ['received', 'batch', 'expiry', 'condition', 'receiver']) {
      await expectStep(page, key)
      if (key === 'condition') await shot(page, `receiving.receive__${locale}__middle`)
      await next(page)
    }
    await expectStep(page, 'summary')
    await next(page)

    await expectStep(page, 'confirm')
    await visibleTarget(page, 'rcv-confirm').click()
    await expectStep(page, 'confirmOk')
    await visibleTarget(page, 'rcv-confirm-ok').click()

    await expectStep(page, 'receipt')
    await expect(visibleTarget(page, 'rcv-receipt-row')).toContainText(poId)
    await shot(page, `receiving.receive__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, USER, 'receiving.receive')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`receiving.return runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'receiving.return')

    await expectStep(page, 'open')
    await shot(page, `receiving.return__${locale}__first`)
    // retried: a press right after the page loads can land before hydration
    await expect(async () => {
      await visibleTarget(page, 'rcv-new-return').click()
      await expect(card(page)).toHaveAttribute('data-tour-step', 'receipt', { timeout: 3000 })
    }).toPass({ timeout: 20000 })
    await visibleTarget(page, 'rcv-return-receipt').click()
    await pickFirstOption(page)
    await expectStep(page, 'line')
    await next(page)
    await expectStep(page, 'qty')
    await visibleTarget(page, 'rcv-return-qty').fill('1')
    await next(page)
    await expectStep(page, 'reason')
    await shot(page, `receiving.return__${locale}__middle`)
    await next(page)
    await expectStep(page, 'compensation')
    await next(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'rcv-return-send').click()

    await expectStep(page, 'sent')
    await expect(visibleTarget(page, 'rcv-return-row')).toContainText('RET-')
    await shot(page, `receiving.return__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, USER, 'receiving.return')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Sales does not see the receiving tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-majed')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row^="receiving."]')).toHaveCount(0)
  await resetData(request)
})

// v1.4 tours: save a receipt as a draft, read a receipt, cancel a return. As Stock.
const nextText = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
async function finishTour(page, request, locale, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get('/api/users/u-saad')).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`receiving.draft runs every step as Stock (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-saad')
    await startFromHelp(page, locale, 'receiving.draft')
    await expectStep(page, 'open')
    await visibleTarget(page, 'rcv-row').click()
    await expectStep(page, 'received')
    await visibleTarget(page, 'rcv-line-received').locator('input').first().fill('5')
    await nextText(page)
    await expectStep(page, 'save')
    await visibleTarget(page, 'rcv-save-draft').click()
    await expectStep(page, 'saved')
    await notExplained(page)
    await expect(visibleTarget(page, 'rcv-row')).toContainText(locale === 'ar' ? 'فيه مسودة استلام' : 'Draft receipt saved')
    await shot(page, `receiving.draft__${locale}__last`)
    await nextText(page)
    await finishTour(page, request, locale, 'receiving.draft')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`receiving.receipts runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-saad')
    await startFromHelp(page, locale, 'receiving.receipts')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-receipts').click()
    await expectStep(page, 'row')
    await visibleTarget(page, 'rcv-receipt-row').click()
    for (const key of ['sheet', 'line', 'return']) {
      await expectStep(page, key)
      await notExplained(page)
      if (key === 'line') await shot(page, `receiving.receipts__${locale}__middle`)
      await nextText(page)
    }
    await finishTour(page, request, locale, 'receiving.receipts')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`receiving.cancelReturn runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-saad')
    await startFromHelp(page, locale, 'receiving.cancelReturn')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rcv-tab-returns').click()
    await expectStep(page, 'menu')
    await visibleTarget(page, 'rcv-return-menu').click()
    await expectStep(page, 'pick')
    await visibleTarget(page, 'rcv-cancel-return').click()
    await expectStep(page, 'confirm')
    await shot(page, `receiving.cancelReturn__${locale}__middle`)
    // the Next dev badge (bottom-left) can cover a dialog footer in Arabic
    await visibleTarget(page, 'rcv-cancel-return-confirm').click({ force: true })
    await expectStep(page, 'result')
    await notExplained(page)
    await nextText(page)
    await finishTour(page, request, locale, 'receiving.cancelReturn')
    expect(errors).toEqual([])
    await resetData(request)
  })
}
