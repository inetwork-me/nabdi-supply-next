// v1.2 tours: Notifications › read, mark read, filter (flow 25a, all roles) and preferences (25b, Admin: saving needs
// role.modules === '*'). v1.4 adds open (a row → its page) and filter (type tabs). AR + EN, 1440 + 768;
// notifications.read and .open once per role at 1440 AR.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, next, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const TAB = { ar: 'الطلبات', en: 'Orders' }
const done = async (request, user, id) => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null

async function walkRead(page, locale, shots) {
  await expectStep(page, 'list')
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
  if (shots) await shot(page, `notifications.read__${locale}__first`)
  await next(page)
  await expectStep(page, 'markAll')
  await expect(visibleTarget(page, 'ntf-mark-all')).toBeEnabled()
  await visibleTarget(page, 'ntf-mark-all').click()
  await expectStep(page, 'tabs')
  if (shots) await shot(page, `notifications.read__${locale}__middle`)
  await visibleTarget(page, 'ntf-tabs').getByRole('tab', { name: TAB[locale] }).click()
  await expectStep(page, 'result')
  await expect(page).toHaveURL(/\/notifications\/orders/)
  if (shots) await shot(page, `notifications.read__${locale}__last`)
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
}

for (const locale of LOCALES) {
  test(`notifications.read runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    const user = ROLE_USER['role-stock']
    await resetData(request)
    await asUser(request, user)
    await startFromHelp(page, locale, 'notifications.read')
    await walkRead(page, locale, true)
    await expect.poll(() => done(request, user, 'notifications.read')).not.toBeNull()
    await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`notifications.prefs runs every step as Admin (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    const user = ROLE_USER['role-admin']
    await resetData(request)
    await asUser(request, user)
    await startFromHelp(page, locale, 'notifications.prefs')
    await expectStep(page, 'open')
    await shot(page, `notifications.prefs__${locale}__first`)
    await visibleTarget(page, 'ntf-settings').click()
    await expectStep(page, 'channels')
    await shot(page, `notifications.prefs__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'summary')
    await nextAny(page)
    await expectStep(page, 'save')
    await visibleTarget(page, 'ntf-prefs-save').click()
    await expectStep(page, 'result')
    await shot(page, `notifications.prefs__${locale}__last`)
    await nextAny(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => done(request, user, 'notifications.prefs')).not.toBeNull()
    await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
    expect(errors).toEqual([])
    await resetData(request)
  })
}

for (const [roleId, userId] of Object.entries(ROLE_USER)) {
  test(`notifications.read as ${roleId} (ar)`, async ({ page, request }, info) => {
    test.skip(info.project.name !== 'desktop', 'once per role at 1440')
    await resetData(request)
    await asUser(request, userId)
    await startFromHelp(page, 'ar', 'notifications.read')
    await walkRead(page, 'ar', false)
    await resetData(request)
  })
}

// v1.4: notifications.open (a row → its page, marked read) and notifications.filter (the type tabs), all roles.
const close = (page, locale) => card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()

async function walkOpen(page, locale, shots) {
  await expectStep(page, 'row')
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
  if (shots) await shot(page, `notifications.open__${locale}__first`)
  await visibleTarget(page, 'ntf-row').click()
  await expect(page).not.toHaveURL(/\/notifications(\/|\?|$)/)
  await expectStep(page, 'page')
  if (shots) await shot(page, `notifications.open__${locale}__middle`)
  await next(page)
  await expectStep(page, 'back')
  await expect(page).toHaveURL(/\/notifications$/)
  if (shots) await shot(page, `notifications.open__${locale}__last`)
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
}

for (const locale of LOCALES) {
  test(`notifications.open runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    const user = ROLE_USER['role-stock']
    await resetData(request)
    await asUser(request, user)
    await startFromHelp(page, locale, 'notifications.open')
    await walkOpen(page, locale, true)
    await expect.poll(() => done(request, user, 'notifications.open')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`notifications.filter runs every step as Accountant (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    const user = ROLE_USER['role-accountant']
    await resetData(request)
    await asUser(request, user)
    await startFromHelp(page, locale, 'notifications.filter')
    await expectStep(page, 'orders')
    await shot(page, `notifications.filter__${locale}__first`)
    await visibleTarget(page, 'ntf-tab-orders').click()
    await expectStep(page, 'list')
    await expect(page).toHaveURL(/\/notifications\/orders/)
    await next(page)
    await expectStep(page, 'payments')
    await visibleTarget(page, 'ntf-tab-payments').click()
    await expectStep(page, 'stock')
    await expect(page).toHaveURL(/\/notifications\/payments/)
    await shot(page, `notifications.filter__${locale}__middle`)
    await visibleTarget(page, 'ntf-tab-stock').click()
    await expectStep(page, 'all')
    await expect(page).toHaveURL(/\/notifications\/stock/)
    await visibleTarget(page, 'ntf-tab-all').click()
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/notifications$/)
    await shot(page, `notifications.filter__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => done(request, user, 'notifications.filter')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

for (const [roleId, userId] of Object.entries(ROLE_USER)) {
  test(`notifications.open as ${roleId} (ar)`, async ({ page, request }, info) => {
    test.skip(info.project.name !== 'desktop', 'once per role at 1440')
    await resetData(request)
    await asUser(request, userId)
    await startFromHelp(page, 'ar', 'notifications.open')
    await walkOpen(page, 'ar', false)
    await resetData(request)
  })
}

test('role filtering: Stock does not see notifications.prefs', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-stock'])
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour-row="notifications.read"]')).toHaveCount(1)
  await expect(page.locator('[data-tour-row="notifications.prefs"]')).toHaveCount(0)
  await resetData(request)
})

// v1.5: every other Notifications flow (docs/tours-inventory/notifications.md).
async function begin(page, request, locale, id, user) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, user)
  await startFromHelp(page, locale, id)
  return errors
}
async function finishAs(page, request, locale, user, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(() => done(request, user, id)).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}
const STOCK = ROLE_USER['role-stock']
const ADMIN = ROLE_USER['role-admin']

for (const locale of LOCALES) {
  test(`notifications.markAll runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'notifications.markAll', STOCK)
    await expectStep(page, 'tab')
    await visibleTarget(page, 'ntf-tab-orders').click()
    await expectStep(page, 'mark')
    await expect(page).toHaveURL(/\/notifications\/orders/)
    await expect(visibleTarget(page, 'ntf-mark-all')).toBeEnabled()
    await visibleTarget(page, 'ntf-mark-all').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'ntf-list').locator('[data-unread]')).toHaveCount(0)
    await nextAny(page)
    await finishAs(page, request, locale, STOCK, 'notifications.markAll')
    // the other tabs are still unread
    await page.goto(`/${locale}/notifications/stock`)
    await expect(visibleTarget(page, 'ntf-list').locator('[data-unread]').first()).toBeVisible()
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`notifications.channels runs every step as Stock (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'notifications.channels', STOCK)
    await expectStep(page, 'card')
    await nextAny(page)
    await expectStep(page, 'edit')
    await nextAny(page)
    await finishAs(page, request, locale, STOCK, 'notifications.channels')
    expect(errors).toEqual([])
  })

  for (const [who, user] of [['Stock', STOCK], ['Admin', ADMIN]]) {
    test(`notifications.viewSettings runs every step as ${who} (${locale})`, async ({ page, request }) => {
      const errors = await begin(page, request, locale, 'notifications.viewSettings', user)
      await expectStep(page, 'open')
      await visibleTarget(page, 'ntf-settings').click()
      await expectStep(page, 'types')
      await nextAny(page)
      await expectStep(page, 'channels')
      await nextAny(page)
      await expectStep(page, 'close')
      // the sheet footer can sit under the Next dev badge
      await visibleTarget(page, 'ntf-prefs-close').dispatchEvent('click')
      await finishAs(page, request, locale, user, 'notifications.viewSettings')
      await expect(page.locator('[data-tour="ntf-prefs-close"]')).toHaveCount(0)
      expect(errors).toEqual([])
    })
  }

  for (const [id, step, hook] of [['notifications.types', 'types', '[data-tour="ntf-prefs-types"] [role=switch]'], ['notifications.quiet', 'quiet', '[data-tour="ntf-prefs-quiet"]']]) {
    test(`${id} runs every step as Admin (${locale})`, async ({ page, request }) => {
      const errors = await begin(page, request, locale, id, ADMIN)
      await expectStep(page, 'open')
      await visibleTarget(page, 'ntf-settings').click()
      await expectStep(page, step)
      await page.locator(`${hook}:visible`).last().click()
      await expectStep(page, 'save')
      const saved = page.waitForResponse((r) => r.url().includes('/api/actions/notifications/settings') && r.ok())
      await visibleTarget(page, 'ntf-prefs-save').dispatchEvent('click')
      await saved
      await expectStep(page, 'result')
      await nextAny(page)
      await finishAs(page, request, locale, ADMIN, id)
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}
