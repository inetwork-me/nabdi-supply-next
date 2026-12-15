// v1.2 tours: Notifications › read, mark read, filter (flow 25a, all roles) and preferences (25b, Admin: saving needs
// role.modules === '*'). AR + EN, 1440 + 768; notifications.read once per role at 1440 AR.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, next, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const TAB = { ar: 'المدفوعات', en: 'Payments' }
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
  await expect(page).toHaveURL(/\/notifications\/payments/)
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

test('role filtering: Stock does not see notifications.prefs', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-stock'])
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour-row="notifications.read"]')).toHaveCount(1)
  await expect(page.locator('[data-tour-row="notifications.prefs"]')).toHaveCount(0)
  await resetData(request)
})
