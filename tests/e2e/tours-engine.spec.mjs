// v1.2 tours: engine rules found in review. Cancel on a save step is not a save; a disabled optional step is skipped;
// a step with no data is explained and the tour still runs to the end; steps for a module the role lacks are left out.
import { test, expect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, next, resetData, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const progress = async (request, user, id) => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id] ?? null

test('closing the sheet without saving goes back to the step that opened it', async ({ page, request }) => {
  const errors = trackErrors(page)
  const user = ROLE_USER['role-admin']
  await resetData(request)
  await asUser(request, user)
  await startFromHelp(page, 'en', 'notifications.prefs')
  await expectStep(page, 'open')
  await visibleTarget(page, 'ntf-settings').click()
  await expectStep(page, 'channels')
  await nextAny(page)
  await expectStep(page, 'summary')
  await nextAny(page)
  await expectStep(page, 'save')
  await page.keyboard.press('Escape')
  await expect(visibleTarget(page, 'ntf-prefs-save')).toHaveCount(0)
  await expectStep(page, 'open')
  expect((await progress(request, user, 'notifications.prefs'))?.doneAt ?? null).toBeNull()
  expect(errors).toEqual([])
  await resetData(request)
})

test('Esc on an open ⋯ menu closes the menu and keeps the tour (v1.4)', async ({ page, request }) => {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, ROLE_USER['role-admin'])
  await startFromHelp(page, 'ar', 'settings.role')
  await expectStep(page, 'menu')
  await page.waitForTimeout(600)
  const trigger = page.locator('[data-tour="set-user-row"] [aria-haspopup]:visible, [data-tour="set-users-table"] [aria-haspopup]:visible').first()
  await expect(async () => {
    if (!(await page.locator('[role=menuitem]:visible').count())) await trigger.click()
    await expect(page.locator('[role=menuitem]:visible').first()).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20000 })
  await page.keyboard.press('Escape')
  await expect(page.locator('[role=menuitem]:visible')).toHaveCount(0)
  await expect(card(page)).toBeVisible()
  await expectStep(page, 'menu')
  expect(errors).toEqual([])
  await resetData(request)
})

test('a disabled optional step is skipped (nothing unread on a second run)', async ({ page, request }) => {
  const user = ROLE_USER['role-stock']
  await resetData(request)
  await asUser(request, user)
  await startFromHelp(page, 'en', 'notifications.read')
  await expectStep(page, 'list')
  await next(page)
  await expectStep(page, 'markAll')
  await visibleTarget(page, 'ntf-mark-all').click()
  await expectStep(page, 'tabs')
  await card(page).locator('button[aria-label="End tour"]').click()
  // Second run: «Mark all as read» is disabled now, so the tour goes from the list straight to the tabs.
  await startFromHelp(page, 'en', 'notifications.read')
  await expectStep(page, 'list')
  await next(page)
  await expectStep(page, 'tabs')
  await resetData(request)
})

test('a tour never stops: with nothing to approve, the steps are explained and it still reaches the end', async ({ page, request }) => {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, 'u-nouf')
  await startFromHelp(page, 'en', 'purchase-orders.approve')
  await expectStep(page, 'tab')
  await visibleTarget(page, 'po-tab-approval').click()
  await expectStep(page, 'row')
  const explain = card(page).locator('[data-tour-explain]')
  await expect(explain).toContainText('No orders are waiting for your approval right now', { timeout: 20000 })
  // Every following step: explained (or shown for real) and Next carries on, never a dead end.
  for (const key of ['check', 'approve', 'result']) {
    await next(page)
    await expectStep(page, key)
  }
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).toContainText('Some steps were only explained')
  await expect.poll(async () => (await progress(request, 'u-nouf', 'purchase-orders.approve'))?.doneAt ?? null).not.toBeNull()
  expect(errors).toEqual([])
  await resetData(request)
})

test('an Accountant’s dashboard tour leaves out the assistant steps', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-accountant'])
  await startFromHelp(page, 'ar', 'dashboard.read')
  await expectStep(page, 'kpis')
  await expect(card(page)).toContainText('1 من 6')
  await resetData(request)
})
