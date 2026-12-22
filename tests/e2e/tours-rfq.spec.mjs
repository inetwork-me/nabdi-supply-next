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

test('role filtering: Stock does not see rfq.send; a direct start says so', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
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
  // v1.4: the RFQ module has several tours, so «Quick tour» is a sub-menu: the page's own tour comes first.
  await menu.click()
  const items = page.getByRole('menu', { name: 'Quick tour' }).getByRole('menuitem')
  await expect(items.first()).toHaveText('Send a request for prices')
  await expect(page.getByRole('menuitem', { name: 'Follow an RFQ' })).toBeVisible()
  await items.first().click()
  await expectStep(page, 'open')
  await page.keyboard.press('Escape')
  await expect(card(page)).toHaveCount(0)
  await resetData(request)
})

// v1.4 tours: save a draft and finish later, follow an RFQ, close one, read incoming RFQs. As Purchasing.
const nextText = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
async function finish(page, request, locale, id, user = 'u-fahad-d') {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`rfq.draft runs every step (${locale})`, async ({ page, request }) => {
    test.setTimeout(90000)
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.draft')
    await expectStep(page, 'open')
    await visibleTarget(page, 'rfq-new-button').click()
    await expectStep(page, 'product')
    await visibleTarget(page, 'rfq-line-product').click()
    await pickFirstOption(page)
    await expectStep(page, 'qty')
    await visibleTarget(page, 'rfq-line-qty').fill('80')
    await next(page)
    await expectStep(page, 'save')
    await visibleTarget(page, 'rfq-save-draft').click()
    await expectStep(page, 'row')
    await expect(visibleTarget(page, 'rfq-row-draft')).toContainText('RFQ-1448-064')
    await shot(page, `rfq.draft__${locale}__middle`)
    await visibleTarget(page, 'rfq-row-draft').click()
    await expectStep(page, 'back')
    await expect(page).toHaveURL(/draft=RFQ-1448-064/)
    await expect(visibleTarget(page, 'rfq-line-qty').locator('xpath=self::input|.//input').first()).toHaveValue('80')
    await next(page)
    await expectStep(page, 'finish')
    await notExplained(page)
    await next(page)
    await finish(page, request, locale, 'rfq.draft')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`rfq.track runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.track')
    await expectStep(page, 'open')
    await visibleTarget(page, 'rfq-row-open').click()
    for (const key of ['status', 'items', 'offers', 'compare']) {
      await expectStep(page, key)
      await notExplained(page)
      if (key === 'offers') await shot(page, `rfq.track__${locale}__middle`)
      await next(page)
    }
    await finish(page, request, locale, 'rfq.track')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`rfq.close runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.close')
    await expectStep(page, 'open')
    const id = (await visibleTarget(page, 'rfq-row-open').textContent()).match(/RFQ-1448-\d+/)[0]
    await visibleTarget(page, 'rfq-row-open').click()
    await expectStep(page, 'close')
    await visibleTarget(page, 'rfq-close').click()
    await expectStep(page, 'confirm')
    await shot(page, `rfq.close__${locale}__middle`)
    // the Next dev badge (bottom-left) can cover a dialog footer in Arabic
    await visibleTarget(page, 'rfq-close-confirm').click({ force: true })
    await expectStep(page, 'closed')
    await notExplained(page)
    await nextText(page)
    await finish(page, request, locale, 'rfq.close')
    expect((await (await request.get(`/api/rfqs/${id}`)).json()).status).toBe('closed')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`rfq.incoming runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'rfq.incoming')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'rfq-tab-incoming').click()
    await expectStep(page, 'kpis')
    await next(page)
    await expectStep(page, 'row')
    await visibleTarget(page, 'rfq-incoming-sent').click()
    await expectStep(page, 'line')
    await notExplained(page)
    await shot(page, `rfq.incoming__${locale}__middle`)
    await nextText(page)
    await expectStep(page, 'terms')
    await nextText(page)
    await finish(page, request, locale, 'rfq.incoming')
    expect(errors).toEqual([])
    await resetData(request)
  })
}
