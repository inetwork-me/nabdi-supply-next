// Settings (Wave 6, map §2): the five sections route through the nav (card ≥1024, "Section" Select below), the seed
// values show, the overlays live in the URL, the states preview, and the writes (company, branch modules, add branch,
// invite user, resend, change role, payment, thresholds) store real data. Writes run in the desktop project only,
// serial, from the seed, and reset the demo data before and after. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })

const SECTIONS = [
  { key: 'company', ar: 'بيانات المنشأة', en: 'Company' },
  { key: 'branches', ar: 'الفروع', en: 'Branches' },
  { key: 'users', ar: 'المستخدمون والصلاحيات', en: 'Users & roles' },
  { key: 'payment', ar: 'الدفع والضريبة', en: 'Payment & VAT' },
  { key: 'assistant', ar: 'حدود المساعد الذكي', en: 'Assistant thresholds' },
]
const TITLE = { ar: 'الإعدادات', en: 'Settings' }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const urlRe = (locale, path) => new RegExp(`/${locale}${esc(path)}/?(?:[?#].*)?$`)
const loose = (s) => new RegExp(esc(s).replace(/ /g, '\\s*[\\u2066-\\u2069\\u200e]*\\s*'))
const isDesktop = (page) => (page.viewportSize()?.width ?? 0) >= 1024

async function resetData(request) {
  await request.post('/api/dev/reset', { headers: { 'x-dev-reset': '1' } })
}

/** Click until `target` shows: the first click can land before hydration on a cold dev compile. */
async function clickUntil(trigger, target) {
  await expect(async () => {
    if (!(await target.isVisible())) await trigger.click({ timeout: 5_000 })
    await expect(target).toBeVisible({ timeout: 5_000 })
  }).toPass({ timeout: 40_000 })
}

/** Fill until the value sticks: a fill before hydration is replaced by the server value on a cold dev compile. */
async function fillHydrated(input, value) {
  await expect(async () => {
    await input.fill(value)
    await expect(input).toHaveValue(value, { timeout: 2_000 })
    await input.page().waitForTimeout(300)
    await expect(input).toHaveValue(value, { timeout: 500 })
  }).toPass({ timeout: 40_000 })
}

test.describe.configure({ timeout: 180_000 })

for (const locale of ['ar', 'en']) {
  test(`sections route through the nav · ${locale}`, async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto(`/${locale}/settings/company`)
    await expect(page.getByRole('heading', { level: 1, name: TITLE[locale], exact: true })).toBeVisible()
    for (const s of [...SECTIONS.slice(1), SECTIONS[0]]) {
      if (isDesktop(page)) {
        await page.getByRole('navigation', { name: locale === 'ar' ? 'القسم' : 'Section' }).getByRole('link', { name: s[locale], exact: true }).click()
      } else {
        const select = page.getByRole('combobox', { name: locale === 'ar' ? 'القسم' : 'Section' })
        await clickUntil(select, page.getByRole('option', { name: s[locale], exact: true }))
        await page.getByRole('option', { name: s[locale], exact: true }).click()
      }
      await expect(page).toHaveURL(urlRe(locale, `/settings/${s.key}`))
      await expect(page.getByRole('navigation', { name: 'breadcrumb' }).locator('[aria-current="page"]')).toHaveText(s[locale])
    }
    expect(errors).toEqual([])
  })
}

test('company + payment + assistant show the stored values (AR)', async ({ page }) => {
  await page.goto('/ar/settings/company')
  await expect(page.getByRole('heading', { name: 'هوية المنشأة' })).toBeVisible()
  await expect(page.getByLabel('اسم المنشأة')).toHaveValue('صيدلية الريحان الطبية')
  await expect(page.getByLabel('السجل التجاري')).toHaveValue('1000000001')
  await expect(page.getByText('على نبضي من 1446 · 3 فروع')).toBeVisible()
  await expect(page.getByText('حي النخيل، الرياض 12382')).toBeVisible()
  await expect(page.getByRole('switch', { name: 'اطبع الشعار على الفواتير وأوامر الشراء' })).toBeChecked()
  await page.goto('/ar/settings/payment')
  await expect(page.getByLabel('الآيبان')).toHaveValue('SA00 0000 0000 0000 0000 0001')
  await expect(page.getByLabel('رقم الفاتورة الجاية')).toHaveValue('0320')
  await expect(page.getByRole('switch', { name: 'أسعاري المعروضة تشمل الضريبة' })).not.toBeChecked()
  await expect(page.getByText('آجل 30 يوم للمشترين الموثوقين')).toBeVisible()
  await page.goto('/ar/settings/assistant')
  await expect(page.getByLabel('أيام التغطية المستهدفة')).toHaveValue('30')
  await expect(page.getByLabel('اعتمد أوامر الشراء تلقائيًا تحت')).toHaveValue('20,000')
})

test('branches table + modules card (EN)', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/en/settings/branches')
  await expect(page.getByRole('heading', { name: 'Al Malaz modules' })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Selling on Nabdi' })).not.toBeChecked()
  await expect(page.getByRole('switch', { name: 'Marketplace and buying' })).toBeChecked()
  if (isDesktop(page)) {
    const table = page.getByRole('table')
    await expect(table).toContainText('Selling on Nabdi off')
    await expect(table).toContainText('9 of 11 modules')
    await expect(table).toContainText('Buying only')
    await table.getByRole('row', { name: /Al Olaya/ }).click()
    await expect(page).toHaveURL(/branch=br-olaya/)
    await expect(page.getByRole('heading', { name: 'Al Olaya modules' })).toBeVisible()
    await page.getByRole('button', { name: 'More options · Al Nakheel' }).click()
    await page.getByRole('menuitem', { name: 'Branch modules' }).click()
    await expect(page.getByRole('heading', { name: 'Al Nakheel modules' })).toBeVisible()
  }
  await clickUntil(page.getByRole('button', { name: 'Add branch' }).first(), page.getByRole('dialog', { name: 'Add branch' }))
  await expect(page).toHaveURL(/sheet=branch/)
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(page).not.toHaveURL(/sheet=branch/)
  expect(errors).toEqual([])
})

test('users: pages, statuses, roles card, invite sheet opens from the URL (AR)', async ({ page }) => {
  await page.goto('/ar/settings/users')
  await expect(page.getByText('12 مستخدم في 3 فروع')).toBeVisible()
  await expect(page.getByText('الدعوة معلّقة').first()).toBeVisible()
  await expect(page.getByText('ما دخل للحين').first()).toBeVisible()
  await expect(page.getByText(loose('طلبات تسعير وأوامر شراء حتى 20,000 ر.س · 3 مستخدمين'))).toBeVisible()
  if (isDesktop(page)) {
    await expect(page.getByText('عرض 1 إلى 4 من 12 مستخدم')).toBeVisible()
    await page.getByRole('link', { name: /صفحة 2|^2$/ }).first().click()
    await expect(page).toHaveURL(/page=2/)
  }
  await page.goto('/ar/settings/users?invite=1')
  const sheet = page.getByRole('dialog', { name: 'ادعُ مستخدم' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByText('وين نرسل الدعوة؟')).toBeVisible()
})

test('states preview: loading, error, no access (EN)', async ({ page }) => {
  await page.goto('/en/settings/company?state=error')
  await expect(page.getByText('We couldn’t load the settings')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await page.goto('/en/settings/payment?state=noaccess')
  await expect(page.getByText('Settings are for admins only')).toBeVisible()
  await page.goto('/en/settings/assistant?state=loading')
  await expect(page.getByRole('status')).toContainText('Loading settings…')
})

test.describe('writes (desktop, serial, from the seed)', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })
  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)')
  })
  test.afterAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })

  test('company: field error, then save', async ({ page }) => {
    await page.goto('/en/settings/company', { waitUntil: 'networkidle' })
    const cr = page.getByLabel('Commercial registration')
    await fillHydrated(cr, '123')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('The commercial registration must be 10 digits').first()).toBeVisible()
    await expect(cr).toHaveValue('123') // the draft survives a failed save
    await cr.fill('1010563278')
    await page.getByLabel('Business name').fill('Al Rayhan Pharmacy')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('Settings saved')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Commercial registration')).toHaveValue('1010563278')
    // the new name shows in the page and in the sidebar tile (review M4)
    await expect(page.locator('#main').getByText('Al Rayhan Pharmacy', { exact: true })).toBeVisible()
    await expect(page.getByRole('complementary').getByText('Al Rayhan Pharmacy', { exact: true }).first()).toBeVisible()
  })

  test('branch modules: switch saves at once and updates the row', async ({ page }) => {
    await page.goto('/ar/settings/branches', { waitUntil: 'networkidle' })
    const selling = page.getByRole('switch', { name: 'البيع على نبضي' })
    await expect(selling).not.toBeChecked()
    await selling.click()
    await expect(page.getByText('انحفظت الإعدادات')).toBeVisible()
    await expect(page.getByRole('table')).not.toContainText('البيع على نبضي موقّف')
    await expect(selling).toBeChecked()
  })

  test('add branch', async ({ page }) => {
    await page.goto('/en/settings/branches?sheet=branch', { waitUntil: 'networkidle' })
    const sheet = page.getByRole('dialog', { name: 'Add branch' })
    await sheet.getByLabel('Branch name (Arabic)').fill('فرع الروضة')
    await sheet.getByLabel('Branch name (English)').fill('Al Rawdah')
    await sheet.getByLabel('District').fill('Al Rawdah')
    await sheet.getByRole('button', { name: 'Add branch' }).click()
    await expect(page.getByText('Al Rawdah added, with every module on.')).toBeVisible()
    await expect(page).toHaveURL(/branch=br-al-rawdah/)
    await expect(page.getByRole('table')).toContainText('Al Rawdah')
  })

  test('invite a user, resend, change role', async ({ page }) => {
    await page.goto('/ar/settings/users', { waitUntil: 'networkidle' })
    await clickUntil(page.getByRole('button', { name: 'ادعُ مستخدم' }).first(), page.getByRole('dialog', { name: 'ادعُ مستخدم' }))
    const sheet = page.getByRole('dialog', { name: 'ادعُ مستخدم' })
    await sheet.getByRole('textbox', { name: 'الاسم', exact: true }).fill('لمى الشهري')
    await sheet.getByRole('textbox', { name: 'الجوال', exact: true }).fill('56 123 7788')
    await sheet.getByRole('textbox', { name: 'الإيميل', exact: true }).fill('lama@alrayhan-pharma.sa')
    await sheet.getByRole('combobox', { name: 'الفرع' }).click()
    await page.getByRole('option', { name: 'فرع العليا' }).click()
    await sheet.getByRole('combobox', { name: 'الدور' }).click()
    await page.getByRole('option', { name: 'مسؤول مشتريات' }).click()
    await expect(sheet.getByText(loose('مسؤول المشتريات يطلب أسعار ويصدر أوامر شراء حتى 20,000 ر.س. الرابط صالح 7 أيام.'))).toBeVisible()
    await sheet.getByRole('button', { name: 'أرسل الدعوة' }).click()
    await expect(page.getByText('انرسلت الدعوة', { exact: true })).toBeVisible()
    await expect(page.getByText('وصلت للمى الشهري على واتساب والإيميل.')).toBeVisible()
    await expect(page.getByText('13 مستخدم في 4 فروع')).toBeVisible() // 4: the branch added above

    await page.getByRole('button', { name: 'خيارات أكثر · ماجد الحربي' }).click()
    await page.getByRole('menuitem', { name: 'أرسل الدعوة مرة ثانية' }).click()
    await expect(page.getByText('انرسلت الدعوة مرة ثانية')).toBeVisible()

    await page.getByRole('button', { name: 'خيارات أكثر · سعد الدوسري' }).click()
    await page.getByRole('menuitem', { name: 'غيّر الدور' }).click()
    const dialog = page.getByRole('dialog', { name: 'غيّر الدور' })
    await dialog.getByRole('combobox', { name: 'الدور' }).click()
    await page.getByRole('option', { name: 'محاسب' }).click()
    await dialog.getByRole('button', { name: 'احفظ الدور' }).click()
    await expect(page.getByText('سعد الدوسري صار محاسب.')).toBeVisible()
  })

  test('payment: no method → error; save IBAN', async ({ page }) => {
    await page.goto('/en/settings/payment', { waitUntil: 'networkidle' })
    for (const name of ['Bank transfer', 'mada or credit card', /30-day terms/]) await page.getByRole('switch', { name }).click()
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('Pick at least one payment method').first()).toBeVisible()
    await page.getByRole('switch', { name: 'Bank transfer' }).click()
    await page.getByLabel('IBAN').fill('SA44 8000 0123 4567 8901 2345')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('Settings saved')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('IBAN')).toHaveValue('SA44 8000 0123 4567 8901 2345')
    await expect(page.getByRole('switch', { name: 'mada or credit card' })).not.toBeChecked()
  })

  test('thresholds: out of range on the field, then the designed toast', async ({ page }) => {
    await page.goto('/ar/settings/assistant', { waitUntil: 'networkidle' })
    await page.getByLabel('أيام التغطية المستهدفة').fill('500')
    await page.getByRole('button', { name: 'احفظ التغييرات' }).click()
    await expect(page.getByText('الرقم هذا برا الحدود المسموحة').first()).toBeVisible()
    await page.getByLabel('أيام التغطية المستهدفة').fill('45')
    await page.getByLabel('اعتمد أوامر الشراء تلقائيًا تحت').fill('25,000')
    await page.getByRole('button', { name: 'احفظ التغييرات' }).click()
    await expect(page.getByText('حد الاعتماد التلقائي ما يصير أعلى من حد مسؤول المشتريات').first()).toBeVisible()
    await page.getByLabel('اعتمد أوامر الشراء تلقائيًا تحت').fill('15,000')
    await page.getByRole('button', { name: 'احفظ التغييرات' }).click()
    await expect(page.getByText('المساعد بيحسب توصياته الجاية بالحدود الجديدة.')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('أيام التغطية المستهدفة')).toHaveValue('45')
    await expect(page.getByLabel('اعتمد أوامر الشراء تلقائيًا تحت')).toHaveValue('15,000')
  })
})
