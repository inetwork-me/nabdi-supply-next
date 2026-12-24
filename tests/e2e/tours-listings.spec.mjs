// v1.2 tours: My listings › publish (flow 14), near-expiry deal (flow 3, list side), edit/pause/resume (flow 15),
// as Sales, AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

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

for (const locale of LOCALES) {
  test(`listings.publish runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.publish')

    await expectStep(page, 'open')
    await shot(page, `listings.publish__${locale}__first`)
    await visibleTarget(page, 'lst-new').click()
    await expectStep(page, 'product')
    await visibleTarget(page, 'lst-sheet-product').click()
    await pickFirstOption(page)
    await expectStep(page, 'batch')
    const product = (await visibleTarget(page, 'lst-sheet-product').innerText()).trim()
    await next(page)
    await expectStep(page, 'qty')
    await next(page)
    await expectStep(page, 'price')
    await shot(page, `listings.publish__${locale}__middle`)
    await next(page)
    await expectStep(page, 'terms')
    await next(page)
    await expectStep(page, 'publish')
    await visibleTarget(page, 'lst-sheet-submit').click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'lst-row-first')).toContainText(product)
    await shot(page, `listings.publish__${locale}__last`)
    await finish(page, request, locale, 'listings.publish')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`listings.nearExpiryDeal runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.nearExpiryDeal')

    await expectStep(page, 'pill')
    await shot(page, `listings.nearExpiryDeal__${locale}__first`)
    await visibleTarget(page, 'stock-expiry-pill-near').click()
    await expectStep(page, 'menu')
    await expect(page).toHaveURL(/pill=near/)
    await expect(visibleTarget(page, 'stock-expiry-row')).not.toContainText('B-2605-0117')
    const batch = (await visibleTarget(page, 'stock-expiry-row').innerText()).match(/B-\d{4}-\d{4}/)?.[0]
    expect(batch).toBeTruthy()
    // the card takes focus when a step starts; a menu opened in that same instant would close again (a person is slower)
    await page.waitForTimeout(600)
    await page.locator('[data-tour="stock-expiry-row"] [aria-haspopup]:visible').first().click()
    await expect(page.locator('[data-tour-card="pill"]')).toBeVisible()
    await page.locator('[role=menuitem]:visible').filter({ hasText: locale === 'ar' ? 'اعرضها بالسوق' : 'List on the market' }).first().click()

    await expectStep(page, 'batch')
    await expect(page).toHaveURL(new RegExp(`batch=${batch}`))
    await next(page)
    await expectStep(page, 'qty')
    await shot(page, `listings.nearExpiryDeal__${locale}__middle`)
    await next(page)
    await expectStep(page, 'price')
    await next(page)
    await expectStep(page, 'publish')
    await visibleTarget(page, 'lst-sheet-submit').click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'lst-row-first')).toBeVisible()
    await shot(page, `listings.nearExpiryDeal__${locale}__last`)
    await finish(page, request, locale, 'listings.nearExpiryDeal')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`listings.manage runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.manage')

    await expectStep(page, 'row')
    await shot(page, `listings.manage__${locale}__first`)
    await visibleTarget(page, 'lst-row-first').locator('a').first().click()
    await expectStep(page, 'edit')
    await visibleTarget(page, 'lst-edit').click()
    await expectStep(page, 'qty')
    const qty = visibleTarget(page, 'lst-sheet-qty')
    const n = Number(await qty.inputValue())
    await qty.fill(String(n > 1 ? n - 1 : n))
    await next(page)
    await expectStep(page, 'price')
    await next(page)
    await expectStep(page, 'save')
    await visibleTarget(page, 'lst-sheet-submit').click()

    await expectStep(page, 'pause')
    await shot(page, `listings.manage__${locale}__middle`)
    await visibleTarget(page, 'lst-pause').click()
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'lst-pause-confirm').click()
    await expectStep(page, 'paused')
    await expect(page).toHaveURL(/\/listings\/paused/)
    await visibleTarget(page, 'lst-row-paused').locator('a').first().click()
    await expectStep(page, 'resume')
    await visibleTarget(page, 'lst-resume').click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'lst-pause')).toBeVisible()
    await shot(page, `listings.manage__${locale}__last`)
    await finish(page, request, locale, 'listings.manage')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Stock does not see the listings tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-saad')
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  for (const id of ['listings.publish', 'listings.nearExpiryDeal', 'listings.manage', 'listings.draft', 'listings.end', 'listings.relist']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})

// v1.4: one tour per flow — list a draft, remove a listing, list an ended product again.
for (const locale of LOCALES) {
  test(`listings.draft runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.draft')

    await expectStep(page, 'open')
    await shot(page, `listings.draft__${locale}__first`)
    await visibleTarget(page, 'lst-row-draft').locator('a').first().click()
    await expectStep(page, 'check')
    await expect(page).toHaveURL(/\/listings\/lst-\d+/)
    await next(page)
    await expectStep(page, 'edit')
    await expect(visibleTarget(page, 'lst-edit-draft')).toBeVisible()
    await shot(page, `listings.draft__${locale}__middle`)
    await next(page)
    await expectStep(page, 'publish')
    await visibleTarget(page, 'lst-publish-draft').click()

    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'lst-pause')).toBeVisible()
    await shot(page, `listings.draft__${locale}__last`)
    await finish(page, request, locale, 'listings.draft')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`listings.end runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.end')

    await expectStep(page, 'open')
    await shot(page, `listings.end__${locale}__first`)
    await visibleTarget(page, 'lst-row-first').locator('a').first().click()
    await expectStep(page, 'end')
    // the card takes focus when a step starts; a menu opened in that same instant would close again (a person is slower)
    await page.waitForTimeout(600)
    const end = page.locator('[data-tour="lst-end"]:visible')
    if (await end.count()) {
      // 768: the action row at the end of the page. The Arabic Next dev badge (bottom-left) can sit over it, and a
      // forced click still lands on whatever is on top: send the click to the button itself.
      await end.first().scrollIntoViewIfNeeded()
      await end.first().dispatchEvent('click')
    } else {
      await visibleTarget(page, 'lst-more').click()
      await page.locator('[role=menuitem]:visible').filter({ hasText: locale === 'ar' ? 'شيل العرض' : 'Remove listing' }).first().click()
    }
    await expectStep(page, 'confirm')
    await shot(page, `listings.end__${locale}__middle`)
    await visibleTarget(page, 'lst-end-confirm').click()

    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/listings\/ended/)
    await shot(page, `listings.end__${locale}__last`)
    await finish(page, request, locale, 'listings.end')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`listings.relist runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'listings.relist')

    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `listings.relist__${locale}__first`)
    await visibleTarget(page, 'lst-row-relist').locator('a').first().click()
    await expectStep(page, 'relist')
    await visibleTarget(page, 'lst-relist').click()
    await expectStep(page, 'qty')
    const qty = visibleTarget(page, 'lst-sheet-qty')
    if (!(await qty.inputValue()).trim()) await qty.fill('1')
    await next(page)
    await expectStep(page, 'price')
    const price = visibleTarget(page, 'lst-sheet-price')
    if (!/[1-9]/.test(await price.inputValue())) await price.fill('25')
    await shot(page, `listings.relist__${locale}__middle`)
    await next(page)
    await expectStep(page, 'publish')
    await visibleTarget(page, 'lst-sheet-submit').click()

    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/listings(\?|$)/)
    await shot(page, `listings.relist__${locale}__last`)
    await finish(page, request, locale, 'listings.relist')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// v1.5 tours: every other listings flow (docs/tours-inventory/listings.md). As Sales.
const L15 = {
  ar: { filters: 'الفلاتر', show: 'اعرض النتائج', active: 'نشط', pause: 'أوقف العرض', resume: 'رجّع العرض', del: 'احذف المسودة', batch: 'شوف التشغيلة', paused: 'وقفتها أنت', pausedStatus: 'موقوف' },
  en: { filters: 'Filters', show: 'Show results', active: 'Active', pause: 'Pause listing', resume: 'Resume listing', del: 'Delete draft', batch: 'View batch', paused: 'Paused by you', pausedStatus: 'Paused' },
}
const wide = (page) => (page.viewportSize()?.width ?? 1440) >= 1024
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)

async function pickFilter(page, locale, id, option) {
  if (!wide(page)) await page.locator('[data-slot="filter-bar"]:visible button[aria-haspopup="dialog"]').click()
  await visibleTarget(page, id).click()
  await page.getByRole('option', { name: option, exact: true }).click()
  if (!wide(page)) {
    const sheet = page.getByRole('dialog', { name: L15[locale].filters })
    await sheet.getByRole('button', { name: L15[locale].show }).click()
    await expect(sheet).toHaveCount(0)
    await page.evaluate(() => document.activeElement?.blur())
  }
}

async function rowMenuPick(page, trigger, text) {
  await page.waitForTimeout(600)
  await page.locator(`${trigger}:visible`).first().click()
  await page.locator('[role=menuitem]:visible').filter({ hasText: text }).first().click()
}

async function begin(page, request, locale, id) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, USER)
  await startFromHelp(page, locale, id)
  return errors
}

async function end(page, request, locale, id, errors) {
  await finish(page, request, locale, id)
  expect(errors).toEqual([])
  await resetData(request)
}

async function reads(page, keys) {
  for (const key of keys) {
    await expectStep(page, key)
    await notExplained(page)
    await next(page)
  }
}

for (const locale of LOCALES) {
  test(`listings.active runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.active')
    await reads(page, ['stats', 'row'])
    await expectStep(page, 'tabs')
    await end(page, request, locale, 'listings.active', errors)
  })

  test(`listings.pausedDrafts runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.pausedDrafts')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'lst-tab-paused').click()
    await reads(page, ['draft'])
    await expectStep(page, 'paused')
    await notExplained(page)
    await end(page, request, locale, 'listings.pausedDrafts', errors)
  })

  test(`listings.ended runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.ended')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'lst-tab-ended').click()
    await reads(page, ['row'])
    await expectStep(page, 'relist')
    await notExplained(page)
    await end(page, request, locale, 'listings.ended', errors)
  })

  test(`listings.filter runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.filter')
    await expectStep(page, 'status')
    await pickFilter(page, locale, 'lst-filter-status', L15[locale].active)
    await expectStep(page, 'rows')
    await expect(page).toHaveURL(/status=active/)
    await notExplained(page)
    await next(page)
    await expectStep(page, 'search')
    const name = (await visibleTarget(page, 'lst-row-first').innerText()).split('\n')[0].trim().split(' ')[0]
    await page.locator('[data-slot="filter-bar"] input[type="search"]:visible').first().fill(name)
    await next(page)
    await expectStep(page, 'clear')
    await expect(page).toHaveURL(/q=/)
    await end(page, request, locale, 'listings.filter', errors)
  })

  test(`listings.detail runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.detail')
    await expectStep(page, 'row')
    await visibleTarget(page, 'lst-row-first').locator('a').first().click()
    await expectStep(page, 'kpis')
    await expect(page).toHaveURL(/\/listings\/lst-\d+/)
    await reads(page, ['kpis', 'batches', 'result'])
    await expectStep(page, 'market')
    await shot(page, `listings.detail__${locale}__middle`)
    await reads(page, ['market'])
    await expectStep(page, 'sales')
    await notExplained(page)
    await end(page, request, locale, 'listings.detail', errors)
  })

  test(`listings.saveDraft runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.saveDraft')
    await expectStep(page, 'open')
    await visibleTarget(page, 'lst-new').click()
    await expectStep(page, 'product')
    await visibleTarget(page, 'lst-sheet-product').click()
    await pickFirstOption(page)
    await expectStep(page, 'qty')
    const product = (await visibleTarget(page, 'lst-sheet-product').innerText()).trim()
    const qty = visibleTarget(page, 'lst-sheet-qty')
    if (!(await qty.inputValue()).trim()) await qty.fill('1')
    await next(page)
    await expectStep(page, 'price')
    const price = visibleTarget(page, 'lst-sheet-price')
    if (!/[1-9]/.test(await price.inputValue())) await price.fill('25')
    await next(page)
    await expectStep(page, 'draft')
    await visibleTarget(page, 'lst-sheet-draft').dispatchEvent('click')
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/listings\/paused/)
    // drafts sort by date, not on top: the new one is somewhere in the table
    await expect(page.locator('[data-slot="data-table"]:visible').first()).toContainText(product)
    await notExplained(page)
    await end(page, request, locale, 'listings.saveDraft', errors)
  })

  test(`listings.pauseFromList runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.pauseFromList')
    await expectStep(page, 'menu')
    await rowMenuPick(page, '[data-tour="lst-row-first"] [aria-haspopup]', L15[locale].pause)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'lst-pause-confirm').dispatchEvent('click')
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/listings\/paused/)
    await expect(page.locator('[data-slot="data-table"]:visible').first()).toContainText(L15[locale].paused)
    await notExplained(page)
    await end(page, request, locale, 'listings.pauseFromList', errors)
  })

  test(`listings.resume runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.resume')
    await expectStep(page, 'pause')
    await rowMenuPick(page, '[data-tour="lst-row-first"] [aria-haspopup]', L15[locale].pause)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'lst-pause-confirm').dispatchEvent('click')
    await expectStep(page, 'menu')
    await expect(page).toHaveURL(/\/listings\/paused/)
    await notExplained(page)
    await page.waitForTimeout(600)
    await visibleTarget(page, 'lst-resume-menu').click()
    await expectStep(page, 'pick')
    await visibleTarget(page, 'lst-resume-item').click()
    await expectStep(page, 'tab')
    await notExplained(page)
    await visibleTarget(page, 'lst-tab-active').click()
    await expectStep(page, 'result')
    await notExplained(page)
    await end(page, request, locale, 'listings.resume', errors)
  })

  test(`listings.deleteDraft runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.deleteDraft')
    await expectStep(page, 'menu')
    await expect(visibleTarget(page, 'lst-row-draft')).toBeVisible()
    const before = await page.locator('[data-tour="lst-row-draft"]:visible').count()
    await rowMenuPick(page, '[data-tour="lst-row-draft"] [aria-haspopup]', L15[locale].del)
    await expectStep(page, 'confirm')
    await visibleTarget(page, 'lst-del-confirm').dispatchEvent('click')
    await expectStep(page, 'result')
    await expect(page.locator('[data-tour="lst-row-draft"]:visible')).toHaveCount(before - 1)
    await notExplained(page)
    await end(page, request, locale, 'listings.deleteDraft', errors)
  })

  test(`listings.viewBatch runs every step as Sales (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'listings.viewBatch')
    await expectStep(page, 'menu')
    await rowMenuPick(page, '[data-tour="lst-row-first"] [aria-haspopup]', L15[locale].batch)
    await expectStep(page, 'batches')
    await expect(page).toHaveURL(/\/stock\/batches\?q=B-/)
    await notExplained(page)
    await end(page, request, locale, 'listings.viewBatch', errors)
  })
}
