// Pages build: walk the given tours (IDS=a,b) the way a user does: press the highlighted target, type a valid value,
// pick the item the card names (PICK), press Next on explained / manual steps. Prints each tour's step trail.
// Run: IDS=stock.editProduct npx playwright test -c tests/pages/playwright.pages.config.mjs tour-by-hand
import path from 'node:path'
import { test, expect } from '@playwright/test'
import { TOURS } from '../../src/components/tours/registry.js'
const BASE = process.env.PAGES_BASE ?? 'http://localhost:3401/nabdi-supply-next'
const sel = (target) => (/^[[.#]|\s/.test(target) ? target : `[data-tour="${target}"]`)
const card = (p) => p.locator('[data-tour-host] [data-tour-card]')
const IDS = (process.env.IDS ?? '').split(',').filter(Boolean)
const LOCALE = process.env.WALK_LOCALE ?? 'en'
for (const id of IDS) test(`${id} by hand (${LOCALE})`, async ({ page }) => {
  const tour = TOURS.find((t) => t.id === id)
  await page.goto(`${BASE}/${LOCALE}/help/`)
  const row = page.locator(`[data-tour-row="${id}"]`)
  await expect(async () => { if (!(await card(page).count())) await row.getByRole('button').click(); await expect(card(page)).toBeVisible({ timeout: 2000 }) }).toPass({ timeout: 20000 })
  const trail = []
  let last = null, same = 0
  for (let n = 0; n < 40; n++) {
    await page.waitForTimeout(900)
    if (!(await card(page).count())) { trail.push('END'); break }
    if (/Tour finished/.test(await card(page).innerText().catch(() => ''))) { trail.push('DONE'); break }
    const s = await card(page).getAttribute('data-tour-step')
    trail.push(s); same = s === last ? same + 1 : 0; last = s
    if (same > 8) break
    const step = tour.steps.find((x) => x.key === s)
    const next = card(page).getByRole('button', { name: /^(Next|Done|Finish|Got it)/ }).last()
    // v1.6: the product sheet's image step: attach a picture first (the save needs one), then Next.
    if (step?.target === 'stock-product-image') {
      const g = page.locator('[data-tour="stock-product-image"]:visible')
      if ((await g.count()) && !(await g.locator('[data-slot=image-preview]').count())) {
        await g.locator('input[type=file]').setInputFiles(path.resolve('tests/fixtures/product.png'))
        await g.locator('[data-slot=image-preview]').waitFor({ timeout: 10000 }).catch(() => {})
      }
    }
    if (!step || step.advanceOn === 'manual' || (await card(page).locator('[data-tour-explain]').count())) { if (await next.count()) await next.dispatchEvent('click'); continue }
    const t = page.locator(sel(step.target)).locator('visible=true').first()
    if (!(await t.count())) continue
    if (step.advanceOn === 'open' && step.selector && (await page.locator(step.selector).locator('visible=true').count())) continue
    const PICK = { 'reports.batch:view': 'By batch', 'reports.batch:period': 'Last 3 months', 'reports.ageing:sort': 'Highest value', 'reports.expiry:sort': 'Nearest expiry' }
    const want = PICK[`${id}:${s}`]
    if (want) {
      for (const c of await t.locator('[role=combobox]:visible').all()) {
        await c.click(); await page.waitForTimeout(400)
        const o = page.getByRole('option', { name: want })
        if (await o.count()) { await o.first().click(); break }
        await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      }
      continue
    }
    if (step.advanceOn === 'input') {
      const f = (await t.evaluate((el) => el.matches('input, textarea'))) ? t : t.locator('input:not([type=hidden]), textarea').first()
      if (await f.count() && !(await f.isDisabled())) {
        const cur = await f.inputValue()
        const val = { name: 'Alcohol swab 70% 500 ml', reorder: '40', received: cur || '10', batch: 'B-2612-0417' }[s] ?? cur ?? '10'
        await f.fill(''); await f.type(val); await page.waitForTimeout(300); if (await next.count()) await next.dispatchEvent('click'); continue
      }
      await t.locator('button, [role=combobox]').first().click().catch(() => t.click())
      await page.waitForTimeout(500)
      const o = page.locator('[role=option]:visible:not([aria-disabled=true])')
      if (await o.count()) { await o.first().click(); await page.waitForTimeout(300); if (await next.count()) await next.dispatchEvent('click'); continue }
      const day = page.locator('[role=dialog] [role=grid] button:not([disabled]):visible, [data-slot=calendar] button[data-day]:not([disabled]):visible')
      if (await day.count()) { await day.nth(Math.min(10, (await day.count()) - 1)).click(); await page.waitForTimeout(300); if (await next.count()) await next.dispatchEvent('click'); continue }
      continue
    }
    if (id === 'help.topics' && s === 'topics') { await t.locator('a, button').first().click(); continue }
    await t.click({ timeout: 4000 }).catch(() => t.click({ force: true }).catch(() => {}))
  }
  console.log(id, '::', trail.join(' → '))
  expect(trail.at(-1), trail.join(' → ')).toBe('DONE')
  console.log('INVALID:', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[aria-invalid=true], [data-invalid], [role=alert]')].map((e) => (e.getAttribute('aria-label') || e.id || '') + ' = ' + (e.value ?? '') + ' | ' + e.textContent.slice(0, 80)))))
})
