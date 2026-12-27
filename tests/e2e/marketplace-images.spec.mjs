// Marketplace product images (v1.6, brief §5.2): every card, deal, cart line, the product page card and the «اشتريتها قبل»
// rows show the product picture: the shared placeholder for seeded products, the stored (IndexedDB) image once the product
// has one. The image is at the start of its card / row, contained, with alt = the product name. AR + EN.
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })
const GLOVES = { ar: 'قفازات نيتريل مقاس M (100 قطعة)', en: 'Nitrile gloves size M (100 pcs)' }
const FACTS = {
  ar: { pack: 'مستهلكات · علبة فيها 100 قطعة', offers: '5 عروض', cheapest: '22.40 ر.س', fastest: 'خلال يوم' },
  en: { pack: 'Consumables · Box of 100 pcs', offers: '5 offers', cheapest: 'SAR 22.40', fastest: 'In 1 day' },
}
const PLACEHOLDER = /\/images\/products\/placeholder\.webp$/

async function resetData(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
}

/** Every product image inside `scope` has loaded (natural size > 0), is contained and has a non-empty alt. */
async function expectImagesLoaded(scope, { min = 1, src = PLACEHOLDER } = {}) {
  // Tables render a desktop and a mobile copy (one hidden): check the visible one.
  const imgs = scope.locator('[data-slot=product-image] img').filter({ visible: true })
  await expect.poll(() => imgs.count()).toBeGreaterThanOrEqual(min)
  const n = await imgs.count()
  for (let i = 0; i < n; i++) {
    const img = imgs.nth(i)
    await img.scrollIntoViewIfNeeded()
    await expect(img).toHaveAttribute('src', src)
    await expect(img).toHaveClass(/object-contain/)
    await expect(img).not.toHaveAttribute('alt', '')
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0)
  }
}

/** The image box sits at the start of its card: right edge in Arabic, left edge in English. */
async function expectAtStart(card, box, locale) {
  // The line can re-render once its data lands: measure only when both boxes are on screen.
  await expect.poll(async () => {
    const c = await card.boundingBox()
    const b = await box.boundingBox()
    if (!c || !b) return null
    return locale === 'ar' ? c.x + c.width - (b.x + b.width) : b.x - c.x
  }).toBeLessThan(40)
}

test.describe.configure({ timeout: 180_000 })

for (const locale of ['ar', 'en']) {
  test(`seeded products show the placeholder everywhere · ${locale}`, async ({ page, request }) => {
    await resetData(request)
    const errors = trackErrors(page)
    const wide = (page.viewportSize()?.width ?? 0) >= 1024

    // All products: 8 image cards, 160 band, equal height (452 like Figma).
    await page.goto(`/${locale}/marketplace`)
    const cards = page.locator('[data-slot=product-card]')
    await expect(cards).toHaveCount(8)
    await expect(cards.first().locator('[data-slot=product-card-media]')).toHaveCSS('height', '160px')
    const heights = await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(452)
    for (let r = 0; r < heights.length; r += wide ? 4 : 2) expect(new Set(heights.slice(r, r + (wide ? 4 : 2))).size).toBe(1)
    await expectImagesLoaded(page.locator('main'), { min: 8 })
    const alts = await cards.locator('[data-slot=product-image] img').evaluateAll((els) => els.map((e) => e.alt))
    const titles = await cards.locator('h3').allInnerTexts()
    expect(alts).toEqual(titles.map((s) => s.trim()))

    // Deals: the image in the 150 area, badges on top.
    await page.goto(`/${locale}/marketplace/deals`)
    const deals = page.locator('[data-slot=offer-card]')
    await expect(deals).toHaveCount(6)
    await expect(deals.first().locator('[data-slot=offer-card-media] [data-slot=product-image]')).toBeVisible()
    await expect(deals.first().locator('[data-slot=offer-card-media] [data-slot=badge]').first()).toBeVisible()
    await expectImagesLoaded(page.locator('main'), { min: 6 })

    // Cart: a 64 thumb at the start of each line; the bin stays in the last column.
    await page.goto(`/${locale}/marketplace/cart`)
    const line = page.locator('[data-slot=cart-item]').first()
    await expect(line.locator('> [data-slot=product-image]')).toHaveCSS('width', '64px')
    await expectAtStart(line, line.locator('> [data-slot=product-image]'), locale)
    await expect(line.locator('> div:last-child button')).toBeVisible()
    await expectImagesLoaded(page.locator('main'), { min: 3 })

    // Product page: Card / Product with the image at the start, name, pack line and the 3 facts.
    await page.goto(`/${locale}/marketplace/products/prd-gloves-m`)
    const card = page.locator('[data-slot=market-product-card]')
    await expect(card.getByRole('heading', { level: 2, name: GLOVES[locale] })).toBeVisible()
    await expect(card.getByText(FACTS[locale].pack, { exact: true })).toBeVisible()
    for (const k of ['offers', 'cheapest', 'fastest']) await expect(card.getByText(FACTS[locale][k], { exact: true })).toBeVisible()
    const img = card.locator('[data-slot=product-image]')
    await expect(img).toHaveCSS('width', wide ? '320px' : '240px')
    await expectAtStart(card, img, locale)
    await expect(card.locator('img')).toHaveAttribute('alt', GLOVES[locale])
    if (wide) {
      // lg+: the card sits on top of the start column, above the Market card; Buy stretches to the column height.
      const market = await page.locator('[data-tour=mkt-market]').boundingBox()
      const c = await card.boundingBox()
      expect(c.y).toBeLessThan(market.y)
      const buy = await page.getByRole('heading', { name: locale === 'ar' ? 'اشترِ من العرض المختار' : 'Buy the chosen offer' }).locator('xpath=ancestor::*[@data-slot="card"][1]').boundingBox()
      expect(Math.abs(buy.y - c.y)).toBeLessThan(2)
      expect(Math.abs(buy.y + buy.height - (market.y + market.height))).toBeLessThan(2)
    }

    // «اشتريتها قبل»: a 36 thumb in the product cell.
    await page.goto(`/${locale}/marketplace/bought-before`)
    const thumb = page.locator('[data-slot=two-line-thumb] [data-slot=product-image]').filter({ visible: true }).first()
    await expect(thumb).toBeVisible()
    await expect(thumb).toHaveCSS('width', '36px')
    await expectImagesLoaded(page.locator('main'), { min: 1 })
    expect(errors).toEqual([])
  })
}

test.describe('stored image', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, 'writes run in the desktop project only')
  test.afterEach(async ({ request }) => resetData(request))

  test('an image saved on the product shows on its card, cart line and product page (read through the product)', async ({ page, request }) => {
    await resetData(request)
    await page.goto('/en/marketplace')
    const meta = await page.evaluate(async () => {
      const c = document.createElement('canvas')
      c.width = 600
      c.height = 600
      const g = c.getContext('2d')
      g.fillStyle = '#2b8a3e'
      g.fillRect(0, 0, 600, 600)
      const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.8))
      const id = 'img-e2e-gloves-m'
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('nabdi-supply-images', 1)
        req.onupgradeneeded = () => req.result.createObjectStore('images')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const t = req.result.transaction('images', 'readwrite')
          t.objectStore('images').put(blob, id)
          t.oncomplete = () => resolve()
          t.onerror = () => reject(t.error)
        }
      })
      return { id, name: 'gloves-m.webp', type: blob.type, size: blob.size, width: 600, height: 600 }
    })
    const res = await page.request.post('/api/actions/stock/product-save', {
      data: {
        id: 'prd-gloves-m', nameAr: GLOVES.ar, nameEn: GLOVES.en, category: 'Consumables', unit: 'box', code: 'NS-GLV-M100', aliases: ['NG-M-100'],
        packSize: 100, cartonSize: 10, leadTimeDays: 14, reorderPoint: 900, image: meta,
      },
    })
    expect(res.status()).toBe(200)

    for (const locale of ['ar', 'en']) {
      await page.goto(`/${locale}/marketplace/products/prd-gloves-m`)
      await expectImagesLoaded(page.locator('[data-slot=market-product-card]'), { src: /^blob:/ })
      await page.goto(`/${locale}/marketplace`)
      const card = page.locator('[data-slot=product-card]').filter({ hasText: GLOVES[locale] })
      await expectImagesLoaded(card, { src: /^blob:/ })
      // Other products keep the placeholder.
      await expectImagesLoaded(page.locator('[data-slot=product-card]').filter({ hasNotText: GLOVES[locale] }).first(), { src: PLACEHOLDER })
      await page.goto(`/${locale}/marketplace/cart`)
      await expectImagesLoaded(page.locator('[data-slot=cart-item]').filter({ hasText: GLOVES[locale] }), { src: /^blob:/ })
    }
  })
})
