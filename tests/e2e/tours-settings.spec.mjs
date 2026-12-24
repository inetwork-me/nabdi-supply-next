// v1.2 tours: Settings › invite a user with a role (flow 23), approval + assistant thresholds (flow 24). Admin only.
// v1.4 adds company, branch, modules, role, resend, payment. AR + EN, 1440 + 768.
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

// v1.4: one tour per Settings flow (company, add a branch, modules per branch, change a role, resend an invite, payment).
const BRANCH = { ar: { ar: 'فرع الملقا', en: 'Malqa' }, en: { ar: 'فرع الياسمين', en: 'Yasmin' } }
const ITEM = {
  role: { ar: 'غيّر الدور', en: 'Change role' },
  resend: { ar: 'أرسل الدعوة مرة ثانية', en: 'Send the invite again' },
}

async function start(page, request, locale, id) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, USER)
  await startFromHelp(page, locale, id)
  return errors
}

/** Open a row ⋯ menu and pick an item (one tour step, like stock.writeOff). */
async function rowMenu(page, rowTour, label) {
  // the card takes focus when a step starts; a menu opened in that same instant would close again (a person is slower)
  await page.waitForTimeout(600)
  await page.locator(`[data-tour="${rowTour}"] [aria-haspopup]:visible`).first().click()
  await page.locator('[role=menuitem]:visible').filter({ hasText: label }).first().click()
}

for (const locale of LOCALES) {
  test(`settings.company runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.company')
    await expectStep(page, 'logo')
    await expect(page).toHaveURL(/\/settings\/company/)
    await shot(page, `settings.company__${locale}__first`)
    await nextAny(page)
    await expectStep(page, 'name')
    await nextAny(page) // prefilled
    await expectStep(page, 'ids')
    await nextAny(page)
    await expectStep(page, 'contact')
    await shot(page, `settings.company__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'docs')
    await nextAny(page)
    await expectStep(page, 'save')
    const saved = page.waitForResponse((r) => r.url().includes('/api/actions/settings/company') && r.ok())
    await visibleTarget(page, 'set-save').click()
    await saved
    await expectStep(page, 'result')
    await shot(page, `settings.company__${locale}__last`)
    await finish(page, request, locale, 'settings.company')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`settings.branch runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.branch')
    await expectStep(page, 'open')
    await expect(page).toHaveURL(/\/settings\/branches/)
    await shot(page, `settings.branch__${locale}__first`)
    await visibleTarget(page, 'set-add-branch').click()
    await expectStep(page, 'nameAr')
    await visibleTarget(page, 'set-branch-name-ar').fill(BRANCH[locale].ar)
    await nextAny(page)
    await expectStep(page, 'nameEn')
    await visibleTarget(page, 'set-branch-name-en').fill(BRANCH[locale].en)
    await nextAny(page)
    await expectStep(page, 'city')
    await nextAny(page)
    await expectStep(page, 'manager')
    await shot(page, `settings.branch__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'modules')
    await nextAny(page)
    await expectStep(page, 'save')
    const added = page.waitForResponse((r) => r.url().includes('/api/actions/settings/add-branch') && r.ok())
    // the sheet footer sits bottom-left in Arabic, where the Next dev badge can cover it
    await visibleTarget(page, 'set-branch-save').click({ force: true })
    await added
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'set-branch-modules')).toContainText(locale === 'ar' ? BRANCH[locale].ar : BRANCH[locale].en)
    await shot(page, `settings.branch__${locale}__last`)
    await finish(page, request, locale, 'settings.branch')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`settings.modules runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.modules')
    await expectStep(page, 'pick')
    await shot(page, `settings.modules__${locale}__first`)
    await page.locator('[data-slot="settings-panel"] [data-slot="data-table"] :is(tbody tr, li):visible').nth(1).click()
    await expectStep(page, 'card')
    await nextAny(page)
    await expectStep(page, 'toggle')
    await shot(page, `settings.modules__${locale}__middle`)
    const saved = page.waitForResponse((r) => r.url().includes('/api/actions/settings/branch-modules') && r.ok())
    await page.locator('[data-tour="set-branch-switches"] [role=switch]:visible').last().click()
    await saved
    await expectStep(page, 'result')
    await shot(page, `settings.modules__${locale}__last`)
    await finish(page, request, locale, 'settings.modules')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`settings.role runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.role')
    await expectStep(page, 'menu')
    await expect(page).toHaveURL(/\/settings\/users/)
    await shot(page, `settings.role__${locale}__first`)
    await rowMenu(page, 'set-user-row', ITEM.role[locale])
    await expectStep(page, 'role')
    await visibleTarget(page, 'set-role-select').click()
    await pickFirstOption(page) // Admin: every seeded user here has another role
    await expectStep(page, 'save')
    await shot(page, `settings.role__${locale}__middle`)
    // the dialog footer can sit under the Next dev badge
    await visibleTarget(page, 'set-role-save').click({ force: true })
    await expectStep(page, 'result')
    await expect.poll(async () => (await (await request.get('/api/users/u-saad')).json()).roleId).toBe('role-admin')
    await shot(page, `settings.role__${locale}__last`)
    await finish(page, request, locale, 'settings.role')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`settings.resend runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.resend')
    await expectStep(page, 'row')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `settings.resend__${locale}__first`)
    await nextAny(page)
    await expectStep(page, 'menu')
    await shot(page, `settings.resend__${locale}__middle`)
    const sent = page.waitForResponse((r) => r.url().includes('/api/actions/settings/resend-invite') && r.ok())
    await rowMenu(page, 'set-invited-row', ITEM.resend[locale])
    await sent
    await expectStep(page, 'result')
    await shot(page, `settings.resend__${locale}__last`)
    await finish(page, request, locale, 'settings.resend')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`settings.payment runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.payment')
    await expectStep(page, 'vat')
    await expect(page).toHaveURL(/\/settings\/payment/)
    await shot(page, `settings.payment__${locale}__first`)
    await nextAny(page)
    await expectStep(page, 'methods')
    await shot(page, `settings.payment__${locale}__middle`)
    await nextAny(page)
    await expectStep(page, 'iban')
    await nextAny(page)
    await expectStep(page, 'save')
    const saved = page.waitForResponse((r) => r.url().includes('/api/actions/settings/payment') && r.ok())
    await visibleTarget(page, 'set-save').click()
    await saved
    await expectStep(page, 'result')
    await shot(page, `settings.payment__${locale}__last`)
    await finish(page, request, locale, 'settings.payment')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Accountant does not see the Settings tours', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, ROLE_USER['role-accountant'])
  await page.goto('/ar/help')
  await expect(page.locator('[data-tour="help-tours-card"]')).toBeVisible()
  for (const id of ['settings.invite', 'settings.thresholds', 'settings.company', 'settings.branch', 'settings.modules', 'settings.role', 'settings.resend', 'settings.payment', 'settings.sections', 'settings.logo', 'settings.documents', 'settings.cancel', 'settings.branchList', 'settings.users', 'settings.vatPrices', 'settings.invoiceNumbers']) await expect(page.locator(`[data-tour-row="${id}"]`)).toHaveCount(0)
  await resetData(request)
})

// v1.5: every other Settings flow (docs/tours-inventory/settings.md). Admin, AR + EN.
const USERS_NAV = { ar: 'المستخدمون والصلاحيات', en: 'Users & roles' }

/** Press a Settings section: a link in the nav card from lg up, an option of the Section Select below. */
async function pickSection(page, name) {
  const link = page.locator('[data-slot="section-nav"]:visible').getByRole('link', { name })
  if (await link.isVisible()) await link.click()
  else {
    await page.locator('[data-slot="section-nav"]:visible').getByRole('combobox').click()
    await page.getByRole('option', { name }).click()
  }
}

for (const locale of LOCALES) {
  test(`settings.sections runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.sections')
    await expectStep(page, 'nav')
    await expect(page).toHaveURL(/\/settings\/company/)
    await nextAny(page)
    await expectStep(page, 'users')
    await pickSection(page, USERS_NAV[locale])
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/settings\/users/)
    await finish(page, request, locale, 'settings.sections')
    expect(errors).toEqual([])
  })

  test(`settings.logo runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.logo')
    await expectStep(page, 'button')
    await expect(page).toHaveURL(/\/settings\/company/)
    await nextAny(page)
    await expectStep(page, 'print')
    await finish(page, request, locale, 'settings.logo')
    expect(errors).toEqual([])
  })

  test(`settings.documents runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.documents')
    await expectStep(page, 'docs')
    await page.locator('[data-tour="set-co-docs"] [role=switch]:visible').last().click()
    await expectStep(page, 'save')
    const saved = page.waitForResponse((r) => r.url().includes('/api/actions/settings/company') && r.ok())
    await visibleTarget(page, 'set-save').click()
    await saved
    await expectStep(page, 'result')
    await finish(page, request, locale, 'settings.documents')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`settings.cancel runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.cancel')
    await expectStep(page, 'edit')
    const name = visibleTarget(page, 'set-co-name')
    const before = await name.inputValue()
    await name.fill(`${before} X`)
    await nextAny(page)
    await expectStep(page, 'cancel')
    await visibleTarget(page, 'set-cancel').click()
    await expectStep(page, 'result')
    await expect(name).toHaveValue(before)
    await finish(page, request, locale, 'settings.cancel')
    expect(errors).toEqual([])
  })

  test(`settings.branchList runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.branchList')
    await expectStep(page, 'table')
    await expect(page).toHaveURL(/\/settings\/branches/)
    await nextAny(page)
    await expectStep(page, 'card')
    await finish(page, request, locale, 'settings.branchList')
    expect(errors).toEqual([])
  })

  test(`settings.users runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.users')
    await expectStep(page, 'table')
    await expect(page).toHaveURL(/\/settings\/users/)
    await nextAny(page)
    await expectStep(page, 'pager')
    await page.locator('[data-tour="set-users-pager"]:visible a').filter({ hasText: /^(2|٢)$/ }).first().click()
    await expectStep(page, 'roles')
    await expect(page).toHaveURL(/page=2/)
    await finish(page, request, locale, 'settings.users')
    expect(errors).toEqual([])
  })

  test(`settings.vatPrices runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.vatPrices')
    await expectStep(page, 'switches')
    await page.locator('[data-tour="set-pay-vat-switches"] [role=switch]:visible').first().click()
    await expectStep(page, 'save')
    const saved = page.waitForResponse((r) => r.url().includes('/api/actions/settings/payment') && r.ok())
    await visibleTarget(page, 'set-save').click()
    await saved
    await expectStep(page, 'result')
    await finish(page, request, locale, 'settings.vatPrices')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`settings.invoiceNumbers runs every step (${locale})`, async ({ page, request }) => {
    const errors = await start(page, request, locale, 'settings.invoiceNumbers')
    await expectStep(page, 'prefix')
    await expect(page).toHaveURL(/\/settings\/payment/)
    await nextAny(page)
    await expectStep(page, 'next')
    await finish(page, request, locale, 'settings.invoiceNumbers')
    expect(errors).toEqual([])
  })
}
