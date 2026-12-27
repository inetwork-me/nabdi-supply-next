// v1.6 product images · the image group in the New / Edit product sheet (Figma section 241:61038, states 1–17).
// Wrong type (6), too big (7), uploading → picked (3 → 5), failed (4), remove, required on save (8), Edit keeps the
// current image (13/14), change (16), remove (15) and an upload that survives a reload (the copy lives in IndexedDB).
// Writes run in the desktop project only; the 768 project checks the Button style (10–12). Reset before each test.
import path from 'node:path'
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })
const resetData = (request) => request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
const SAMPLE_IMAGE = path.resolve('tests/fixtures/product.png')

const T = {
  ar: {
    newProduct: 'منتج جديد', add: 'أضف المنتج', edit: 'عدّل المنتج', save: 'احفظ التعديلات', added: 'أضفنا المنتج', saved: 'حفظنا تعديلات المنتج',
    drop: 'اسحب صورة المنتج هنا أو اخترها من جهازك', pick: 'اختر صورة', attach: 'أرفق صورة', required: 'ضيف صورة للمنتج',
    type: 'نوع الصورة ما ينفع، ارفع JPG أو PNG أو WebP', size: 'الصورة أكبر من 5 ميجا، صغّرها وجرّب مرة ثانية',
    failed: 'ما انرفعت الصورة، جرّب مرة ثانية', current: 'الصورة الحالية', change: 'غيّر', remove: 'شيل',
  },
  en: {
    newProduct: 'New product', add: 'Add product', edit: 'Edit product', save: 'Save changes', added: 'Product added', saved: 'Product changes saved',
    drop: 'Drag the product image here or choose one from your device', pick: 'Choose image', attach: 'Attach image', required: 'Add a product image',
    type: 'This image type isn’t supported. Upload a JPG, PNG or WebP', size: 'The image is over 5 MB. Make it smaller and try again',
    failed: 'Upload failed. Try again', current: 'Current image', change: 'Change', remove: 'Remove',
  },
}

async function clickUntil(trigger, target) {
  await expect(async () => {
    await trigger.click()
    await expect(target).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: 30_000 })
}

const group = (sheet) => sheet.locator('[data-tour="stock-product-image"]')
const fileInput = (sheet) => group(sheet).locator('input[type="file"]')

async function openNew(page, locale) {
  await page.goto(`/${locale}/stock`)
  const sheet = page.getByRole('dialog', { name: T[locale].newProduct })
  await clickUntil(page.getByRole('button', { name: T[locale].newProduct, exact: true }), sheet)
  return sheet
}

async function openEdit(page, locale, id) {
  await page.goto(`/${locale}/stock/products/${id}`)
  const sheet = page.getByRole('dialog', { name: T[locale].edit })
  await clickUntil(page.getByRole('button', { name: T[locale].edit }).first(), sheet)
  return sheet
}

async function fillNew(page, sheet, locale, { code, en }) {
  await sheet.locator('#ps-name-ar').fill('كمامات الصور (50 حبة)')
  await sheet.locator('#ps-name-en').fill(en)
  await sheet.locator('#ps-category').click()
  await page.getByRole('option').first().click()
  await sheet.locator('#ps-code').fill(code)
  await sheet.locator('#ps-unit').click()
  await page.getByRole('option').first().click()
  await sheet.locator('#ps-pack').fill('50')
  await sheet.locator('#ps-carton').fill('20')
  await sheet.locator('#ps-lead').fill('7')
  await sheet.locator('#ps-reorder').fill('100')
}

test.describe.configure({ timeout: 180_000 })

test.describe('image group · desktop', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, 'desktop project only')
  test.beforeEach(async ({ request }) => resetData(request))
  test.afterAll(async ({ request }) => resetData(request))

  for (const locale of ['ar', 'en']) {
    const L = T[locale]
    test(`new product: wrong type, too big, failed, picked, remove, required · ${locale}`, async ({ page }) => {
      const errors = trackErrors(page)
      const sheet = await openNew(page, locale)
      const g = group(sheet)
      // 1: the first group, a Dropzone with the gallery icon and the Figma copy.
      await expect(sheet.locator('section').first()).toHaveAttribute('data-tour', 'stock-product-image')
      await expect(g.getByText(L.drop)).toBeVisible()
      await expect(g.getByRole('button', { name: L.pick })).toBeVisible()
      // 6: wrong type.
      await fileInput(sheet).setInputFiles({ name: 'leaflet.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') })
      await expect(g.getByText(L.type)).toBeVisible()
      // 7: too big (over 5 MB).
      await fileInput(sheet).setInputFiles({ name: 'huge.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(5 * 1024 * 1024 + 10, 1) })
      await expect(g.getByText(L.size)).toBeVisible()
      // 3 → 4: a file that can't be read → the File Row error with Retry / Remove; Remove → empty.
      await fileInput(sheet).setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not really a png') })
      await expect(g.locator('[data-slot="file-row"][data-state="error"]').getByText(L.failed)).toBeVisible()
      // Saving on a failed upload: «ضيف صورة للمنتج» under the File Row, focus on the group.
      await sheet.getByRole('button', { name: L.add }).click()
      await expect(g.getByText(L.required)).toBeVisible()
      await expect(sheet.locator('#ps-image')).toBeFocused()
      await g.locator('[data-slot="file-row"] button').last().click()
      await expect(g.getByText(L.drop)).toBeVisible()
      // 3 → 5: a real image → uploading row → Image Preview with the file name and «PNG · … KB».
      await fileInput(sheet).setInputFiles(SAMPLE_IMAGE)
      await expect(g.locator('[data-slot="file-row"][data-state="uploading"]')).toBeVisible()
      const preview = g.locator('[data-slot="image-preview"]')
      await expect(preview).toBeVisible()
      await expect(preview.getByText('product.png')).toBeVisible()
      await expect(preview.getByText(/^PNG · \d+ KB$/)).toBeVisible()
      await expect(preview.locator('img')).toHaveAttribute('src', /^blob:/)
      // «شيل» → empty; 8: saving without an image shows «ضيف صورة للمنتج» with the other field errors, image first.
      await preview.getByRole('button', { name: new RegExp(`^${L.remove}`) }).click()
      await expect(g.getByText(L.drop)).toBeVisible()
      await sheet.getByRole('button', { name: L.add }).click()
      await expect(g.getByText(L.required)).toBeVisible()
      await expect(sheet.locator('#ps-image')).toBeFocused()
      await expect(sheet.locator('[aria-invalid="true"]').nth(1)).toBeVisible()
      expect(errors).toEqual([])
    })
  }

  test('new product with an image → saved → the image survives a reload · ar', async ({ page }) => {
    const errors = trackErrors(page)
    const sheet = await openNew(page, 'ar')
    await fillNew(page, sheet, 'ar', { code: 'NS-IMG-0001', en: 'Image masks (50 pcs)' })
    await sheet.getByRole('button', { name: T.ar.add }).click()
    await expect(group(sheet).getByText(T.ar.required)).toBeVisible()
    await fileInput(sheet).setInputFiles(SAMPLE_IMAGE)
    await expect(group(sheet).locator('[data-slot="image-preview"]')).toBeVisible()
    await sheet.getByRole('button', { name: T.ar.add }).click()
    await expect(page.getByText(T.ar.added).first()).toBeVisible()
    await expect(sheet).toBeHidden()

    // Reload (a fresh page load): the product's Edit sheet opens with the stored picture (IndexedDB) and its file name.
    await page.reload()
    const again = await openEdit(page, 'ar', 'prd-image-masks')
    const preview = group(again).locator('[data-slot="image-preview"]')
    await expect(preview.getByText('product.png')).toBeVisible()
    await expect(preview.getByText(T.ar.current)).toBeVisible()
    await expect(preview.locator('img')).toHaveAttribute('src', /^blob:/)
    expect(errors).toEqual([])
  })

  test('edit: keep the placeholder, change, cancel restores, remove → required · en', async ({ page }) => {
    const errors = trackErrors(page)
    const L = T.en
    let sheet = await openEdit(page, 'en', 'prd-gloves-m')
    let preview = group(sheet).locator('[data-slot="image-preview"]')
    // 13/14: a seeded product shows the placeholder as its current image.
    await expect(preview.getByText(L.current)).toBeVisible()
    await expect(preview.getByText('NS-GLV-M100.webp')).toBeVisible()
    await expect(preview.locator('img')).toHaveAttribute('src', /placeholder\.webp$/)
    // Untouched → saves (the body leaves the image out).
    await sheet.getByRole('button', { name: L.save }).click()
    await expect(page.getByText(L.saved).first()).toBeVisible()
    await expect(sheet).toBeHidden()

    // 16: «Change» → uploading → the new image; the sheet's Cancel drops it (the current one stays).
    sheet = await openEdit(page, 'en', 'prd-gloves-m')
    preview = group(sheet).locator('[data-slot="image-preview"]')
    await fileInput(sheet).setInputFiles(SAMPLE_IMAGE)
    await expect(preview.getByText('product.png')).toBeVisible()
    await sheet.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(sheet).toBeHidden()
    sheet = await openEdit(page, 'en', 'prd-gloves-m')
    preview = group(sheet).locator('[data-slot="image-preview"]')
    await expect(preview.getByText('NS-GLV-M100.webp')).toBeVisible()

    // Change and save → the product keeps the new picture.
    await fileInput(sheet).setInputFiles(SAMPLE_IMAGE)
    await expect(preview.getByText('product.png')).toBeVisible()
    await sheet.getByRole('button', { name: L.save }).click()
    await expect(page.getByText(L.saved).first()).toBeVisible()
    await expect(sheet).toBeHidden()
    sheet = await openEdit(page, 'en', 'prd-gloves-m')
    preview = group(sheet).locator('[data-slot="image-preview"]')
    await expect(preview.getByText('product.png')).toBeVisible()
    await expect(preview.locator('img')).toHaveAttribute('src', /^blob:/)

    // 15: «Remove» → the empty upload again; saving asks for an image.
    await preview.getByRole('button', { name: /^Remove/ }).click()
    await expect(group(sheet).getByText(L.drop)).toBeVisible()
    await sheet.getByRole('button', { name: L.save }).click()
    await expect(group(sheet).getByText(L.required)).toBeVisible()
    expect(errors).toEqual([])
  })
})

test.describe('image group · 768', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 1024, 'tablet project only')
  for (const locale of ['ar', 'en']) {
    test(`Button style below lg (10–12) · ${locale}`, async ({ page }) => {
      const errors = trackErrors(page)
      await page.goto(`/${locale}/stock`)
      const sheet = page.getByRole('dialog', { name: T[locale].newProduct })
      await clickUntil(page.locator('[data-tour="stock-more"]:visible'), page.locator('[data-tour="stock-menu-new-product"]'))
      await page.locator('[data-tour="stock-menu-new-product"]').click()
      await expect(sheet).toBeVisible()
      const g = group(sheet)
      await expect(g.locator('[data-slot="file-upload"][data-variant="button"]')).toBeVisible()
      await expect(g.getByRole('button', { name: T[locale].attach })).toBeVisible()
      await fileInput(sheet).setInputFiles(SAMPLE_IMAGE)
      await expect(g.locator('[data-slot="image-preview"]').getByText('product.png')).toBeVisible()
      expect(errors).toEqual([])
    })
  }
})
