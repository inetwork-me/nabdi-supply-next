// v1.6 on the GitHub Pages build: a new product with an uploaded image → reload → the stored image (IndexedDB) is
// still shown in the product's Edit sheet. Runs against a served ./out, like the tour walker:
//   PAGES_BASE=http://localhost:3401/nabdi-supply-next npx playwright test -c tests/pages/playwright.pages.config.mjs images-pages
import path from 'node:path'
import { test, expect } from '@playwright/test'

const BASE = process.env.PAGES_BASE ?? 'http://localhost:3401/nabdi-supply-next'
const SAMPLE_IMAGE = path.resolve('tests/fixtures/product.png')

async function clickUntil(trigger, target) {
  await expect(async () => {
    await trigger.click()
    await expect(target).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: 30_000 })
}

test('upload → reload → the image is still there (ar)', async ({ page }) => {
  test.setTimeout(120000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(`${BASE}/ar/stock/`)
  const sheet = page.getByRole('dialog', { name: 'منتج جديد' })
  await clickUntil(page.getByRole('button', { name: 'منتج جديد', exact: true }), sheet)
  await sheet.locator('#ps-name-ar').fill('كمامات الصور (50 حبة)')
  await sheet.locator('#ps-name-en').fill('Image masks (50 pcs)')
  await sheet.locator('#ps-category').click()
  await page.getByRole('option').first().click()
  await sheet.locator('#ps-code').fill('NS-IMG-0001')
  await sheet.locator('#ps-unit').click()
  await page.getByRole('option').first().click()
  await sheet.locator('#ps-pack').fill('50')
  await sheet.locator('#ps-carton').fill('20')
  await sheet.locator('#ps-lead').fill('7')
  await sheet.locator('#ps-reorder').fill('100')
  await sheet.locator('[data-tour="stock-product-image"] input[type="file"]').setInputFiles(SAMPLE_IMAGE)
  await expect(sheet.locator('[data-slot="image-preview"]')).toBeVisible()
  await sheet.getByRole('button', { name: 'أضف المنتج' }).click()
  await expect(page.getByText('أضفنا المنتج').first()).toBeVisible()
  await expect(sheet).toBeHidden()

  await page.reload()
  await page.waitForLoadState('networkidle')
  // The new product's page (made in the browser: 404.html → its '_' copy) → «عدّل المنتج»: the stored picture and its name.
  await page.goto(`${BASE}/ar/stock/products/prd-image-masks/`)
  await expect(page.getByText('كمامات الصور (50 حبة)').first()).toBeVisible({ timeout: 30000 })
  const edit = page.getByRole('dialog', { name: 'عدّل المنتج' })
  await clickUntil(page.getByRole('button', { name: 'عدّل المنتج' }).first(), edit)
  const preview = edit.locator('[data-tour="stock-product-image"] [data-slot="image-preview"]')
  await expect(preview.getByText('product.png')).toBeVisible()
  await expect(preview.getByText('الصورة الحالية')).toBeVisible()
  await expect(preview.locator('img')).toHaveAttribute('src', /^blob:/)
  await expect.poll(() => preview.locator('img').evaluate((i) => i.naturalWidth)).toBe(600)
  expect(errors).toEqual([])
})
