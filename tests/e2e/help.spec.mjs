// Help (Wave 6, map §4): the help centre from the seed, search / no results, topics and «شوف كل الأسئلة», the article
// page (art-034: steps, formula, syringes example, related), links and buttons, and the writes (feedback upsert, the
// ticket sheet → TCK-0143 toast, prefill from ?ticket=1&order=). Reads run on desktop + tablet; writes run serial on
// desktop only and reset the demo data before and after. Selectors use roles + accessible names.
import { test, expect as baseExpect } from '@playwright/test'
import { trackErrors } from './helpers.mjs'

const expect = baseExpect.configure({ timeout: 20_000 })
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** Text with ids that may be wrapped in LTR isolate marks. */
const loose = (s) => new RegExp(esc(s).replace(/ /g, '\\s*[\\u2066-\\u2069\\u200e]*\\s*').replace(/TCK-/g, '[\\u2066-\\u2069]*TCK-'))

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

test.describe.configure({ timeout: 180_000 })

test('help centre from the seed · ar', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/ar/help')
  await expect(page.getByRole('heading', { level: 1, name: 'المساعدة', exact: true })).toBeVisible()
  await expect(page.getByText('أجوبة سريعة، وشروحات خطوة بخطوة، وفريق نبضي جاهز يساعدك.').filter({ visible: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'وش تبي تعرف؟' })).toBeVisible()
  for (const chip of ['استلام شحنة', 'إضافة تشغيلة', 'فاتورة متأخرة', 'إضافة مستخدم']) await expect(page.getByRole('button', { name: chip, exact: true })).toBeVisible()
  // topics: 6 cards with counts
  for (const [title, count] of [['البداية مع نبضي سبلاي', '6 مقالات'], ['المخزون والمساعد الذكي', '11 مقالة'], ['الفواتير والمدفوعات', '8 مقالات']]) {
    await expect(page.getByRole('link', { name: new RegExp(`${esc(title)}.*${esc(count)}`) })).toBeVisible()
  }
  // FAQ: first open, with its lead
  await expect(page.getByRole('button', { name: 'كيف أستلم شحنة وأطابقها مع أمر الشراء؟' })).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText(/^افتح «الاستلام والمرتجعات»، اختر الشحنة/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'متى يوصلني مبلغ طلب بعته؟' })).toHaveAttribute('aria-expanded', 'false')
  // contact + tickets
  await expect(page.getByText('من الأحد إلى الخميس، من 8 الصبح إلى 10 الليل')).toBeVisible()
  await expect(page.getByRole('link', { name: /راسلنا/ })).toHaveAttribute('href', 'https://wa.me/966530000210')
  await expect(page.getByRole('link', { name: /اتصل/ })).toHaveAttribute('href', 'tel:920000000')
  await expect(page.getByRole('link', { name: /أرسل/ })).toHaveAttribute('href', 'mailto:support@nabdi-supply.example')
  await expect(page.getByText('تذكرة مفتوحة وحدة')).toBeVisible()
  await expect(page.getByText(loose('TCK-0142 · آخر رد قبل ساعتين'))).toBeVisible()
  await expect(page.getByText(loose('TCK-0137 · انقفلت أمس'))).toBeVisible()
  await expect(page.getByText('قيد المعالجة', { exact: true })).toBeVisible()
  await expect(page.getByText('انحلّت', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('help centre · en copy', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/en/help')
  await expect(page.getByRole('heading', { level: 1, name: 'Help', exact: true })).toBeVisible()
  await expect(page.getByText('Sunday to Thursday, 8 AM to 10 PM')).toBeVisible()
  await expect(page.getByText('1 open ticket')).toBeVisible()
  await expect(page.getByText(loose('TCK-0142 · last reply 2 hours ago'))).toBeVisible()
  await expect(page.getByRole('link', { name: /Stock and the smart assistant.*11 articles/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('search: hits, no results, clear', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/ar/help')
  const box = page.getByRole('searchbox', { name: 'دوّر في المساعدة' })
  await expect(async () => {
    await box.fill('اضافه تشغيله')
    await box.press('Enter')
    await expect(page).toHaveURL(/q=/, { timeout: 5_000 })
  }).toPass({ timeout: 40_000 })
  await expect(page.getByRole('heading', { name: /لـ «اضافه تشغيله»/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /^إضافة تشغيلة/ }).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'تصفّح حسب الموضوع' })).toHaveCount(0)
  await page.goto(`/ar/help?q=${encodeURIComponent('تأمين طبي')}`)
  await expect(page.getByText('ما لقينا نتايج لـ «تأمين طبي»')).toBeVisible()
  await expect(page.getByRole('searchbox', { name: 'دوّر في المساعدة' })).toHaveValue('تأمين طبي')
  await expect(page.getByRole('heading', { name: 'كلّم فريق نبضي' })).toHaveCount(0)
  // No results → ticket sheet
  await clickUntil(page.getByRole('button', { name: 'افتح تذكرة دعم' }), page.getByRole('dialog', { name: 'افتح تذكرة دعم' }))
  await expect(page).toHaveURL(/ticket=1/)
  await page.getByRole('button', { name: 'إلغاء' }).click()
  await expect(page).not.toHaveURL(/ticket=1/)
  await page.getByRole('button', { name: 'امسح البحث' }).click()
  await expect(page).toHaveURL(/\/ar\/help$/)
  expect(errors).toEqual([])
})

test('every link and chip on the help centre', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/en/help')
  await clickUntil(page.getByRole('button', { name: 'Receiving a shipment', exact: true }), page.getByRole('heading', { level: 1, name: 'Receiving a shipment' }))
  await expect(page).toHaveURL(/\/en\/help\/articles\/art-017$/)
  await page.goto('/en/help')
  await page.getByRole('link', { name: /Receiving and returns.*7 articles/ }).click()
  await expect(page).toHaveURL(/\/en\/help\/topics\/topic-receiving$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Receiving and returns' })).toBeVisible()
  await page.getByRole('link', { name: /Short shipments/ }).click()
  await expect(page).toHaveURL(/art-020$/)
  await page.goto('/en/help')
  await page.getByRole('link', { name: 'Read the full article' }).click()
  await expect(page).toHaveURL(/art-016$/)
  await page.goto('/en/help')
  await page.getByRole('link', { name: 'See all questions' }).click()
  await expect(page).toHaveURL(/\/en\/help\/topics\/all$/)
  await expect(page.getByRole('heading', { level: 1, name: 'All articles' })).toBeVisible()
  await expect(page.locator('[data-topic]')).toHaveCount(6)
  // the header and contact buttons open the sheet
  await page.goto('/en/help')
  const sheet = page.getByRole('dialog', { name: 'Open a support ticket' })
  await clickUntil(page.getByRole('button', { name: 'Open a support ticket' }), sheet)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(sheet).toBeHidden()
  expect(errors).toEqual([])
})

test('article art-034 · ar', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/ar/help/articles/art-034')
  await expect(page.getByRole('heading', { level: 1, name: 'كيف يحسب المساعد الكمية؟' })).toBeVisible()
  await expect(page.getByText('آخر تحديث 3 جمادى الآخرة 1448 · تقرأها في 4 دقايق').filter({ visible: true })).toBeVisible()
  const crumbs = page.getByRole('navigation', { name: 'breadcrumb' })
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText('المخزون والمساعد الذكي')
  await expect(page.getByRole('heading', { name: 'الخطوات اللي يمشي عليها' })).toBeVisible()
  await expect(page.locator('[data-article] ol > li')).toHaveCount(4)
  await expect(page.getByText('الفائض = المخزون − (أيام التغطية × متوسط البيع اليومي) − مخزون الأمان')).toBeVisible()
  await expect(page.getByText(/^عندك 900 علبة سرنجات 5 مل وتبيع 20 علبة باليوم/)).toBeVisible()
  for (const r of ['وش معنى أيام التغطية؟', 'كيف أعدّل حدود المساعد؟', 'ليش التشغيلة الأقرب انتهاءً تنعرض أول؟', 'كيف يقترح المساعد سعر العرض؟']) {
    await expect(page.getByRole('link', { name: r })).toBeVisible()
  }
  await page.getByRole('link', { name: 'وش معنى أيام التغطية؟' }).click()
  await expect(page).toHaveURL(/art-039$/)
  await page.goto('/ar/help/articles/art-034')
  // Help Bar → sheet with the article's topic
  const sheet = page.getByRole('dialog', { name: 'افتح تذكرة دعم' })
  await clickUntil(page.getByRole('button', { name: /ما لقيت جوابك؟/ }), sheet)
  await expect(page).toHaveURL(/topic=topic-stock/)
  await expect(sheet.getByRole('combobox', { name: 'الموضوع' })).toContainText('المخزون والمساعد الذكي')
  expect(errors).toEqual([])
})

test('unknown article and topic', async ({ page }) => {
  await page.goto('/en/help/articles/art-999')
  await expect(page.getByText('This article doesn’t exist')).toBeVisible()
  await page.getByRole('link', { name: 'Back to Help' }).click()
  await expect(page).toHaveURL(/\/en\/help$/)
  await page.goto('/en/help/topics/nope')
  await expect(page.getByText('This article doesn’t exist')).toBeVisible()
})

test.describe('writes', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop', 'writes run once (desktop project)')
  })
  test.afterAll(async ({ request }, info) => {
    if (info.project.name === 'desktop') await resetData(request)
  })

  test('feedback: yes, then no (one vote, upsert) → thanks + open a ticket', async ({ page, request }) => {
    const errors = trackErrors(page)
    await page.goto('/ar/help/articles/art-034')
    await clickUntil(page.getByRole('button', { name: 'إيه، أفادتني' }), page.getByText('شكرًا، وصلنا رأيك'))
    await page.reload()
    await clickUntil(page.getByRole('button', { name: 'لا', exact: true }), page.getByText('شكرًا، وصلنا رأيك'))
    const rows = await (await request.get('/api/articleFeedback')).json()
    const list = Array.isArray(rows) ? rows : (rows.rows ?? rows.data ?? [])
    expect(list.filter((r) => r.articleId === 'art-034')).toHaveLength(1)
    expect(list.find((r) => r.articleId === 'art-034').helpful).toBe(false)
    await page.getByRole('button', { name: 'تبي تكلمنا؟ افتح تذكرة' }).click()
    await expect(page.getByRole('dialog', { name: 'افتح تذكرة دعم' })).toBeVisible()
    await expect(page).toHaveURL(/ticket=1&topic=topic-stock/)
    expect(errors).toEqual([])
  })

  test('ticket: validation, bad order number, then TCK-0143 by WhatsApp and email', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/ar/help?ticket=1&order=PO-1448-0212')
    const sheet = page.getByRole('dialog', { name: 'افتح تذكرة دعم' })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByLabel('رقم الطلب')).toHaveValue('PO-1448-0212')
    await expect(sheet.getByRole('checkbox', { name: /واتساب/ })).toBeChecked()
    await expect(sheet.getByRole('checkbox', { name: /رسالة SMS/ })).not.toBeChecked()
    await expect(sheet.getByRole('checkbox', { name: /الإيميل/ })).toBeChecked()
    await sheet.getByRole('button', { name: 'أرسل التذكرة' }).click()
    await expect(sheet.getByText('اختر الموضوع').last()).toBeVisible()
    await expect(sheet.getByText('اكتب المشكلة بـ 10 حروف على الأقل')).toBeVisible()
    await sheet.getByRole('combobox', { name: 'الموضوع' }).click()
    await page.getByRole('option', { name: 'الاستلام والمرتجعات' }).click()
    await sheet.getByLabel('وش المشكلة؟').fill('وصلتنا شحنة أمر الشراء ناقصة 2 كرتون شاش معقّم، وأبي أعرف كيف أسجّل النقص.')
    await sheet.getByRole('button', { name: 'أرسل التذكرة' }).click()
    await expect(sheet.getByText('ما لقينا طلب بهالرقم')).toBeVisible()
    await sheet.getByLabel('رقم الطلب').fill('po-1448-116')
    await sheet.getByRole('button', { name: 'أرسل التذكرة' }).click()
    await expect(page.getByText(loose('انرسلت التذكرة TCK-0143'))).toBeVisible()
    await expect(page.getByText('بنرد عليك على واتساب والإيميل خلال ساعتين.')).toBeVisible()
    await expect(sheet).toBeHidden()
    await expect(page).not.toHaveURL(/ticket=1|order=/)
    // the new ticket heads My tickets
    await expect(page.getByText('تذكرتين مفتوحة')).toBeVisible()
    await expect(page.locator('[data-ticket]').first()).toHaveAttribute('data-ticket', 'TCK-0143')
    await expect(page.getByText(loose('TCK-0143 · انفتحت الحين'))).toBeVisible()
    await expect(page.getByText('مفتوحة', { exact: true })).toBeVisible()
    // the 404 orderRefInvalid answer is expected
    expect(errors.filter((e) => !/status of 404/.test(e))).toEqual([])
  })
})
