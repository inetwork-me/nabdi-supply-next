// v1.2 tours: Purchase orders › approve (flow 10, as the Admin step-1 approver on an order she didn't create) and
// resubmit the sent-back draft (flow 9, as Purchasing). AR + EN, 1440 + 768.
import { test, expect } from '@playwright/test'
import { LOCALES, trackErrors } from './helpers.mjs'
import { asUser, card, expectStep, resetData, shot, startFromHelp, visibleTarget } from './tour-helpers.mjs'

// Next by text, not role: while a modal overlay is open Radix marks the rest of the page (the tour card too) aria-hidden.
const next = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
const progress = async (request, user, id) => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null
const close = async (page, locale) => {
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
}

test.describe.configure({ mode: 'serial' })

for (const locale of LOCALES) {
  test(`purchase-orders.approve runs every step as the approver (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-reem') // Admin, thresholds.approverUserId
    await startFromHelp(page, locale, 'purchase-orders.approve')

    await expectStep(page, 'tab')
    await expect(page.locator('[data-tour-ring]')).toBeVisible()
    await shot(page, `purchase-orders.approve__${locale}__first`)
    await visibleTarget(page, 'po-tab-approval').click()

    await expectStep(page, 'row')
    const row = visibleTarget(page, 'po-row-approve')
    // PO-1448-124 (by u-fahad-d, over the limit) or PO-1448-122 (by u-turki): never one the approver created
    const poId = (await row.textContent()).match(/PO-1448-12[24]/)[0]
    await row.click()

    await expectStep(page, 'check')
    await shot(page, `purchase-orders.approve__${locale}__middle`)
    await next(page)
    await expectStep(page, 'approve')
    await visibleTarget(page, 'po-approve-confirm').click()

    await expectStep(page, 'result')
    await expect(page.locator('[data-tour="po-row-approve"]:visible')).not.toContainText(poId)
    await shot(page, `purchase-orders.approve__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, 'u-reem', 'purchase-orders.approve')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`purchase-orders.resubmit runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'purchase-orders.resubmit')

    await expectStep(page, 'tab')
    await shot(page, `purchase-orders.resubmit__${locale}__first`)
    await visibleTarget(page, 'po-tab-approval').click()

    await expectStep(page, 'row')
    await expect(visibleTarget(page, 'po-row-draft')).toContainText('PO-1448-127')
    await visibleTarget(page, 'po-row-draft').click()

    await expectStep(page, 'history')
    await shot(page, `purchase-orders.resubmit__${locale}__middle`)
    await next(page)
    await expectStep(page, 'resubmit')
    await visibleTarget(page, 'po-resubmit').click()

    await expectStep(page, 'status')
    await expect(page.locator('[data-tour="po-resubmit"]:visible')).toHaveCount(0) // no longer a draft
    await shot(page, `purchase-orders.resubmit__${locale}__last`)
    await next(page)
    await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
    await expect.poll(() => progress(request, 'u-fahad-d', 'purchase-orders.resubmit')).not.toBeNull()
    await close(page, locale)
    expect(errors).toEqual([])
    await resetData(request)
  })
}

test('role filtering: Purchasing does not see approve; Sales sees no purchase-order tour', async ({ page, request }) => {
  await resetData(request)
  await asUser(request, 'u-fahad-d')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row="purchase-orders.resubmit"]')).toBeVisible()
  await expect(page.locator('[data-tour-row="purchase-orders.approve"]')).toHaveCount(0)
  await asUser(request, 'u-majed')
  await page.goto('/en/help')
  await expect(page.locator('[data-tour-row]').first()).toBeVisible()
  await expect(page.locator('[data-tour-row^="purchase-orders."]')).toHaveCount(0)
  await resetData(request)
})

// v1.4 tours: follow an order, send one back for changes (the approver), cancel a draft.
const notExplained = (page) => expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
async function finish(page, request, locale, user, id) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(() => progress(request, user, id)).not.toBeNull()
  await close(page, locale)
}

for (const locale of LOCALES) {
  test(`purchase-orders.track runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'purchase-orders.track')
    await expectStep(page, 'open')
    await visibleTarget(page, 'po-row-track').click()
    for (const key of ['status', 'items', 'history', 'delivery', 'receive']) {
      await expectStep(page, key)
      await notExplained(page)
      if (key === 'items') await shot(page, `purchase-orders.track__${locale}__middle`)
      await next(page)
    }
    await finish(page, request, locale, 'u-fahad-d', 'purchase-orders.track')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`purchase-orders.sendBack runs every step as the approver (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-reem')
    await startFromHelp(page, locale, 'purchase-orders.sendBack')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'po-tab-approval').click()
    await expectStep(page, 'menu')
    const poId = (await visibleTarget(page, 'po-row-approve').textContent()).match(/PO-1448-\d+/)[0]
    await page.locator('[data-tour="po-row-approve"]:visible button[aria-haspopup]').first().click()
    await expectStep(page, 'sendBack')
    await shot(page, `purchase-orders.sendBack__${locale}__middle`)
    await visibleTarget(page, 'po-send-back').click()
    await expectStep(page, 'result')
    await notExplained(page)
    await expect.poll(async () => (await (await request.get(`/api/purchaseOrders/${poId}`)).json()).status).toBe('draft')
    await next(page)
    await finish(page, request, locale, 'u-reem', 'purchase-orders.sendBack')
    expect(errors).toEqual([])
    await resetData(request)
  })

  test(`purchase-orders.cancel runs every step as Purchasing (${locale})`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await asUser(request, 'u-fahad-d')
    await startFromHelp(page, locale, 'purchase-orders.cancel')
    await expectStep(page, 'tab')
    await visibleTarget(page, 'po-tab-approval').click()
    await expectStep(page, 'menu')
    await expect(visibleTarget(page, 'po-row-draft')).toContainText('PO-1448-127')
    await page.locator('[data-tour="po-row-draft"]:visible button[aria-haspopup]').first().click()
    await expectStep(page, 'pick')
    await visibleTarget(page, 'po-cancel').click()
    await expectStep(page, 'confirm')
    await shot(page, `purchase-orders.cancel__${locale}__middle`)
    // the Next dev badge (bottom-left) can cover a dialog footer in Arabic
    await visibleTarget(page, 'po-cancel-confirm').click({ force: true })
    await expectStep(page, 'completed')
    await notExplained(page)
    await visibleTarget(page, 'po-tab-completed').click()
    await expect(page).toHaveURL(/\/purchase-orders\/completed/)
    await finish(page, request, locale, 'u-fahad-d', 'purchase-orders.cancel')
    expect(errors).toEqual([])
    await resetData(request)
  })
}

// v1.5 tours: every other flow of the module (docs/tours-inventory/). One table-driven runner: each step is a key and
// what a user does on it ('next', a data-tour id to click, or a function); { optional: true } = the tour may skip it.
const FILTERS = { ar: /^الفلاتر/, en: /^Filters/ }
const small = (page) => (page.viewportSize()?.width ?? 0) < 1024
const nextBtn = (page) => card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
/** Open the Filters sheet below 1024 (the selects live there); no-op when it is open or on desktop. */
async function openFilters(page, locale) {
  if (!small(page) || (await page.locator('[role=dialog] [data-tour="filter-reset"]:visible').count())) return
  await page.locator('[data-slot=filter-bar]:visible').getByRole('button', { name: FILTERS[locale] }).click()
}
/** Pick a filter option the way a user does: the select by its accessible name, then the option. */
async function chooseFilter(page, locale, label, option) {
  await openFilters(page, locale)
  await page.locator(`[aria-label="${label}"]:visible`).first().click()
  await page.getByRole('option', { name: option, exact: true }).click()
}
async function clearFilters(page, locale) {
  await openFilters(page, locale)
  await page.locator('[data-tour="filter-reset"]:visible').first().dispatchEvent('click')
}
async function runTour(page, request, locale, { id, user, steps, explained = [], setup }) {
  const errors = trackErrors(page)
  await resetData(request)
  if (setup) await setup(request)
  await asUser(request, user)
  await page.addInitScript(() => { window.print = () => { window.__printed = true } })
  await startFromHelp(page, locale, id)
  let prev = null
  for (const [key, act, opts] of steps) {
    if (opts?.optional) {
      // Wait for the card to leave the previous step, then run this one only if the tour landed on it.
      await expect.poll(() => card(page).getAttribute('data-tour-step'), { timeout: 15000 }).not.toBe(prev)
      if ((await card(page).getAttribute('data-tour-step')) !== key) continue
    }
    prev = key
    await expectStep(page, key)
    if (!explained.includes(key)) await expect(page.locator('[data-tour-host] [data-tour-explain]')).toHaveCount(0)
    if (act === 'next') await nextBtn(page)
    else if (typeof act === 'string') await visibleTarget(page, act).click()
    else await act(page)
  }
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done')
  if (!explained.length) await expect(card(page)).not.toContainText(locale === 'ar' ? 'بعض الخطوات شرحناها' : 'explained')
  await expect.poll(async () => (await (await request.get(`/api/users/${user}`)).json()).tourProgress?.[id]?.doneAt ?? null, { timeout: 15000 }).not.toBeNull()
  await card(page).getByRole('button', { name: locale === 'ar' ? 'إغلاق' : 'Close' }).click()
  await expect(card(page)).toHaveCount(0)
  expect(errors).toEqual([])
  await resetData(request)
}
const rowMenu = (hook) => (page) => page.locator(`[data-tour="${hook}"]:visible button[aria-haspopup]`).first().click()
const search = (text) => async (page) => {
  await page.locator('[data-slot=filter-bar] input[type=search]:visible').first().fill(text)
  await nextBtn(page)
}
const download = (hook) => async (page) => {
  const dl = page.waitForEvent('download')
  await visibleTarget(page, hook).click()
  expect((await dl).suggestedFilename()).toMatch(/\.csv$/)
}
const urlThenNext = (re) => async (page) => {
  await expect(page).toHaveURL(re, { timeout: 30000 })
  await nextBtn(page)
}
const press = (hook) => (page) => visibleTarget(page, hook).dispatchEvent('click') // the Next dev badge can cover dialog footers
const L = {
  status: { ar: 'كل الحالات', en: 'All statuses' },
  period: { ar: 'آخر 90 يوم', en: 'Last 90 days' },
  branch: { ar: 'كل الفروع', en: 'All branches' },
  shipped: { ar: 'في الطريق', en: 'On the way' },
  pendingApproval: { ar: 'بانتظار الاعتماد', en: 'Awaiting approval' },
  closed: { ar: 'مقفل', en: 'Closed' },
  d30: { ar: 'آخر 30 يوم', en: 'Last 30 days' },
  year: { ar: 'هالسنة', en: 'This year' },
  nakheel: { ar: 'فرع النخيل', en: 'Al Nakheel branch' },
}
const tableHas = (text) => async (page) => {
  await expect(page.locator('[data-tour="po-table"]:visible')).toContainText(text)
  await nextBtn(page)
}
const listTours = (prefix, tab, q, poId, status, period, csv) => {
  const name = (k) => `purchase-orders.${prefix ? prefix + k[0].toUpperCase() + k.slice(1) : k}`
  const lead = tab ? [['tab', tab]] : []
  return [
    { id: name('search'), steps: [...lead, ['search', search(q)], ['results', tableHas(poId)], ['clear', 'CLEAR']] },
    { id: name('filter'), steps: [...lead, ['status', ['status', status]], ['period', ['period', period]], ['branch', ['branch', 'nakheel']], ['clear', 'CLEAR']] },
    { id: name('export'), steps: [...lead, ['list', 'next'], ['export', 'EXPORT']], csv },
  ]
}
// Reem (step 1) approves PO-1448-124, over her limit, so it waits for the finance manager (u-fahad-q).
const approve124 = async (request) => {
  await asUser(request, 'u-reem')
  expect((await request.post('/api/actions/purchase-orders/approve', { data: { poId: 'PO-1448-124' } })).ok()).toBe(true)
}
const message = async (page) => {
  const popup = page.context().waitForEvent('page')
  await visibleTarget(page, 'po-message').click()
  const p = await popup
  expect(p.url()).toMatch(/wa\.me|whatsapp/)
  await p.close()
}

for (const locale of LOCALES) {
  const f = ([k, v]) => (page) => chooseFilter(page, locale, L[k][locale], L[v][locale])
  const clear = (page) => clearFilters(page, locale)
  const TOURS = [
    { id: 'purchase-orders.list', steps: [['kpis', 'next'], ['table', 'next'], ['menu', 'next']] },
    ...listTours('', null, '125', 'PO-1448-125', 'shipped', 'd30', 'inProgress'),
    { id: 'purchase-orders.new', steps: [['open', 'po-new'], ['form', urlThenNext(/\/rfq\/new/)]] },
    { id: 'purchase-orders.receive', steps: [['menu', rowMenu('po-row-track')], ['pick', 'po-receive-menu'], ['receive', urlThenNext(/\/receiving/)]] },
    { id: 'purchase-orders.print', steps: [['open', 'po-row-track'], ['print', async (page) => {
      await visibleTarget(page, 'po-print').click()
      expect(await page.evaluate(() => window.__printed)).toBe(true)
    }]] },
    { id: 'purchase-orders.message', steps: [['open', 'po-row-track'], ['provider', 'next'], ['message', message]] },
    { id: 'purchase-orders.viewProduct', steps: [['open', 'po-row-track'], ['menu', rowMenu('po-item-row')], ['pick', 'po-view-product'], ['product', urlThenNext(/\/stock\//)]] },
    { id: 'purchase-orders.approvalList', steps: [['tab', 'po-tab-approval'], ['kpis', 'next'], ['table', 'next']] },
    ...listTours('approval', 'po-tab-approval', '124', 'PO-1448-124', 'pendingApproval', 'd30', 'approval'),
    { id: 'purchase-orders.approveOverLimit', user: 'u-reem', steps: [
      ['tab', 'po-tab-approval'], ['row', async (page) => {
        await expect(visibleTarget(page, 'po-row-over-limit')).toContainText('PO-1448-124')
        await visibleTarget(page, 'po-row-over-limit').click()
      }],
      ['check', 'next'], ['approve', press('po-approve-confirm')], ['result', 'next'],
    ] },
    { id: 'purchase-orders.secondApproval', user: 'u-fahad-q', setup: approve124, steps: [
      ['tab', 'po-tab-approval'], ['row', async (page) => {
        await expect(visibleTarget(page, 'po-row-approve')).toContainText('PO-1448-124')
        await visibleTarget(page, 'po-row-approve').click()
      }],
      ['check', 'next'], ['approve', press('po-approve-confirm')], ['result', async (page) => {
        await expect(page.locator('[data-tour="po-table"]:visible')).not.toContainText('PO-1448-124')
        await nextBtn(page)
      }],
    ] },
    { id: 'purchase-orders.approveFromOrder', user: 'u-reem', steps: [
      ['tab', 'po-tab-approval'], ['menu', rowMenu('po-row-approve')], ['open', 'po-open'], ['approve', 'po-approve'],
      ['confirm', press('po-approve-confirm')], ['status', 'next'],
    ] },
    { id: 'purchase-orders.sendBackFromOrder', user: 'u-reem', steps: [
      ['tab', 'po-tab-approval'], ['menu', rowMenu('po-row-approve')], ['open', 'po-open'], ['sendBack', 'po-send-back-order'],
      ['status', async (page) => {
        await expect(visibleTarget(page, 'po-status')).toContainText(locale === 'ar' ? 'مسودة' : 'draft')
        await nextBtn(page)
      }],
    ] },
    { id: 'purchase-orders.cancelFromOrder', steps: [
      ['tab', 'po-tab-approval'], ['row', 'po-row-draft'], ['cancel', 'po-cancel-order'], ['confirm', press('po-cancel-confirm')],
      ['status', async (page) => {
        await expect(page.locator('[data-tour="po-cancel-order"]:visible')).toHaveCount(0)
        await nextBtn(page)
      }],
    ] },
    { id: 'purchase-orders.resubmitFromList', steps: [
      ['tab', 'po-tab-approval'], ['menu', rowMenu('po-row-draft')], ['pick', 'po-resubmit-menu'],
      ['result', async (page) => {
        await expect(page.locator('[data-tour="po-row-draft"]:visible')).toHaveCount(0)
        await nextBtn(page)
      }],
    ] },
    { id: 'purchase-orders.completed', steps: [['tab', 'po-tab-completed'], ['kpis', 'next'], ['table', 'next']] },
    ...listTours('completed', 'po-tab-completed', '118', 'PO-1448-118', 'closed', 'year', 'completed'),
    { id: 'purchase-orders.repeat', steps: [['tab', 'po-tab-completed'], ['menu', rowMenu('po-row-completed')], ['pick', 'po-repeat'], ['form', urlThenNext(/\/rfq\/new/)]] },
    { id: 'purchase-orders.openInvoice', user: 'u-nouf', steps: [['tab', 'po-tab-completed'], ['row', 'po-row-completed'], ['invoice', 'po-invoice'], ['inv', urlThenNext(/\/invoices\//)]] },
  ]
  for (const t of TOURS) {
    test(`${t.id} runs every step (${locale})`, async ({ page, request }) => {
      test.setTimeout(90000)
      const steps = t.steps.map(([k, a, o]) => [k, a === 'CLEAR' ? clear : a === 'EXPORT' ? download('po-export') : Array.isArray(a) ? f(a) : a, o])
      await runTour(page, request, locale, { user: 'u-fahad-d', ...t, steps })
    })
  }
}
