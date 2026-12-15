// v1.2 tours: Settings › invite a user with a role (flow 23), approval + assistant thresholds (flow 24). Admin only.
// AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

const USER = ROLE_USER['role-admin']
const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const NAV = { ar: 'حدود المساعد الذكي', en: 'Assistant thresholds' }

async function finish(page, request, locale, id) {
  await nextAny(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`settings.invite runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'settings.invite')
    await expectStep(page, 'open')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `settings.invite__${locale}__first`)
    await visibleTarget(page, 'set-invite-user').click()
    await expectStep(page, 'name')
    await visibleTarget(page, 'set-invite-name').fill(locale === 'ar' ? 'سلمان الدوسري' : 'Salman Aldosari')
    await nextAny(page)
    await expectStep(page, 'mobile')
    await visibleTarget(page, 'set-invite-mobile').fill('598765432')
    await nextAny(page)
    await expectStep(page, 'email')
    await visibleTarget(page, 'set-invite-email').fill(`salman.${locale}@alrayhan-pharma.example`)
    await nextAny(page)
    await expectStep(page, 'branch')
    await visibleTarget(page, 'set-invite-branch').click()
    await pickFirstOption(page)
    await expectStep(page, 'role')
    await shot(page, `settings.invite__${locale}__middle`)
    await visibleTarget(page, 'set-invite-role').click()
    await pickFirstOption(page)
    await expectStep(page, 'channels')
    await nextAny(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'set-invite-send').click()
    await expectStep(page, 'result')
    await shot(page, `settings.invite__${locale}__last`)
    await finish(page, request, locale, 'settings.invite')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`settings.thresholds runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'settings.thresholds')
    await expectStep(page, 'nav')
    await expect(page).toHaveURL(/\/settings\/company/)
    await shot(page, `settings.thresholds__${locale}__first`)
    const link = page.locator('[data-slot="section-nav"]:visible').getByRole('link', { name: NAV[locale] })
    if (await link.isVisible()) await link.click()
    else {
      await page.locator('[data-slot="section-nav"]:visible').getByRole('combobox').click()
      await page.getByRole('option', { name: NAV[locale] }).click()
    }
    await expectStep(page, 'stock')
    await nextAny(page)
    await expectStep(page, 'expiry')
    await nextAny(page)
    await expectStep(page, 'auto')
    await visibleTarget(page, 'set-auto-approve').fill('15,000')
    await shot(page, `settings.thresholds__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'switches')
    await nextAny(page)
    await expectStep(page, 'save')
    const saved = page.waitForResponse((r) => r.url().includes('/api/actions/settings/thresholds') && r.ok())
    await visibleTarget(page, 'set-save').click()
    await saved
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/settings\/assistant/)
    await shot(page, `settings.thresholds__${locale}__last`)
    await finish(page, request, locale, 'settings.thresholds')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Accountant does not see the Settings tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-accountant'])
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour="help-tours-card"]')).toBeVisible()
  for (const id of ['settings.invite', 'settings.thresholds']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})
