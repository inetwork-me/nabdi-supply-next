// v1.2 tours: Sales orders › accept (flow 16), prepare and ship (flow 16), decline (flow 17), as Sales, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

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

const rowLink = (page, id) => visibleTarget(page, id).locator('a').first()

for (const locale of LOCALES) {
  test(`sales-orders.accept runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.accept')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.accept__${locale}__first`)
    const id = (await visibleTarget(page, 'so-row-new').innerText()).match(/SO-\d{4}-\d{3}/)?.[0]
    expect(id).toBeTruthy()
    await rowLink(page, 'so-row-new').click()
    await expectStep(page, 'items')
    await expect(page).toHaveURL(new RegExp(`/sales-orders/${id}`))
    await shot(page, `sales-orders.accept__${locale}__middle`)
    await next(page)
    await expectStep(page, 'accept')
    await visibleTarget(page, 'so-accept').click()

    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/sales-orders\/in-progress/)
    await expect(page.getByText(id).filter({ visible: true }).first()).toBeVisible()
    await shot(page, `sales-orders.accept__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.accept')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`sales-orders.ship runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.ship')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.ship__${locale}__first`)
    await rowLink(page, 'so-row-prepare').click()
    await expectStep(page, 'ready')
    await visibleTarget(page, 'so-ready').click()
    await expectStep(page, 'ship')
    await visibleTarget(page, 'so-ship').click()
    await expectStep(page, 'number')
    const no = visibleTarget(page, 'so-ship-no')
    if (!(await no.inputValue()).trim()) await no.fill('SHP-7777')
    await next(page)
    await expectStep(page, 'method')
    await next(page)
    await expectStep(page, 'dates')
    await shot(page, `sales-orders.ship__${locale}__middle`)
    await next(page)
    await expectStep(page, 'channels')
    await next(page)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'so-ship-confirm').click()

    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/sales-orders\/in-progress/)
    await shot(page, `sales-orders.ship__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.ship')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`sales-orders.decline runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.decline')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.decline__${locale}__first`)
    await rowLink(page, 'so-row-new').click()
    // «راسل المشتري» is optional: skipped when the buyer has no WhatsApp number.
    await expect.poll(async () => card(page).getAttribute('data-tour-step'), { timeout: 15000 }).toMatch(/^(message|decline)$/)
    if ((await card(page).getAttribute('data-tour-step')) === 'message') {
      await shot(page, `sales-orders.decline__${locale}__middle`)
      await next(page)
    }
    await expectStep(page, 'decline')
    await visibleTarget(page, 'so-decline').click()
    await expectStep(page, 'reason')
    await next(page)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'so-decline-confirm').click()

    await expectStep(page, 'result')
    await shot(page, `sales-orders.decline__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.decline')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see the sales-orders tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  for (const id of ['sales-orders.accept', 'sales-orders.ship', 'sales-orders.decline', 'sales-orders.deliver', 'sales-orders.cancel']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})

// v1.4: one tour per flow — mark an order delivered, cancel an accepted order.
for (const locale of LOCALES) {
  test(`sales-orders.deliver runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.deliver')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.deliver__${locale}__first`)
    const id = (await visibleTarget(page, 'so-row-shipped').innerText()).match(/SO-\d{4}-\d{3}/)?.[0]
    expect(id).toBeTruthy()
    await rowLink(page, 'so-row-shipped').click()
    await expectStep(page, 'tracking')
    await expect(page).toHaveURL(new RegExp(`/sales-orders/${id}`))
    await next(page)
    await expectStep(page, 'print')
    await next(page)
    await expectStep(page, 'deliver')
    await shot(page, `sales-orders.deliver__${locale}__middle`)
    await visibleTarget(page, 'so-deliver').click()

    await expectStep(page, 'invoice')
    await expect(visibleTarget(page, 'so-delivery').locator('a[href*="/invoices/"]')).toBeVisible()
    await next(page)
    await expectStep(page, 'result')
    await shot(page, `sales-orders.deliver__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.deliver')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`sales-orders.cancel runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'sales-orders.cancel')

    await expectStep(page, 'open')
    await shot(page, `sales-orders.cancel__${locale}__first`)
    const id = (await visibleTarget(page, 'so-row-prepare').innerText()).match(/SO-\d{4}-\d{3}/)?.[0]
    expect(id).toBeTruthy()
    await rowLink(page, 'so-row-prepare').click()
    await expectStep(page, 'cancel')
    await visibleTarget(page, 'so-cancel').click()
    await expectStep(page, 'confirm')
    await shot(page, `sales-orders.cancel__${locale}__middle`)
    await visibleTarget(page, 'so-cancel-confirm').click()

    await expectStep(page, 'status')
    await expect(visibleTarget(page, 'so-status')).toContainText(locale === 'ar' ? 'ملغى' : 'Cancelled')
    await next(page)
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/sales-orders\/completed/)
    await shot(page, `sales-orders.cancel__${locale}__last`)
    await finish(page, request, locale, 'sales-orders.cancel')
    expect(errors).toEqual([])
    await resetData(request)
  })
}
