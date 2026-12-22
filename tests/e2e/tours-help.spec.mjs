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
