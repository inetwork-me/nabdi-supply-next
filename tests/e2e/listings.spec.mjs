// My listings (Wave 4): tabs are routes, the Stock deep link opens the New sheet preselected, and the writes go
// through the shared listings-core functions (create → active, edit blocked below the floor, pause / resume, publish
// an assistant draft which closes its card). Writes run in the desktop project only and reset the demo data first.
import { readFileSync } from 'node:fs'
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })
const M = {
  ar: JSON.parse(readFileSync(new URL('../../messages/ar/listings.json', import.meta.url), 'utf8')),
  en: JSON.parse(readFileSync(new URL('../../messages/en/listings.json', import.meta.url), 'utf8')),
}
const PRODUCTS = JSON.parse(readFileSync(new URL('../../data/seed/products.json', import.meta.url), 'utf8'))
const nameOf = (id, locale) => PRODUCTS.find((p) => p.id === id).name[locale]
const TABS = [
  { key: 'active', path: '/listings' },
  { key: 'pausedDrafts', path: '/listings/paused' },
  { key: 'ended', path: '/listings/ended' },
]
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)
const COLLECTIONS = ['listings', 'recommendations', 'batches', 'products', 'salesOrders', 'settings', 'org', 'users', 'roles', 'marketStats', 'marketOffers', 'providers']

/** Reset, then read the collections once so data/db is seeded again (see assistant.spec.mjs). */
async function reset(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
  for (const c of COLLECTIONS) await request.get(`/api/${c}`)
}
const getOne = async (request, collection, id) => (await (await request.get(`/api/${collection}?id=${id}`)).json())[0]
const rowFor = (page, name) => page.getByRole('table').getByRole('row').filter({ has: page.getByRole('link', { name: new RegExp(`^${esc(name)} · `) }) })

/** Click until `target` shows: the first click can land before hydration on a cold dev compile. */
async function clickUntil(trigger, target) {
  await expect(async () => {
    if (!(await target.isVisible())) await trigger.click({ timeout: 5_000 })
    await expect(target).toBeVisible({ timeout: 5_000 })
  }).toPass({ timeout: 40_000 })
}

test.describe.configure({ timeout: 180_000 })

for (const locale of ['ar', 'en']) {
  const t = M[locale]
  test(`tabs route and keep the page · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/listings`)
    await expect(page.getByRole('heading', { level: 1, name: t.title, exact: true })).toBeVisible()
    for (const tab of [TABS[1], TABS[2], TABS[0]]) {
      await page.getByRole('tab', { name: t.tabs[tab.key], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: t.tabs[tab.key], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('heading', { level: 1, name: t.title, exact: true })).toBeVisible()
      await expect(page.getByRole('table')).toBeVisible()
    }
    expect(errors).toEqual([])
  })

  test(`the Stock deep link opens the New sheet with product and batch · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/listings?sheet=new&product=prd-swabs&batch=B-2611-0457`)
    const sheet = page.getByRole('dialog', { name: t.sheet.newTitle })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByRole('combobox', { name: t.sheet.product })).toContainText(nameOf('prd-swabs', locale))
    await expect(sheet.getByRole('combobox', { name: t.sheet.batch })).toContainText('B-2611-0457')
    await expect(sheet.getByRole('button', { name: t.actions.publish })).toBeVisible()
    await expect(sheet.getByRole('button', { name: t.actions.saveDraft })).toBeVisible()
    // Closing the sheet clears the overlay from the URL.
    await page.keyboard.press('Escape')
    await expect(page).toHaveURL(urlRe(locale, '/listings'))
    await expect(sheet).toBeHidden()
    expect(errors).toEqual([])
  })

  test(`a listing detail renders its cards · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/listings/lst-015`)
    await expect(page.getByRole('heading', { level: 1, name: nameOf('prd-gloves-m', locale) })).toBeVisible()
    for (const h of [t.detail.batches.title, t.detail.result.title, t.detail.market.title, t.detail.sales.title]) {
      await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible()
    }
    expect(errors).toEqual([])
  })
}

test.describe('writes', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, 'writes run in the desktop project')
  test.beforeEach(async ({ request }) => reset(request))
  test.afterAll(async ({ request }) => reset(request))

  test('create → a new active listing on top of Active', async ({ page, request }) => {
    const t = M.en
    const name = nameOf('prd-insulin-syringes', 'en')
    await page.goto('/en/listings?sheet=new&product=prd-insulin-syringes&batch=B-2607-5990')
    const sheet = page.getByRole('dialog', { name: t.sheet.newTitle })
    await expect(sheet.getByRole('combobox', { name: t.sheet.product })).toContainText(name)
    await sheet.getByRole('textbox', { name: /Quantity listed/ }).fill('100')
    await sheet.getByRole('textbox', { name: /Price per box/ }).fill('52.00')
    await expect(sheet.getByText('Listing value (100 × 52.00)')).toBeVisible()
    await sheet.getByRole('button', { name: t.actions.publish }).click()
    await expect(page.getByText(`100 boxes of ${name} listed on the market`)).toBeVisible()
    await expect(page).toHaveURL(/\/en\/listings$/)
    const row = page.getByRole('table').getByRole('row').nth(1)
    await expect(row).toContainText(name)
    await expect(row).toContainText(t.status.new)
    const id = (await row.getByRole('link').first().getAttribute('href')).split('/').pop()
    const saved = await getOne(request, 'listings', id)
    expect(saved).toMatchObject({ status: 'active', productId: 'prd-insulin-syringes', batchIds: ['B-2607-5990'], qtyListed: 100, priceHalalas: 5200, channel: 'nabdi' })
  })

  test('edit: a price below the floor is blocked in the sheet and on the server', async ({ page, request }) => {
    const t = M.en
    await page.goto('/en/listings/lst-018?sheet=edit')
    const sheet = page.getByRole('dialog', { name: t.sheet.editTitle })
    const price = sheet.getByRole('textbox', { name: /Price per box/ })
    await expect(price).toHaveValue('45.00')
    await price.fill('30.00')
    await expect(sheet.getByText('The lowest allowed price is SAR 37.80 (cost + minimum margin 8%)')).toBeVisible()
    await sheet.getByRole('button', { name: t.actions.saveChanges }).click()
    await expect(sheet).toBeVisible()
    expect((await getOne(request, 'listings', 'lst-018')).priceHalalas).toBe(4500)
    const res = await request.post('/api/actions/listings/update', { data: { id: 'lst-018', priceHalalas: 3000 } })
    expect(res.status()).toBe(409)
    expect((await res.json()).error).toBe('priceBelowFloor')
    // A valid price saves.
    await price.fill('44.00')
    await sheet.getByRole('button', { name: t.actions.saveChanges }).click()
    await expect(page.getByText(t.toasts.saved_proposed)).toBeVisible()
    await expect(sheet).toBeHidden()
    expect((await getOne(request, 'listings', 'lst-018')).priceHalalas).toBe(4400)
  })

  test('pause from the detail, then resume from the Paused tab', async ({ page, request }) => {
    const t = M.en
    const name = nameOf('prd-sanitizer', 'en')
    await page.goto('/en/listings/lst-017')
    const dialog = page.getByRole('dialog', { name: t.pause.title })
    await clickUntil(page.getByRole('button', { name: t.actions.pauseListing }).first(), dialog)
    await dialog.getByRole('button', { name: t.pause.confirm }).click()
    await expect(page).toHaveURL(/\/en\/listings\/paused$/)
    // Assistant drafts come first (page 1); find the paused row by search.
    await page.goto('/en/listings/paused?q=sanitizer')
    await expect(rowFor(page, name)).toContainText(t.status.paused)
    expect(await getOne(request, 'listings', 'lst-017')).toMatchObject({ status: 'paused', pauseReason: 'user' })
    const resume = page.getByRole('menuitem', { name: t.actions.resumeListing_proposed })
    await clickUntil(rowFor(page, name).getByRole('button', { name: `${t.actions.more} · ${name}` }), resume)
    await resume.click()
    await expect(page.getByText(`The ${name} listing is back on the market`)).toBeVisible()
    await expect.poll(async () => (await getOne(request, 'listings', 'lst-017')).status).toBe('active')
  })

  test('publishing an assistant draft makes it active and closes its card', async ({ page, request }) => {
    const t = M.ar
    const name = nameOf('prd-swabs', 'ar')
    expect((await getOne(request, 'recommendations', 'rec-065')).status).toBe('open')
    await page.goto('/ar/listings/paused')
    const row = rowFor(page, name)
    await expect(row).toContainText(t.cells.assistantDraft)
    const publish = page.getByRole('menuitem', { name: t.actions.publishDraft_proposed })
    await clickUntil(row.getByRole('button', { name: `${t.actions.more} · ${name}` }), publish)
    await publish.click()
    await expect(page).toHaveURL(/\/ar\/listings$/)
    await expect(rowFor(page, name)).toContainText(t.status.new)
    expect(await getOne(request, 'listings', 'lst-001')).toMatchObject({ status: 'active', qtyListed: 380 })
    expect((await getOne(request, 'recommendations', 'rec-065')).status).toBe('accepted')
  })
})
