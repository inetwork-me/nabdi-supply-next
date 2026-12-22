// v1.2 tours: Dashboard › read the dashboard (flow 1). All five roles; started from Help and from the first sign-in Alert.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, next, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

/** Next / Finish by text: while a Radix sheet is open the card sits under aria-hidden (hideOthers), so no role query. */
const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()

const progressDone = async (request, userId, id) =>
  (await (await request.get(`/api/users/${userId}`)).json()).tourProgress?.[id]?.doneAt ?? null

/** Every step of dashboard.read with the real controls, from the first step to the done card. */
async function walk(page, locale, shots = true, assistant = true) {
  await expectStep(page, 'kpis')
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
  if (shots) await shot(page, `dashboard.read__${locale}__first`)
  await next(page)
  await expectStep(page, 'purchasing')
  await visibleTarget(page, 'dash-tab-purchasing').click()
  await expectStep(page, 'decisions')
  await next(page)
  await expectStep(page, 'sales')
  await visibleTarget(page, 'dash-tab-sales').click()
  await expectStep(page, 'incoming')
  if (shots) await shot(page, `dashboard.read__${locale}__middle`)
  await next(page)
  await expectStep(page, 'overview')
  await visibleTarget(page, 'dash-tab-overview').click()
  // Roles without the assistant (Accountant): the tour ends at the overview.
  if (!assistant) {
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    return
  }
  await expectStep(page, 'rec')
  await visibleTarget(page, 'dash-rec-first').locator('a').first().click()
  await expectStep(page, 'math')
  await expect(page).toHaveURL(/\/assistant\?rec=.+&open=math/, { timeout: 15000 })
  await expect(page.locator('[data-slot="sheet-content"]:visible')).toBeVisible({ timeout: 15000 })
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
  if (shots) await shot(page, `dashboard.read__${locale}__last`)
  await nextAny(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
}

for (const locale of LOCALES) {
  test(`dashboard.read runs every step as Admin from Help (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-reem')
    await startFromHelp(page, locale, 'dashboard.read')
    await walk(page, locale)
    await shot(page, `dashboard.read__${locale}__done`)
    await expect.poll(() => progressDone(request, 'u-reem', 'dashboard.read')).not.toBeNull()
    await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('dashboard.read starts from the first sign-in Alert «ابدأ الجولة»', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-reem')
  await page.goto('/ar/dashboard')
  const intro = page.locator('[data-tour="dashboard-intro"]')
  await expect(intro).toBeVisible()
  await shot(page, 'intro__ar')
  await intro.getByRole('button', { name: 'ابدأ الجولة' }).click()
  await expectStep(page, 'kpis')
  await walk(page, 'ar', false)
  await resetData(request)
})

// Every role can run it (desktop AR once per role).
for (const [roleId, userId] of Object.entries(ROLE_USER)) {
  test(`dashboard.read as ${roleId} (ar)`, async ({ page, request }, info) => {
    test.skip(info.project.name !== 'desktop', 'once per role at 1440')
    await resetData(request)
    await asUser(request, userId)
    await startFromHelp(page, 'ar', 'dashboard.read')
    await walk(page, 'ar', false, roleId !== 'role-accountant')
    await expect.poll(() => progressDone(request, userId, 'dashboard.read')).not.toBeNull()
    await resetData(request)
  })
}

// ─── v1.4: the Purchasing and Sales tabs in depth ────────────────────────────────────────────────────────────────────
const EXPLAINED = /شرحناها لك بس|only explained/
const DEPTH = {
  'dashboard.purchasing': { user: ROLE_USER['role-purchasing'], tab: 'dash-tab-purchasing', steps: ['kpis', 'decisions', 'alerts', 'orders'] },
  'dashboard.sales': { user: ROLE_USER['role-sales'], tab: 'dash-tab-sales', steps: ['kpis', 'incoming', 'shipping', 'orders'] },
}

for (const locale of LOCALES) {
  for (const [id, d] of Object.entries(DEPTH)) {
    test(`${id} runs every step (${locale})`, async ({ page, request }) => {
      const errors = trackErrors(page)
      await resetData(request)
      await asUser(request, d.user)
      await startFromHelp(page, locale, id)
      await expectStep(page, 'tab')
      await shot(page, `${id}__${locale}__first`)
      await visibleTarget(page, d.tab).click()
      for (const [i, key] of d.steps.entries()) {
        await expectStep(page, key)
        await expect(page.locator('[data-tour-ring]')).toBeVisible()
        if (i === 1) await shot(page, `${id}__${locale}__middle`)
        if (i === d.steps.length - 1) await shot(page, `${id}__${locale}__last`)
        await nextAny(page)
      }
      await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
      await expect(card(page)).not.toContainText(EXPLAINED)
      await expect.poll(() => progressDone(request, d.user, id)).not.toBeNull()
      expect(errors).toEqual([])
      await resetData(request)
    })
  }
}

test('dashboard.purchasing and dashboard.sales are open to the Accountant too', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-accountant'])
  await page.goto('/en/help')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('[data-tour-row="dashboard.purchasing"]')).toHaveCount(1)
  await expect(page.locator('[data-tour-row="dashboard.sales"]')).toHaveCount(1)
  await resetData(request)
})
