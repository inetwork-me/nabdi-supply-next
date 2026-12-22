// v1.2 tours: Purchase orders › approve (flow 10, as the Admin step-1 approver on an order she didn't create) and
// resubmit the sent-back draft (flow 9, as Purchasing). AR + EN, 1440 + 768.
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

test.describe.configure({ mode: 'serial' })

for (const locale of LOCALES) {
  test(`purchase-orders.approve runs every step as the approver (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-reem') // Admin, thresholds.approverUserId
    await startFromHelp(page, locale, 'purchase-orders.approve')

    await expectStep(page, 'tab')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `purchase-orders.approve__${locale}__first`)
    await visibleTarget(page, 'po-tab-approval').click()

    await expectStep(page, 'row')
    const row = visibleTarget(page, 'po-row-approve')
    // PO-1448-124 (by u-fahad-d, over the limit) or PO-1448-122 (by u-turki): never one the approver created
    const poId = (await row.textContent()).match(/PO-1448-12[24]/)[0]
    await row.click()

    await expectStep(page, 'check')
    await shot(page, `purchase-orders.approve__${locale}__middle`)
    await next(page)
    await expectStep(page, 'approve')
    await visibleTarget(page, 'po-approve-confirm').click()

    await expectStep(page, 'result')
    await expect(page.locator('[data-tour="po-row-approve"]:visible')).not.toContainText(poId)
    await shot(page, `purchase-orders.approve__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, 'u-reem', 'purchase-orders.approve')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`purchase-orders.resubmit runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'purchase-orders.resubmit')

    await expectStep(page, 'tab')
    await shot(page, `purchase-orders.resubmit__${locale}__first`)
    await visibleTarget(page, 'po-tab-approval').click()

    await expectStep(page, 'row')
    await expect(visibleTarget(page, 'po-row-draft')).toContainText('PO-1448-127')
    await visibleTarget(page, 'po-row-draft').click()

    await expectStep(page, 'history')
    await shot(page, `purchase-orders.resubmit__${locale}__middle`)
    await next(page)
    await expectStep(page, 'resubmit')
    await visibleTarget(page, 'po-resubmit').click()

    await expectStep(page, 'status')
    await expect(page.locator('[data-tour="po-resubmit"]:visible')).toHaveCount(0) // no longer a draft
    await shot(page, `purchase-orders.resubmit__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, 'u-fahad-d', 'purchase-orders.resubmit')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Purchasing does not see approve; Sales sees no purchase-order tour', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-fahad-d')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row="purchase-orders.resubmit"]')).toBeVisible()
  await expect(page.locator('[data-tour-row="purchase-orders.approve"]')).toHaveCount(0)
  await asUser(request, 'u-majed')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row^="purchase-orders."]')).toHaveCount(0)
  await resetData(request)
})

// v1.4 tours: follow an order, send one back for changes (the approver), cancel a draft.
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
async function finish(page, request, locale, user, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(() => progress(request, user, id)).not.toBeNull()
  await close(page, locale)
}

for (const locale of LOCALES) {
  test(`purchase-orders.track runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'purchase-orders.track')
    await expectStep(page, 'open')
    await visibleTarget(page, 'po-row-track').click()
    for (const key of ['status', 'items', 'history', 'delivery', 'receive']) {
      await expectStep(page, key)
      await notExplained(page)
      if (key === 'items') await shot(page, `purchase-orders.track__${locale}__middle`)
      await next(page)
    }
    await finish(page, request, locale, 'u-fahad-d', 'purchase-orders.track')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`purchase-orders.sendBack runs every step as the approver (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-reem')
    await startFromHelp(page, locale, 'purchase-orders.sendBack')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'po-tab-approval').click()
    await expectStep(page, 'menu')
    const poId = (await visibleTarget(page, 'po-row-approve').textContent()).match(/PO-1448-\d+/)[0]
    await page.locator('[data-tour="po-row-approve"]:visible button[aria-haspopup]').first().click()
    await expectStep(page, 'sendBack')
    await shot(page, `purchase-orders.sendBack__${locale}__middle`)
    await visibleTarget(page, 'po-send-back').click()
    await expectStep(page, 'result')
    await notExplained(page)
    await expect.poll(async () => (await (await request.get(`/api/purchaseOrders/${poId}`)).json()).status).toBe('draft')
    await next(page)
    await finish(page, request, locale, 'u-reem', 'purchase-orders.sendBack')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`purchase-orders.cancel runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'purchase-orders.cancel')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'po-tab-approval').click()
    await expectStep(page, 'menu')
    await expect(visibleTarget(page, 'po-row-draft')).toContainText('PO-1448-127')
    await page.locator('[data-tour="po-row-draft"]:visible button[aria-haspopup]').first().click()
    await expectStep(page, 'pick')
    await visibleTarget(page, 'po-cancel').click()
    await expectStep(page, 'confirm')
    await shot(page, `purchase-orders.cancel__${locale}__middle`)
    // the Next dev badge (bottom-left) can cover a dialog footer in Arabic
    await visibleTarget(page, 'po-cancel-confirm').click({ force: true })
    await expectStep(page, 'completed')
    await notExplained(page)
    await visibleTarget(page, 'po-tab-completed').click()
    await expect(page).toHaveURL(/\/purchase-orders\/completed/)
    await finish(page, request, locale, 'u-fahad-d', 'purchase-orders.cancel')
    expect(errors).toEqual([])
    await resetData(request)
  })
}
