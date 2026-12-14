import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import * as H from '@/lib/domain/help-view'

const require = createRequire(import.meta.url)
const seed = (n) => require(`../../data/seed/${n}.json`)
const articles = seed('articles')
const topics = seed('helpTopics')
const tickets = seed('tickets')
const NOW = '2026-12-10T10:40:00+03:00'

describe('help seed (decision 67)', () => {
  it('topics follow Figma: titles, descriptions, icons, counts', () => {
    expect(topics.map((tp) => [tp.id, tp.icon, tp.articleIds.length])).toEqual([
      ['topic-start', 'info-circle', 6], ['topic-buying', 'shopping-cart', 9], ['topic-receiving', 'truck-fast', 7],
      ['topic-selling', 'shop', 8], ['topic-stock', 'magic-star', 11], ['topic-invoices', 'receipt-2', 8],
    ])
    expect(topics[0].title.ar).toBe('البداية مع نبضي سبلاي')
    expect(topics.every((tp) => tp.description?.ar && tp.description?.en)).toBe(true)
  })
  it('art-034 is fully structured with the syringes example (decision 27)', () => {
    const a = articles.find((x) => x.id === 'art-034')
    expect(a.title.ar).toBe('كيف يحسب المساعد الكمية؟')
    expect(a.steps).toHaveLength(4)
    expect(a.formula.title.ar).toBe('المعادلة')
    expect(a.example.ar).toContain('900 علبة سرنجات 5 مل')
    expect(a.updatedAt).toBe('2026-11-13') // 3 Jumada II 1448
    expect(a.readMinutes).toBe(4)
    // the worked example: (30 + 7) × 20 = 740, 900 − 740 = 160
    expect(900 - (30 + 7) * 20).toBe(160)
  })
  it('related ids resolve to articles', () => {
    const ids = new Set(articles.map((a) => a.id))
    for (const a of articles) for (const r of a.relatedIds ?? []) expect(ids.has(r)).toBe(true)
  })
  it('contact hours are structured', () => {
    expect(seed('helpContact').hours).toEqual({ days: ['sun', 'thu'], from: '08:00', to: '22:00' })
  })
})

describe('chips, FAQ, related', () => {
  it('chips = popular && !top by popularOrder; FAQ by topOrder', () => {
    expect(H.popularChips(articles).map((a) => a.id)).toEqual(['art-017', 'art-031', 'art-043', 'art-002'])
    expect(H.faqArticles(articles).map((a) => a.id)).toEqual(['art-016', 'art-033', 'art-032', 'art-042'])
    expect(H.faqAnswer(articles.find((a) => a.id === 'art-016')).ar).toMatch(/^افتح «الاستلام والمرتجعات»/)
    expect(H.faqArticles(articles).map((a) => a.title.ar)).toEqual([
      'كيف أستلم شحنة وأطابقها مع أمر الشراء؟', 'ليش المساعد يقترح كمية أقل من طلب السوق؟', 'كيف أضيف تشغيلة جديدة بتاريخ انتهائها؟', 'متى يوصلني مبلغ طلب بعته؟',
    ])
  })
  it('related: Figma order for art-034, else the same topic (top first, max 4, never itself)', () => {
    const a = articles.find((x) => x.id === 'art-034')
    expect(H.relatedFor(a, articles).map((r) => r.title.ar)).toEqual([
      'وش معنى أيام التغطية؟', 'كيف أعدّل حدود المساعد؟', 'ليش التشغيلة الأقرب انتهاءً تنعرض أول؟', 'كيف يقترح المساعد سعر العرض؟',
    ])
    const other = articles.find((x) => x.id === 'art-036')
    const rel = H.relatedFor(other, articles)
    expect(rel).toHaveLength(4)
    expect(rel.every((r) => r.topicId === 'topic-stock' && r.id !== 'art-036')).toBe(true)
    expect(rel[0].top).toBe(true)
  })
  it('topic counts', () => {
    expect(H.topicsWithCounts(topics, articles).find((tp) => tp.id === 'topic-stock').count).toBe(11)
  })
})

describe('search (decision 70)', () => {
  it('normalises Arabic', () => {
    expect(H.normaliseArabic('أُضِيفُ  تشغيلةً')).toBe('اضيف تشغيله')
    expect(H.normaliseArabic('إلى مستشفى آمنة')).toBe('الي مستشفي امنه')
    expect(H.normaliseArabic('**Bold** Text')).toBe('bold text')
  })
  it('title hits rank first, all words must match, locale-only', () => {
    const r = H.searchArticles(articles, 'تشغيلة', 'ar')
    expect(r[0].id).toBe('art-031') // title hit
    const titles = r.map((a) => H.normaliseArabic(a.title.ar))
    const firstBody = titles.findIndex((x) => !x.includes('تشغيله'))
    expect(firstBody).toBeGreaterThan(0)
    expect(titles.slice(firstBody).every((x) => !x.includes('تشغيله'))).toBe(true)
    // ta marbuta / alef forms: «اضافه تشغيله» finds «إضافة تشغيلة»
    expect(H.searchArticles(articles, 'اضافه تشغيله', 'ar')[0].id).toBe('art-031')
    expect(H.searchArticles(articles, 'تأمين طبي', 'ar')).toEqual([])
    expect(H.searchArticles(articles, 'syringes', 'ar')).toEqual([])
    expect(H.searchArticles(articles, 'SYRINGES', 'en').map((a) => a.id)).toEqual(['art-034'])
    expect(H.searchArticles(articles, '  ', 'ar')).toHaveLength(articles.length)
  })
  it('searches the structured fields too', () => {
    expect(H.searchArticles(articles, 'مخزون الأمان', 'ar').some((a) => a.id === 'art-034')).toBe(true)
  })
})

describe('tickets', () => {
  it('open count and the rows (open first, newest activity, max 3)', () => {
    expect(H.openTicketCount(tickets)).toBe(1)
    const more = [...tickets, { id: 'TCK-0143', status: 'open', createdAt: '2026-12-10T10:50:00+03:00' }, { id: 'TCK-0100', status: 'resolved', closedAt: '2026-11-01T10:00:00+03:00' }]
    expect(H.ticketRows(more).map((t) => t.id)).toEqual(['TCK-0143', 'TCK-0142', 'TCK-0137'])
  })
  it('lines', () => {
    const [a, b] = tickets
    expect(H.ticketLine(a, NOW)).toEqual({ key: 'lastReply', when: { key: 'hours', values: { n: 2 } } })
    expect(H.ticketLine(b, NOW)).toEqual({ key: 'closed', when: { key: 'yesterday', values: {} } })
    expect(H.ticketLine({ status: 'open', createdAt: '2026-12-10T10:20:00+03:00' }, NOW)).toEqual({ key: 'opened_proposed', when: { key: 'minutes_proposed', values: { n: 20 } } })
    expect(H.ticketLine({ status: 'open', createdAt: NOW }, NOW).when.key).toBe('justNow_proposed')
    expect(H.relativeWhen('2026-12-01T10:00:00+03:00', NOW)).toEqual({ key: 'date_proposed', values: { at: '2026-12-01' } })
  })
  it('subject from the description (60 chars, word boundary)', () => {
    expect(H.ticketSubject('  شحنة   ناقصة  ')).toBe('شحنة ناقصة')
    const long = 'وصلتنا شحنة أمر الشراء ناقصة 2 كرتون شاش معقّم، وأبي أعرف كيف أسجّل النقص في النظام بسرعة'
    const s = H.ticketSubject(long)
    expect(s.endsWith('…')).toBe(true)
    expect(s.length).toBeLessThanOrEqual(61)
    expect(long.startsWith(s.slice(0, -1))).toBe(true)
  })
  it('order refs', () => {
    expect(H.parseOrderRef(' po-1448-116 ')).toEqual({ type: 'purchaseOrder', id: 'PO-1448-116' })
    expect(H.parseOrderRef('SO-1448-074')).toEqual({ type: 'salesOrder', id: 'SO-1448-074' })
    expect(H.parseOrderRef('rfq-1448-058')).toEqual({ type: 'rfq', id: 'RFQ-1448-058' })
    expect(H.parseOrderRef('nv-123').type).toBe('invoice')
    expect(H.parseOrderRef('')).toBeNull()
  })
  it('validation', () => {
    const ok = { topicId: 'topic-receiving', description: 'الشحنة وصلت ناقصة', channels: ['whatsapp', 'email', 'whatsapp'] }
    const topicIds = topics.map((tp) => tp.id)
    expect(H.validateTicket(ok, { topicIds }).value).toMatchObject({ channels: ['whatsapp', 'email'], attachments: [], orderRef: null })
    expect(H.validateTicket({ ...ok, topicId: 'other' }, { topicIds }).value.topicId).toBe('other')
    expect(H.validateTicket({ ...ok, topicId: 'nope' }, { topicIds }).error).toBe('topicNotFound')
    expect(H.validateTicket({ ...ok, description: 'قصير' }, { topicIds }).error).toBe('descriptionInvalid')
    expect(H.validateTicket({ ...ok, channels: [] }, { topicIds }).error).toBe('channelsInvalid')
    expect(H.validateTicket({ ...ok, channels: ['print'] }, { topicIds }).error).toBe('channelsInvalid')
    const f = (n, size = 10) => Array.from({ length: n }, (_, i) => ({ name: `f${i}.png`, size }))
    expect(H.validateTicket({ ...ok, attachments: f(3) }, { topicIds }).value.attachments).toHaveLength(3)
    expect(H.validateTicket({ ...ok, attachments: f(4) }, { topicIds }).error).toBe('attachmentInvalid')
    expect(H.validateTicket({ ...ok, attachments: f(1, 6 * 1024 * 1024) }, { topicIds }).error).toBe('attachmentInvalid')
  })
  it('contact hours and numbers', () => {
    expect(H.contactHours({ days: ['sun', 'thu'], from: '08:00', to: '22:00' }, 'ar')).toEqual({ fromDay: 'sun', toDay: 'thu', from: '8 الصبح', to: '10 الليل' })
    expect(H.contactHours({ days: ['sun', 'thu'], from: '08:00', to: '22:00' }, 'en')).toMatchObject({ from: '8 AM', to: '10 PM' })
    expect(H.waNumber('053 000 0210')).toBe('966530000210')
    expect(H.telNumber('920 000 000')).toBe('920000000')
  })
  it('paragraphs with bold', () => {
    expect(H.paragraphs('a **b** c')).toEqual([[{ text: 'a ', bold: false }, { text: 'b', bold: true }, { text: ' c', bold: false }]])
  })
})
