// Stock module (Wave 2): tabs are routes, the language switch keeps the tab, a row opens product detail,
// Add batch and Write-off write through the shared stock actions. Writes run in the desktop project only, then the
// demo data is reset. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { SWITCH_TO, trackErrors } from './helpers.mjs'

// The dev server compiles routes on first visit: give navigations room.
const expect = baseExpect.configure({ timeout: 20_000 })

const TABS = [
  { path: '/stock', ar: 'المنتجات', en: 'Products' },
  { path: '/stock/batches', ar: 'التشغيلات', en: 'Batches' },
  { path: '/stock/near-expiry', ar: 'قرب الانتهاء', en: 'Near expiry' },
  { path: '/stock/movements', ar: 'الحركات', en: 'Movements' },
]
const TITLE = { ar: 'المخزون', en: 'Stock' }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const crumbNow = (page) => page.getByRole('navigation', { name: 'breadcrumb' }).locator('[aria-current="page"]')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)

/** Click until `target` shows: the first click can land before hydration on a cold dev compile. */
async function clickUntil(trigger, target) {
  await expect(async () => {
    await trigger.click()
    await expect(target).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: 30_000 })
}

async function resetData(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
}

test.describe.configure({ timeout: 180_000 })

for (const locale of ['ar', 'en']) {
  test(`tabs route and keep the page · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/stock`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    for (const tab of [...TABS.slice(1), TABS[0]]) {
      await page.getByRole('tab', { name: tab[locale], exact: true }).click()
      await expect(page).toHaveURL(urlRe(locale, tab.path))
      await expect(page.getByRole('tab', { name: tab[locale], exact: true })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
      // The breadcrumb adds the tab level (Products is the module root).
      await expect(crumbNow(page)).toHaveText(tab.path === '/stock' ? TITLE[locale] : tab[locale])
    }
    expect(errors).toEqual([])
  })
}

test('the language switch keeps the tab and its filters', async ({ page }) => {
  await page.goto('/ar/stock/near-expiry?window=60')
  await expect(page.getByRole('tab', { name: 'قرب الانتهاء', exact: true })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: SWITCH_TO.ar }).click()
  await expect(page).toHaveURL(/\/en\/stock\/near-expiry\?window=60$/)
  await expect(page.getByRole('tab', { name: 'Near expiry', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
})

test('a product row opens the product page', async ({ page }) => {
  await page.goto('/en/stock?q=nitrile%20gloves%20size%20m')
  const link = page.getByRole('table').getByRole('link', { name: 'Nitrile gloves size M (100 pcs)' })
  await link.click()
  await expect(page).toHaveURL(/\/en\/stock\/products\/prd-gloves-m$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Nitrile gloves size M (100 pcs)' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What the assistant says' })).toBeVisible()
  await expect(crumbNow(page)).toHaveText('Nitrile gloves size M (100 pcs)')
})

test('the write-off dialog max leaves out units held by market listings', async ({ page }) => {
  // B-2610-0156: 800 on hand − 100 reserved − 200 held by the active listing lst-015 (FEFO first) = 500.
  await page.goto('/en/stock/products/prd-gloves-m')
  const item = page.getByRole('menuitem', { name: 'Record write-off' })
  await clickUntil(page.getByRole('button', { name: 'More options · B-2610-0156' }), item)
  await item.click()
  const dialog = page.getByRole('dialog', { name: 'Record batch write-off' })
  await expect(dialog.getByLabel('Quantity')).toHaveValue('500')
  await expect(dialog.getByText(/after the 200 .+ held by your market listing/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
})

test('?sheet=add-batch opens the Add batch sheet and closing it clears the link', async ({ page }) => {
  await page.goto('/en/stock/batches?status=listed&sheet=add-batch&productId=prd-gloves-m')
  const sheet = page.getByRole('dialog', { name: 'Add batch' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole('combobox', { name: 'Product' })).toContainText('Nitrile gloves size M')
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(page).toHaveURL(/\/en\/stock\/batches\?status=listed$/)
})

test('state previews render on the tab pages', async ({ page }) => {
  await page.goto('/en/stock/movements?state=empty')
  await expect(page.getByText('No stock yet')).toBeVisible()
  await page.goto('/en/stock/batches?state=error')
  await expect(page.getByText('We couldn’t load your stock')).toBeVisible()
  await page.goto('/en/stock/near-expiry?state=loading')
  await expect(page.locator('[aria-busy="true"]').first()).toBeVisible()
})

test.describe('writes', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)'))
  test.afterAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })

  test('add a batch', async ({ page }) => {
    const id = 'B-2612-9901'
    await page.goto('/en/stock')
    const sheet = page.getByRole('dialog', { name: 'Add batch' })
    await clickUntil(page.getByRole('button', { name: 'Add batch', exact: true }), sheet)
    await sheet.getByRole('combobox', { name: 'Product' }).click()
    await page.getByRole('option', { name: 'Nitrile gloves size M (100 pcs)' }).click()
    await sheet.getByLabel('Batch number').fill(id)
    await sheet.getByLabel('Quantity').fill('50')
    await sheet.getByLabel('Unit cost').fill('24.00')
    await sheet.getByLabel('Selling price').fill('29.50')
    await expect(sheet.getByText('SAR 275')).toBeVisible() // expected batch profit 50 × 5.50
    await sheet.getByRole('button', { name: 'Save batch' }).click()
    await expect(page.getByText(`Batch ${id} added`)).toBeVisible()
    await expect(sheet).toBeHidden()

    await page.goto(`/en/stock/batches?q=${id}`)
    await expect(page.getByRole('table').getByText(id, { exact: true })).toBeVisible()
    await page.goto(`/en/stock/movements?q=${id}`)
    // v1.3: the row carries the Info badge «إضافة يدوية» / "Added by hand" as well as the party line.
    await expect(page.getByRole('table').locator('[data-slot="badge"]', { hasText: 'Added by hand' })).toBeVisible()

    // The same number again is refused with the common error under the field.
    await page.goto('/en/stock')
    const again = page.getByRole('dialog', { name: 'Add batch' })
    await clickUntil(page.getByRole('button', { name: 'Add batch', exact: true }), again)
    await again.getByRole('combobox', { name: 'Product' }).click()
    await page.getByRole('option', { name: 'Nitrile gloves size M (100 pcs)' }).click()
    await again.getByLabel('Batch number').fill(id)
    await again.getByLabel('Quantity').fill('5')
    await again.getByLabel('Unit cost').fill('24')
    await again.getByLabel('Selling price').fill('29')
    await again.getByRole('button', { name: 'Save batch' }).click()
    await expect(again.getByText('That batch number is already recorded.')).toBeVisible()
  })

  test('a write-off updates the near-expiry table', async ({ page }) => {
    await page.goto('/en/stock/near-expiry')
    const table = page.getByRole('table')
    const before = await table.innerText()
    const dialog = page.getByRole('dialog', { name: 'Record batch write-off' })
    await clickUntil(page.getByRole('button', { name: 'Write off expired' }), dialog)
    const picked = (await dialog.getByRole('combobox', { name: 'Batch' }).innerText()).match(/B-\d{4}-\d{4}/)[0]
    expect(before).toContain(picked) // the dialog makes the page inert, so check the table text read before it opened
    await dialog.getByRole('button', { name: 'Record write-off' }).click()
    await expect(page.getByText(new RegExp(`of ${esc(picked)} written off`))).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(table.getByText(picked, { exact: true })).toHaveCount(0)
  })
})
