// Stock v1.3 gaps: New / Edit product sheet, Upload Excel (some errors → import the good rows), stock document sheet.
// Writes run in the desktop project only, then the demo data is reset. Selectors use roles + accessible names.
import path from 'node:path'
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })
/** v1.6: the New product sheet needs an image (a 720 px PNG, downscaled to 600 px WebP in the browser). */
const SAMPLE_IMAGE = path.resolve('tests/fixtures/product.png')
const resetData = (request) => request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })

/** Click until `target` shows: the first click can land before hydration on a cold dev compile. */
async function clickUntil(trigger, target) {
  await expect(async () => {
    await trigger.click()
    await expect(target).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: 30_000 })
}

test.describe.configure({ timeout: 180_000 })

test.describe('writes', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, 'desktop project only')
  test.beforeEach(async ({ request }) => resetData(request))
  test.afterAll(async ({ request }) => resetData(request))

  test('new product: errors, then add · ar', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/ar/stock')
    const sheet = page.getByRole('dialog', { name: 'منتج جديد' })
    await clickUntil(page.getByRole('button', { name: 'منتج جديد', exact: true }), sheet)
    await sheet.getByRole('button', { name: 'أضف المنتج' }).click()
    await expect(sheet.getByText('اكتب اسم المنتج بالعربي')).toBeVisible()
    // v1.6: the image is required too, and it is the first group (it gets the focus).
    await expect(sheet.getByText('ضيف صورة للمنتج')).toBeVisible()
    await expect(sheet.locator('#ps-image')).toBeFocused()
    await sheet.locator('[data-tour="stock-product-image"] input[type="file"]').setInputFiles(SAMPLE_IMAGE)
    await expect(sheet.locator('[data-slot="image-preview"]')).toBeVisible()

    await sheet.getByLabel('اسم المنتج بالعربي').fill('كمامات طبية (50 حبة)')
    await sheet.getByLabel('اسم المنتج بالإنجليزي').fill('Medical masks (50 pcs)')
    await sheet.getByRole('combobox', { name: 'التصنيف' }).click()
    await page.getByRole('option', { name: 'وقاية' }).click()
    await sheet.getByLabel('كود المنتج').fill('NS-GLV-M100')
    await sheet.getByRole('combobox', { name: 'الوحدة' }).click()
    await page.getByRole('option', { name: 'علبة' }).click()
    await sheet.getByLabel('حجم العبوة').fill('50')
    await sheet.getByLabel('حجم الكرتون').fill('20')
    await sheet.getByLabel('مهلة المزوّد (بالأيام)').fill('7')
    await sheet.getByLabel('نقطة إعادة الطلب (بالوحدة)').fill('100')
    await sheet.getByRole('button', { name: 'أضف المنتج' }).click()
    await expect(sheet.getByText(/هالكود مستخدم لمنتج ثاني/)).toBeVisible()

    await sheet.getByLabel('كود المنتج').fill('NS-MSK-50')
    await sheet.getByRole('button', { name: 'أضف المنتج' }).click()
    await expect(page.getByText('أضفنا المنتج')).toBeVisible()
    await expect(sheet).toBeHidden()
    expect(errors).toEqual([])
  })

  test('edit product from the product page · en', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/en/stock/products/prd-gloves-m')
    const sheet = page.getByRole('dialog', { name: 'Edit product' })
    await clickUntil(page.getByRole('button', { name: 'Edit product' }).first(), sheet)
    await expect(sheet.getByLabel('Product code')).toHaveValue('NS-GLV-M100')
    await sheet.getByLabel('Name in English').fill('Nitrile gloves M (100)')
    await sheet.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('Nitrile gloves M (100)').first()).toBeVisible()
    await expect(sheet).toBeHidden()
    expect(errors).toEqual([])
  })

  // v1.4: most seeded products have no lead time of their own (the Settings one applies). The sheet starts from that
  // value, so saving an untouched product never fails on a required field the user didn't leave blank.
  test('edit a product without its own lead time: starts from the Settings one and saves · en', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/en/stock/products/prd-saline-500')
    const sheet = page.getByRole('dialog', { name: 'Edit product' })
    await clickUntil(page.getByRole('button', { name: 'Edit product' }).first(), sheet)
    await expect(sheet.getByLabel('Supplier lead time (days)')).toHaveValue('3')
    await sheet.getByLabel('Name in English').fill('Saline 0.9% 500 ml bag')
    await sheet.getByRole('button', { name: 'Save changes' }).click()
    await expect(sheet).toBeHidden()
    await expect(page.getByText('Saline 0.9% 500 ml bag').first()).toBeVisible()
    expect(errors).toEqual([])
  })

  test('upload Excel: some errors → import the good rows → Movements · ar', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/ar/stock')
    const dialog = page.getByRole('dialog', { name: 'ارفع ملف Excel' })
    await clickUntil(page.getByRole('button', { name: 'ارفع ملف Excel', exact: true }), dialog)
    const csv = [
      'كود المنتج,رقم التشغيلة,الفرع,الكمية,تكلفة الوحدة,سعر البيع,تاريخ الانتهاء',
      'NS-GLV-M100,B-2701-0501,فرع النخيل,60,18.5,24,1449/03/15',
      'NS-GLV-M100,B-2701-0502,فرع النخيل,12,18.5,,2027/09/10',
      'XX-NOPE-1,B-2701-0503,فرع النخيل,5,10,12,2027/09/10',
    ].join('\r\n')
    await dialog.locator('input[type="file"]').setInputFiles({ name: 'stock-test.csv', mimeType: 'text/csv', buffer: Buffer.from(`﻿${csv}`) })
    await expect(dialog.getByText('المنتج غير موجود، أضفه أول')).toBeVisible()
    await dialog.getByRole('button', { name: 'استورد الصفوف السليمة (2)' }).click()
    await expect(page).toHaveURL(/\/ar\/stock\/movements/)
    await expect(page.getByText('أضفنا تشغيلتين')).toBeVisible()
    await expect(page.getByText('إضافة يدوية').first()).toBeVisible()
    expect(errors).toEqual([])
  })
})

for (const locale of ['ar', 'en']) {
  test(`stock document sheet opens from ?doc= · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/stock/movements?doc=WO-1448-012`)
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByText('WO-1448-012').first()).toBeVisible()
    // The ✕ shares the accessible name: click the footer's Outline button. In Arabic it sits bottom-left, under the
    // Next.js dev-tools badge when the suite runs against `next dev`; force skips that dev-only overlay.
    await sheet.locator('[data-slot="button"]', { hasText: locale === 'ar' ? 'سكّر' : 'Close' }).click({ force: true })
    await expect(sheet).toBeHidden()
    expect(errors).toEqual([])
  })

  test(`no «later wave» toast on Stock actions · ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}/stock`)
    await expect(page.getByText(locale === 'ar' ? 'هالخطوة تجهز في موجة جاية' : 'arrives in a later wave')).toHaveCount(0)
  })
}
