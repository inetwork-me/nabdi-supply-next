// v1.2 tours: Help › search and contact support (flow 26); v1.4 adds article + topics. All roles: run as Stock, AR + EN,
// 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { ROLE_USER, asUser, card, expectStep, next, pickFirstOption, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120000)

const USER = ROLE_USER['role-stock']
const nextAny = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const WORD = { ar: 'فاتورة', en: 'invoice' }
const PROBLEM = { ar: 'ما قدرت أستلم الشحنة على أمر الشراء', en: 'I can’t receive the shipment on the purchase order' }

for (const locale of LOCALES) {
  test(`help.support runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'help.support')
    await expectStep(page, 'search')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `help.support__${locale}__first`)
    await visibleTarget(page, 'help-search').fill(WORD[locale])
    await visibleTarget(page, 'help-search').press('Enter')
    await expectStep(page, 'results')
    await expect(page).toHaveURL(/\?q=/)
    await next(page)
    await expectStep(page, 'ticket')
    await visibleTarget(page, 'help-open-ticket').click()
    await expectStep(page, 'topic')
    await visibleTarget(page, 'help-ticket-topic').click()
    await pickFirstOption(page)
    await expectStep(page, 'problem')
    await shot(page, `help.support__${locale}__middle`)
    await visibleTarget(page, 'help-ticket-problem').fill(PROBLEM[locale])
    await nextAny(page)
    await expectStep(page, 'channels')
    await nextAny(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'help-ticket-send').click()
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'help-tickets').locator('[data-ticket="TCK-0143"]')).toBeVisible({ timeout: 15000 })
    await shot(page, `help.support__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.['help.support']?.doneAt ?? null).not.toBeNull()
    await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
    await expect(card(page)).toHaveCount(0)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// v1.4: help.article (search → open → read → feedback) and help.topics (topic → article → related). All roles: as Stock.
const YES = { ar: 'إيه، أفادتني', en: 'Yes, it helped' }
const THANKS = { ar: 'شكرًا، وصلنا رأيك', en: 'Thanks for your feedback' }

async function finishHelp(page, request, locale, id) {
  await next(page)
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).locator(`button[aria-label="${locale === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
  await expect(card(page)).toHaveCount(0)
}

for (const locale of LOCALES) {
  test(`help.article runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'help.article')
    await expectStep(page, 'search')
    await shot(page, `help.article__${locale}__first`)
    await visibleTarget(page, 'help-search').fill(WORD[locale])
    await visibleTarget(page, 'help-search').press('Enter')
    await expectStep(page, 'open')
    await visibleTarget(page, 'help-results').locator('a').first().click()
    await expectStep(page, 'read')
    await expect(page).toHaveURL(/\/help\/articles\//)
    await shot(page, `help.article__${locale}__middle`)
    await next(page)
    await expectStep(page, 'feedback')
    const voted = page.waitForResponse((r) => r.url().includes('/api/actions/help/feedback') && r.ok())
    await visibleTarget(page, 'help-feedback').getByRole('button', { name: YES[locale] }).click()
    await voted
    await expectStep(page, 'result')
    await expect(visibleTarget(page, 'help-feedback')).toContainText(THANKS[locale])
    await shot(page, `help.article__${locale}__last`)
    await finishHelp(page, request, locale, 'help.article')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`help.topics runs every step (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, USER)
    await startFromHelp(page, locale, 'help.topics')
    await expectStep(page, 'topics')
    await shot(page, `help.topics__${locale}__first`)
    await visibleTarget(page, 'help-topics').locator('a').first().click()
    await expectStep(page, 'articles')
    await expect(page).toHaveURL(/\/help\/topics\//)
    await shot(page, `help.topics__${locale}__middle`)
    await visibleTarget(page, 'help-topic-articles').locator('a').first().click()
    await expectStep(page, 'read')
    await expect(page).toHaveURL(/\/help\/articles\//)
    await next(page)
    await expectStep(page, 'related')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `help.topics__${locale}__last`)
    await finishHelp(page, request, locale, 'help.topics')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// v1.5: every other Help flow and the app-shell flows (docs/tours-inventory/help.md). As Stock (all roles), AR + EN.
async function begin(page, request, locale, id) {
  const errors = trackErrors(page)
  await resetData(request)
  await asUser(request, USER)
  await startFromHelp(page, locale, id)
  return errors
}
async function finishNow(page, request, locale, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.[id]?.doneAt ?? null).not.toBeNull()
  await card(page).locator(`button[aria-label="${locale === 'ar' || page.url().includes('/ar/') ? 'إغلاق' : 'Close'}"]`).click()
  await expect(card(page)).toHaveCount(0)
}
const NO = { ar: 'لا', en: 'No' }
const LANG = { ar: 'English', en: 'العربية' }

for (const locale of LOCALES) {
  test(`help.popular runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.popular')
    await expectStep(page, 'chips')
    await visibleTarget(page, 'help-popular').locator('button').first().click()
    await expectStep(page, 'read')
    await expect(page).toHaveURL(/\/help\/articles\//)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.popular')
    expect(errors).toEqual([])
  })

  test(`help.faq runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.faq')
    await expectStep(page, 'question')
    await visibleTarget(page, 'help-faq').locator('[data-slot="accordion-trigger"], button[aria-expanded]').nth(1).click()
    await expectStep(page, 'read')
    await visibleTarget(page, 'help-faq-read').click()
    await expectStep(page, 'article')
    await expect(page).toHaveURL(/\/help\/articles\//)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.faq')
    expect(errors).toEqual([])
  })

  test(`help.allQuestions runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.allQuestions')
    await expectStep(page, 'all')
    await visibleTarget(page, 'help-all-questions').click()
    await expectStep(page, 'list')
    await expect(page).toHaveURL(/\/help\/topics\/all/)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.allQuestions')
    expect(errors).toEqual([])
  })

  test(`help.clearSearch runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.clearSearch')
    await expectStep(page, 'search')
    await visibleTarget(page, 'help-search').fill(WORD[locale])
    await visibleTarget(page, 'help-search').press('Enter')
    await expectStep(page, 'clear')
    await visibleTarget(page, 'help-search-clear').click()
    await expectStep(page, 'result')
    await expect(page).not.toHaveURL(/\?q=/)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.clearSearch')
    expect(errors).toEqual([])
  })

  test(`help.noResults runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.noResults')
    await expectStep(page, 'search')
    await visibleTarget(page, 'help-search').fill('zzz')
    await visibleTarget(page, 'help-search').press('Enter')
    await expectStep(page, 'ticket')
    await visibleTarget(page, 'help-no-results-ticket').click()
    await expectStep(page, 'topic')
    await visibleTarget(page, 'help-ticket-topic').click()
    await pickFirstOption(page)
    await expectStep(page, 'problem')
    await visibleTarget(page, 'help-ticket-problem').fill(PROBLEM[locale])
    await nextAny(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'help-ticket-send').dispatchEvent('click')
    await finishNow(page, request, locale, 'help.noResults')
    await page.goto(`/${locale}/help`)
    await expect(visibleTarget(page, 'help-tickets').locator('[data-ticket="TCK-0143"]')).toBeVisible({ timeout: 15000 })
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`help.contact runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.contact')
    await expectStep(page, 'contact')
    await nextAny(page)
    await expectStep(page, 'ticket')
    await nextAny(page)
    await finishNow(page, request, locale, 'help.contact')
    expect(errors).toEqual([])
  })

  test(`help.tickets runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.tickets')
    await expectStep(page, 'tickets')
    await nextAny(page)
    await expectStep(page, 'new')
    await nextAny(page)
    await finishNow(page, request, locale, 'help.tickets')
    expect(errors).toEqual([])
  })

  test(`help.feedbackNo runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.feedbackNo')
    await expectStep(page, 'read')
    await expect(page).toHaveURL(/\/help\/articles\/art-002/)
    await nextAny(page)
    await expectStep(page, 'no')
    await visibleTarget(page, 'help-feedback-no').click()
    await expectStep(page, 'ticket')
    await visibleTarget(page, 'help-feedback-ticket').click()
    await expectStep(page, 'topic')
    await nextAny(page)
    await expectStep(page, 'problem')
    await visibleTarget(page, 'help-ticket-problem').fill(PROBLEM[locale])
    await nextAny(page)
    await expectStep(page, 'attach')
    await nextAny(page)
    await expectStep(page, 'send')
    await visibleTarget(page, 'help-ticket-send').dispatchEvent('click')
    await finishNow(page, request, locale, 'help.feedbackNo')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`help.articleTicket runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.articleTicket')
    await expectStep(page, 'bar')
    await visibleTarget(page, 'help-bar').click()
    await expectStep(page, 'topic')
    await nextAny(page)
    await finishNow(page, request, locale, 'help.articleTicket')
    expect(errors).toEqual([])
  })

  test(`help.shellNav runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.shellNav')
    await expectStep(page, 'nav')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 })
    await visibleTarget(page, 'shell-nav').locator('a[data-module="stock"]').click()
    await expectStep(page, 'page')
    await expect(page).toHaveURL(/\/stock/)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.shellNav')
    expect(errors).toEqual([])
  })

  test(`help.shellCollapse runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.shellCollapse')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 })
    const collapse = page.locator('[data-tour="shell-collapse"]:visible')
    await expect(collapse.or(page.locator('[data-tour="shell-expand"]:visible')).first()).toBeVisible()
    if (await collapse.count()) {
      await expectStep(page, 'collapse')
      await collapse.click()
    }
    await expectStep(page, 'expand')
    await visibleTarget(page, 'shell-expand').click()
    await expectStep(page, 'result')
    await expect(page.locator('[data-slot="supply-sidebar"]:visible')).toBeVisible()
    await nextAny(page)
    await finishNow(page, request, locale, 'help.shellCollapse')
    expect(errors).toEqual([])
  })

  test(`help.shellSearch runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.shellSearch')
    await expectStep(page, 'search')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 })
    const field = page.locator('[data-tour="shell-search"]:visible input')
    if (await field.count()) await field.fill(locale === 'ar' ? 'المخزون' : 'Stock')
    else await page.keyboard.press('Control+k')
    await expectStep(page, 'type')
    const input = page.locator('[data-slot="command-input"]:visible')
    if (!(await input.inputValue())) await input.fill(locale === 'ar' ? 'المخزون' : 'Stock')
    await nextAny(page)
    await expectStep(page, 'pick')
    await page.locator('[data-slot="command-item"]:visible').first().click()
    await expectStep(page, 'page')
    await expect(page).toHaveURL(/\/stock/)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.shellSearch')
    expect(errors).toEqual([])
  })

  test(`help.shellLanguage runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.shellLanguage')
    await expectStep(page, 'switch')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 })
    await page.locator('[data-slot="language-switch"]:visible').filter({ hasText: LANG[locale] }).click()
    await expectStep(page, 'result')
    const other = locale === 'ar' ? 'en' : 'ar'
    await expect(page).toHaveURL(new RegExp(`/${other}/dashboard`))
    // the left locale's tree may stay mounted, hidden (Next <Activity>): use the visible card
    const shown = page.locator('[data-tour-host] [data-tour-card]:visible')
    await expect(shown).toHaveCount(1)
    await page.screenshot({ path: `screenshots/tours/help.shellLanguage__${locale}__last.png` })
    await shown.locator('button').filter({ hasText: /^(خلّصت|Finish)$/ }).click()
    await expect(shown).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(async () => (await (await request.get(`/api/users/${USER}`)).json()).tourProgress?.['help.shellLanguage']?.doneAt ?? null).not.toBeNull()
    await shown.locator(`button[aria-label="${other === 'ar' ? 'إغلاق' : 'Close'}"]`).click()
    await expect(page.locator('[data-tour-host] [data-tour-card]:visible')).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test(`help.shellBell runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.shellBell')
    await expectStep(page, 'bell')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 })
    await visibleTarget(page, 'shell-bell').click()
    await expectStep(page, 'list')
    await expect(page).toHaveURL(/\/notifications/)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.shellBell')
    expect(errors).toEqual([])
  })

  test(`help.shellHelp runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.shellHelp')
    await expectStep(page, 'avatar')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 })
    await nextAny(page)
    await expectStep(page, 'menu')
    await page.waitForTimeout(600)
    await visibleTarget(page, 'shell-account').click()
    await page.locator('[role=menuitem]:visible').filter({ hasText: locale === 'ar' ? 'المساعدة' : 'Help' }).first().click()
    await expectStep(page, 'help')
    await expect(page).toHaveURL(/\/help$/)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.shellHelp')
    expect(errors).toEqual([])
  })

  test(`help.shellAccount runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.shellAccount')
    await expectStep(page, 'menu')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 })
    await nextAny(page)
    await expectStep(page, 'card')
    await expect(page.locator('[data-tour="shell-user"]:visible').first()).toBeVisible()
    await nextAny(page)
    await finishNow(page, request, locale, 'help.shellAccount')
    expect(errors).toEqual([])
  })

  test(`help.shellCrumbs runs every step (${locale})`, async ({ page, request }) => {
    const errors = await begin(page, request, locale, 'help.shellCrumbs')
    await expectStep(page, 'path')
    await expect(page).toHaveURL(/\/help\/articles\/art-002/)
    await nextAny(page)
    await expectStep(page, 'crumb')
    await visibleTarget(page, 'shell-crumbs').getByRole('link', { name: locale === 'ar' ? 'المساعدة' : 'Help', exact: true }).click()
    await expectStep(page, 'result')
    await expect(page).toHaveURL(/\/help$/)
    await nextAny(page)
    await finishNow(page, request, locale, 'help.shellCrumbs')
    expect(errors).toEqual([])
  })
}
