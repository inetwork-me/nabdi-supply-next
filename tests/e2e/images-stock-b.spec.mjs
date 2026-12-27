// v1.6 product images · Stock product page «Card / Product», Stock › Products thumbs, My listings thumbs (brief §5.3,
// §5.4). Seeded products show the shared placeholder; a product with a stored image shows it in every one of these
// places (the picture lives in the browser's IndexedDB, the product keeps only its metadata).
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })
test.describe.configure({ timeout: 180_000 })

const GLOVES = { id: 'prd-gloves-m', code: 'NS-GLV-M100', ar: 'قفازات نيتريل مقاس M (100 قطعة)', en: 'Nitrile gloves size M (100 pcs)' }
const COPY = {
  ar: { meta: 'مستهلكات · علبة فيها 100 قطعة · 10 علب في الكرتون', code: 'الكود', change: 'غيّر الصورة', edit: 'عدّل المنتج' },
  en: { meta: 'Consumables · Box of 100 pcs · 10 boxes per carton', code: 'Code', change: 'Change image', edit: 'Edit product' },
}
const PLACEHOLDER = /\/images\/products\/placeholder\.webp$/
const LISTING_TABS = ['/listings', '/listings/paused', '/listings/ended']
const IMG_ID = 'img-e2e-stock-b-gloves'

async function resetData(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
}

/** A 2 × 2 PNG drawn in the page, stored in IndexedDB under IMG_ID (what the sheet's upload does). */
async function storeImage(page) {
  return page.evaluate(async (id) => {
    const c = document.createElement('canvas')
    c.width = 2
    c.height = 2
    const g = c.getContext('2d')
    g.fillStyle = '#5B3A8E'
    g.fillRect(0, 0, 2, 2)
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
    await new Promise((resolve, reject) => {
      const req = indexedDB.open('nabdi-supply-images', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('images')
      req.onerror = () => reject(req.error)
      req.onsuccess = () => {
        const tx = req.result.transaction('images', 'readwrite')
        tx.objectStore('images').put(blob, id)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      }
    })
    return blob.size
  }, IMG_ID)
}

for (const locale of ['ar', 'en']) {
  test(`stock product card: placeholder, meta, code and «Change image» · ${locale}`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await page.goto(`/${locale}/stock/products/${GLOVES.id}`)
    const card = page.locator('[data-tour="stock-product-card"]')
    await expect(card).toBeVisible()
    await expect(card.getByRole('heading', { level: 2, name: GLOVES[locale] })).toBeVisible()
    await expect(card).toContainText(COPY[locale].meta)
    // «الكود NS-GLV-M100»: the code is isolated LTR (U+2066 … U+2069) inside the Arabic line.
    await expect(card).toContainText(new RegExp(`${COPY[locale].code} \\u2066?${GLOVES.code}`))
    const img = card.locator('[data-slot="product-image"] img')
    await expect(img).toHaveAttribute('alt', GLOVES[locale])
    await expect(img).toHaveAttribute('src', PLACEHOLDER)
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true)
    // Image at the start: right of the text in Arabic, left in English.
    const ib = await img.boundingBox()
    const tb = await card.getByRole('heading', { level: 2 }).boundingBox()
    if (locale === 'ar') expect(ib.x).toBeGreaterThan(tb.x)
    else expect(ib.x).toBeLessThan(tb.x)
    // Box size: 120 at lg+, 96 at md.
    const w = page.viewportSize().width
    expect(Math.round(ib.width)).toBe(w >= 1024 ? 118 : w >= 768 ? 94 : 70)

    const change = card.locator('[data-tour="stock-product-change-image"]')
    await expect(change).toHaveText(COPY[locale].change)
    await expect(async () => {
      await change.dispatchEvent('click')
      await expect(page.getByRole('dialog').getByText(COPY[locale].edit, { exact: true }).first()).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 30_000 })
    expect(errors).toEqual([])
  })

  test(`stock products + my listings rows show the product thumb · ${locale}`, async ({ page, request }) => {
    const errors = trackErrors(page)
    await resetData(request)
    await page.goto(`/${locale}/stock`)
    const row = page.locator('[data-tour="stock-product-row"]:visible')
    await expect(row).toBeVisible()
    const thumb = page.locator('[data-tour="stock-products-table"] [data-slot="two-line-thumb"] [data-slot="product-image"] img:visible')
    await expect(thumb.first()).toHaveAttribute('src', PLACEHOLDER)
    expect(await thumb.count()).toBeGreaterThanOrEqual(10)
    const tb = await thumb.first().boundingBox()
    expect(Math.round(tb.width)).toBe(34) // 36 box − 1 px border each side

    for (const path of LISTING_TABS) {
      await page.goto(`/${locale}${path}`)
      const imgs = page.locator('[data-slot="two-line-thumb"] [data-slot="product-image"] img:visible')
      await expect(imgs.first()).toBeVisible()
      await expect(imgs.first()).toHaveAttribute('src', PLACEHOLDER)
      const alt = await imgs.first().getAttribute('alt')
      expect(alt && alt.length).toBeTruthy()
    }
    expect(errors).toEqual([])
  })
}

test('a stored product image shows on the product card, the Products table and My listings', async ({ page, request }) => {
  const errors = trackErrors(page)
  await resetData(request)
  await page.goto(`/en/stock/products/${GLOVES.id}`)
  await expect(page.locator('[data-tour="stock-product-card"]')).toBeVisible()
  const size = await storeImage(page)
  const res = await page.request.post('/api/actions/stock/product-save', {
    data: {
      id: GLOVES.id, nameAr: GLOVES.ar, nameEn: GLOVES.en, category: 'Consumables', unit: 'box', code: GLOVES.code,
      aliases: ['NG-M-100'], packSize: '100', cartonSize: '10', leadTimeDays: '3', reorderPoint: '900',
      image: { id: IMG_ID, name: 'gloves-m.png', type: 'image/png', size, width: 2, height: 2 },
    },
  })
  expect(res.status(), await res.text()).toBe(200)

  const stored = (loc) => loc.locator('[data-slot="product-image"] img[src^="blob:"]')
  await page.reload()
  await expect(stored(page.locator('[data-tour="stock-product-card"]'))).toHaveAttribute('alt', GLOVES.en)

  await page.goto('/en/stock?q=NS-GLV-M100')
  await expect(stored(page.locator('[data-tour="stock-products-table"]')).first()).toBeVisible()

  await page.goto('/en/listings?q=NS-GLV-M100')
  await expect(stored(page.locator('main')).first()).toHaveAttribute('alt', GLOVES.en)
  expect(errors).toEqual([])
  await resetData(request)
})
