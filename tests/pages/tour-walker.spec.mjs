// Tour walker for the GitHub Pages build (v1.4): every registered tour, as the default Admin, in a fresh browser (fresh
// demo data), walked like a user would: click the highlighted control, fill or pick in fields, press Next on read-only
// and explained steps. A tour passes when it reaches its done card without stalling or jumping back.
//   npm run build:pages && node <serve out on /nabdi-supply-next> && PAGES_BASE=http://localhost:3401/nabdi-supply-next \
//   npx playwright test -c tests/pages/playwright.pages.config.mjs
// Not part of the dev e2e run (its own config): the Pages build has no /api/dev/* from the test runner.
import path from 'node:path'
import { test, expect } from '@playwright/test'
import { TOURS } from '../../src/components/tours/registry.js'

const BASE = process.env.PAGES_BASE ?? 'http://localhost:3401/nabdi-supply-next'
const LOCALE = process.env.WALK_LOCALE ?? 'ar'
const ONLY = process.env.WALK_ONLY?.split(',')
const NEXT = /^(التالي|خلّصت|Next|Finish)$/
const sel = (target) => (/^[[.#]|\s/.test(target) ? target : `[data-tour="${target}"]`)

// What a user would type in each field the tours ask for (valid for the form, not only for the step's `match`).
const rnd = () => String(Math.floor(1000 + Math.random() * 8999))
const SAMPLE = {
  '[data-slot=filter-bar] input[type=search]': () => (LOCALE === 'ar' ? 'قفازات' : 'gloves'),
  'stock-batch-no': () => `B-2612-${rnd()}`,
  'stock-batch-qty': () => '5',
  'stock-batch-cost': () => '10',
  'stock-batch-price': () => '15',
  'stock-writeoff-qty': () => '1',
  'stock-product-name-ar': () => `منتج جولة ${rnd()}`,
  'stock-product-name-en': () => `Tour item ${rnd()}`,
  'stock-product-code': () => `NS-TOUR-${rnd()}`,
  'stock-product-reorder-point': () => '30',
  'help-ticket-problem': () => 'الطلب ما وصلني لين الحين، وش السالفة؟',
  'inv-record-amount': () => '50',
  'inv-pay-amount': () => '50',
  'lst-sheet-qty': () => '20',
  'mkt-buy-qty': () => '50',
  'prov-invite-name': () => 'مؤسسة الجولة الطبية',
  'prov-invite-mobile': () => '+966 551234567',
  'prov-invite-email': () => `tour${rnd()}@example.com`,
  'rcv-return-qty': () => '1',
  'rcv-line-received': () => '1',
  'rfq-line-qty': () => '10',
  'so-ship-no': () => `SHP-${rnd()}`,
  'set-invite-name': () => 'ريم الجولة',
  'set-invite-mobile': () => `055123${rnd()}`,
  'set-invite-email': () => `tour${rnd()}@example.com`,
  'set-auto-approve': () => '5000',
  'set-co-name': () => 'صيدلية الريحان',
  'set-branch-name-ar': () => `فرع الجولة ${rnd()}`,
  'set-branch-name-en': () => `Tour branch ${rnd()}`,
}
const sample = (step) => SAMPLE[step.target]?.() ?? (step.match && /\\d|\[1-9\]/.test(step.match) ? '5' : 'Tour test')

async function pickInOpenList(page) {
  const opt = page.locator('[role=option]:not([aria-disabled=true]):not([data-disabled]):visible')
  if (await opt.count()) {
    await opt.nth((await opt.count()) > 1 ? 1 : 0).click()
    return true
  }
  const day = page.locator('[role=dialog] [role=grid] button:not([disabled]):visible, [data-slot=calendar] button[data-day]:not([disabled]):visible')
  if (await day.count()) {
    await day.nth(Math.min(10, (await day.count()) - 1)).click()
    return true
  }
  return false
}

/** v1.6: the product image a user attaches in the product sheet (a 720 px PNG; the browser stores a 600 px WebP). */
const SAMPLE_IMAGE = path.resolve('tests/fixtures/product.png')

/** A read-only step that shows fields to fill first (unit + sizes, stars, a discount to change): fill them like a user. */
async function fillManual(page, step, cardText) {
  const box = page.locator(sel(step.target)).locator('visible=true').first()
  if (!(await box.count())) return
  // The product sheet's image group: attach a picture (the hidden input behind the DS trigger), wait for its preview.
  if (step.target === 'stock-product-image') {
    if (!(await box.locator('[data-slot=image-preview]').count())) {
      await box.locator('input[type=file]').setInputFiles(SAMPLE_IMAGE)
      await box.locator('[data-slot=image-preview]').waitFor({ timeout: 10000 }).catch(() => {})
    }
    return
  }
  for (const g of await box.locator('[role=radiogroup]').all()) {
    const r = g.locator('[role=radio]')
    if ((await r.count()) && !(await g.locator('[role=radio][aria-checked=true]').count())) await r.last().click().catch(() => {})
  }
  for (const c of await box.locator('[role=combobox]').all()) {
    const v = (await c.innerText().catch(() => '')).trim()
    if (v && !/اختر|Choose|Select/.test(v)) continue
    await c.click().catch(() => {})
    await page.waitForTimeout(300)
    await pickInOpenList(page)
  }
  const change = /غيّر|Change/.test(cardText)
  for (const f of await box.locator('input:not([type=hidden]):not([type=search]):not([role=combobox])').all()) {
    const v = await f.inputValue().catch(() => '')
    if (!v) await f.fill(/[\d]/.test(await f.getAttribute('inputmode') ?? '') || (await f.getAttribute('type')) === 'number' ? '10' : '10').catch(() => {})
    else if (change && /^\d+(\.\d+)?$/.test(v)) await f.fill(String(Number(v) + 5)).catch(() => {})
  }
}

async function act(page, card, step) {
  const pressNext = async () => {
    const b = card.locator('button').filter({ hasText: NEXT })
    if ((await b.count()) && (await b.first().isEnabled())) {
      await b.first().click()
      return true
    }
    return false
  }
  const explained = await card.locator('[data-tour-explain]').count()
  const cardText = await card.innerText().catch(() => '')
  // What the card tells the user to pick: the «…» names in its text (the field's label and the item).
  const named = [...cardText.matchAll(/«([^»]+)»|“([^”]+)”|"([^"]+)"/g)].map((m) => (m[1] ?? m[2] ?? m[3]).trim())
  if (!explained && step.advanceOn === 'manual' && step.target) await fillManual(page, step, cardText)
  if (explained || step.advanceOn === 'manual') return pressNext()
  const t = step.target ? page.locator(`${sel(step.target)}`).locator('visible=true').first() : null
  if (!t || !(await t.count())) return pressNext()
  if (step.advanceOn === 'input') {
    const field = t.locator('input:not([type=hidden]), textarea').first()
    const isField = await t.evaluate((el) => el.matches('input, textarea'))
    if (isField || (await field.count())) {
      const f = isField ? t : field
      // A prefilled value the step accepts (edit forms, suggested prices) is kept, as a user would.
      const cur = await f.inputValue().catch(() => '')
      const keep = cur && !SAMPLE[step.target] ? new RegExp(step.match ?? '\\S').test(cur) : false
      if (!keep) await f.fill(sample(step))
      await page.waitForTimeout(300)
      return (await pressNext()) || true
    }
    const box = t.locator('[role=checkbox], [role=switch]').first()
    if (await t.evaluate((el) => el.matches('[role=checkbox], [role=switch]'))) return t.click()
    if (await box.count()) return box.click()
    await t.click()
    await page.waitForTimeout(400)
    if (await pickInOpenList(page)) return true
    return pressNext()
  }
  await t.scrollIntoViewIfNeeded().catch(() => {})
  const click = (l) => l.click({ timeout: 5000 }).catch(() => l.click({ force: true, timeout: 5000 }).catch(() => {}))
  const done = async () =>
    step.advanceOn === 'open' ? (await page.locator(step.selector).locator('visible=true').count()) > 0
    : step.advanceOn === 'route' ? decodeURI(page.url()).includes(step.path.split('?')[1] ?? step.path) : false
  // A search box: type a real word (the step waits for results).
  const search = (await t.evaluate((el) => el.matches('input[type=search]'))) ? t : t.locator('input[type=search], input[role=searchbox]').first()
  if (await search.count()) {
    await search.fill(LOCALE === 'ar' ? 'الدفع' : 'payment')
    await search.press('Enter').catch(() => {})
    return true
  }
  // A link to the step's page inside the target (a section nav).
  if (step.advanceOn === 'route') {
    const link = t.locator(`a[href*="${step.path.split('?')[0]}"]`)
    if (!step.path.includes('?') && (await link.count())) return click(link.first())
  }
  // A ⋯ menu (or a filter Select): open it and try its items until the step's sheet / page shows, like a user reading
  // the step's text and picking the item it names.
  const trigger = (await t.evaluate((el) => el.matches('[aria-haspopup], [role=combobox]'))) ? t : null
  const combos = trigger ? [trigger] : await t.locator('[aria-haspopup]:visible, [role=combobox]:visible').all()
  if (['open', 'route'].includes(step.advanceOn) && combos.length) {
    for (const c of combos) {
      await click(c)
      await page.waitForTimeout(400)
      const items = page.locator('[role=menuitem]:visible, [role=option]:visible')
      const texts = (await items.allInnerTexts()).map((x) => x.trim())
      // English copy names the item plainly ("choose Record write-off"): an item whose label is in the card text counts too.
      const lc = cardText.toLowerCase()
      let hit = texts.findIndex((x) => named.some((nm) => nm.length > 1 && (x === nm || x.includes(nm))))
      if (hit < 0) hit = texts.findIndex((x) => x.length > 3 && lc.includes(x.toLowerCase()))
      if (hit >= 0) {
        await click(items.nth(hit))
        await page.waitForTimeout(900)
        if (await done()) return true
        continue
      }
      // Not this list (a field the card didn't name): close it, try the next.
      if (named.length && !named.some((nm) => texts.some((x) => x.includes(nm))) && !texts.some((x) => x.length > 3 && lc.includes(x.toLowerCase()))) {
        await page.keyboard.press('Escape').catch(() => {})
        await page.waitForTimeout(300)
        continue
      }
      const n = await items.count()
      for (let k = 0; k < n; k++) {
        if (k > 0) {
          await click(c)
          await page.waitForTimeout(400)
        }
        await click(page.locator('[role=menuitem]:visible, [role=option]:visible').nth(k))
        await page.waitForTimeout(900)
        if (await done()) return true
      }
      // Close the list only if it is still open (Esc with nothing open would end the tour).
      if (await page.locator('[role=menuitem]:visible, [role=option]:visible').count()) await page.keyboard.press('Escape').catch(() => {})
    }
    return true
  }
  await click(t)
  return true
}

const list = ONLY ? TOURS.filter((t) => ONLY.includes(t.id)) : TOURS
for (const tour of list) {
  test(`${tour.id} reaches its done card (${LOCALE})`, async ({ page }) => {
    test.setTimeout(150000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(`${BASE}/${LOCALE}/help/`)
    await page.waitForLoadState('networkidle')
    const card = page.locator('[data-tour-host] [data-tour-card]')
    const row = page.locator(`[data-tour-row="${tour.id}"]`)
    await expect(row).toBeVisible({ timeout: 20000 })
    await expect(async () => {
      if (!(await card.count())) await row.getByRole('button').click()
      await expect(card).toBeVisible({ timeout: 2000 })
    }).toPass({ timeout: 20000 })

    const keys = tour.steps.map((s) => s.key)
    let best = -1
    let same = 0
    let lastKey = null
    const trail = []
    for (let n = 0; n < 80; n++) {
      await page.waitForTimeout(700)
      const state = await card.getAttribute('data-tour-card').catch(() => null)
      if (state === 'done') break
      const key = await card.getAttribute('data-tour-step').catch(() => null)
      const i = keys.indexOf(key)
      trail.push(`${key}${state === 'pill' ? '(pill)' : ''}`)
      expect(i, `went back from step ${keys[best]} to ${key} · ${trail.join(' → ')}`).toBeGreaterThanOrEqual(best === -1 ? 0 : best - 0)
      best = Math.max(best, i)
      same = key === lastKey ? same + 1 : 0
      lastKey = key
      expect(same, `stuck on step ${key} · ${trail.join(' → ')}`).toBeLessThan(14) // the engine explains a missing target after 6 s
      const step = tour.steps[i]
      if (state === 'pill' && (await page.locator('[role=menuitem]:visible, [role=option]:visible').count())) await page.keyboard.press('Escape')
      await act(page, card, step)
    }
    await expect(card, `not done · ${trail.join(' → ')}`).toHaveAttribute('data-tour-card', 'done', { timeout: 5000 })
    expect(errors).toEqual([])
  })
}
