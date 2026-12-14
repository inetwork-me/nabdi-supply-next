// Help (Wave 6, map §4): pure helpers for the help centre, the article page, search (decision 70) and tickets
// (decision 66). No IO here; src/lib/server/help.js reads the store and calls these.
import { formatClockWords } from '@/lib/format'
import { normalize } from '@/lib/domain/stock-views'

export const TICKET_CHANNELS = ['whatsapp', 'sms', 'email']
export const MAX_FILES = 3
export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const DESCRIPTION_MIN = 10
export const DESCRIPTION_MAX = 2000
export const SUBJECT_MAX = 60
export const TICKET_ROWS = 3
export const RELATED_MAX = 4

const textOf = (v, locale) => (v == null ? '' : typeof v === 'string' ? v : (v[locale] ?? v.ar ?? v.en ?? ''))

/**
 * Arabic-forgiving search key: lower case, tashkeel and tatweel removed, أ/إ/آ → ا, ى → ي (stock-views `normalize`),
 * plus ة → ه and ؤ/ئ kept as typed. Markdown-lite `**` is dropped.
 */
export function normaliseArabic(s) {
  return normalize(String(s ?? '').replace(/\*\*/g, '').replace(/[ٰ]/g, '')).replace(/ة/g, 'ه').replace(/\s+/g, ' ')
}

/** Everything an article says in one locale (title excluded): body, lead, steps, formula, example. */
export function articleText(a, locale) {
  const parts = [a.lead, a.stepsTitle, ...(a.steps ?? []), a.formula?.title, a.formula?.body, a.example, a.body]
  return [...new Set(parts.map((p) => textOf(p, locale)).filter(Boolean))].join(' ')
}

/**
 * Search (decision 70): every word of q in the title or the text of the current locale, after normalising.
 * Title hits (all words in the title) rank above body hits; ties keep the seed order. Empty q → every article.
 */
export function searchArticles(articles = [], q = '', locale = 'ar') {
  const words = normaliseArabic(q).split(' ').filter(Boolean)
  if (!words.length) return [...articles]
  const hits = []
  articles.forEach((a, i) => {
    const title = normaliseArabic(textOf(a.title, locale))
    const all = `${title} \u0001 ${normaliseArabic(articleText(a, locale))}`
    if (!words.every((w) => all.includes(w))) return
    hits.push({ a, i, rank: words.every((w) => title.includes(w)) ? 0 : 1 })
  })
  return hits.sort((x, y) => x.rank - y.rank || x.i - y.i).map((h) => h.a)
}

const byOrder = (key) => (a, b) => (a[key] ?? 99) - (b[key] ?? 99)

/** Search-card chips: popular articles that aren't in the FAQ, by popularOrder (map §4.1). */
export const popularChips = (articles = []) => articles.filter((a) => a.popular && !a.top).sort(byOrder('popularOrder'))

/** FAQ items: `top` articles by topOrder (map §4.3). */
export const faqArticles = (articles = []) => articles.filter((a) => a.top).sort(byOrder('topOrder'))

/** The short answer for an FAQ item: the lead, else the body. */
export const faqAnswer = (a) => a.lead ?? a.body

/** Related articles: relatedIds in order, else the same topic (top first), never itself, at most 4. */
export function relatedFor(article, articles = []) {
  if (!article) return []
  const byId = new Map(articles.map((a) => [a.id, a]))
  const listed = (article.relatedIds ?? []).map((id) => byId.get(id)).filter((a) => a && a.id !== article.id)
  if (listed.length) return listed.slice(0, RELATED_MAX)
  return articles
    .filter((a) => a.topicId === article.topicId && a.id !== article.id)
    .sort((a, b) => Number(!!b.top) - Number(!!a.top))
    .slice(0, RELATED_MAX)
}

/** Topics with their article count (map §4.2). */
export const topicsWithCounts = (topics = [], articles = []) =>
  topics.map((tp) => ({ ...tp, count: tp.articleIds?.length ?? articles.filter((a) => a.topicId === tp.id).length }))

/** Body text → paragraphs of segments [{text, bold}] (markdown-lite `**bold**`, blank line = new paragraph). */
export function paragraphs(text) {
  return String(text ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => p.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((s) => (s.startsWith('**') && s.endsWith('**') ? { text: s.slice(2, -2), bold: true } : { text: s, bold: false })))
}

// ── tickets ────────────────────────────────────────────────────────────────────

export const isOpenTicket = (t) => t?.status !== 'resolved'

export const openTicketCount = (tickets = []) => tickets.filter(isOpenTicket).length

/** Last activity of a ticket: closed → reply → opened. */
export const lastActivity = (t) => t.closedAt ?? t.lastReplyAt ?? t.createdAt ?? ''

/** My tickets card: open / in-progress first, then the newest activity, at most 3 (map §4.4). */
export function ticketRows(tickets = [], max = TICKET_ROWS) {
  return [...tickets]
    .sort((a, b) => Number(isOpenTicket(b)) - Number(isOpenTicket(a)) || String(lastActivity(b)).localeCompare(String(lastActivity(a))))
    .slice(0, max)
}

/** Relative "when" → {key, values} for help.tickets.when.* (minutes / hours / yesterday / date). */
export function relativeWhen(at, now) {
  if (!at) return { key: 'date_proposed', values: { at: '' } }
  const day = String(at).slice(0, 10)
  const today = String(now).slice(0, 10)
  if (day === today) {
    const mins = Math.floor((Date.parse(now) - Date.parse(at)) / 60000)
    if (mins < 1) return { key: 'justNow_proposed', values: {} }
    if (mins < 60) return { key: 'minutes_proposed', values: { n: mins } }
    return { key: 'hours', values: { n: Math.floor(mins / 60) } }
  }
  const y = new Date(`${today}T12:00:00Z`)
  y.setUTCDate(y.getUTCDate() - 1)
  if (day === y.toISOString().slice(0, 10)) return { key: 'yesterday', values: {} }
  return { key: 'date_proposed', values: { at: day } }
}

/** «TCK-0142 · آخر رد قبل ساعتين»: {key: 'closed'|'lastReply'|'opened_proposed', when}. */
export function ticketLine(t, now) {
  if (t.status === 'resolved') return { key: 'closed', when: relativeWhen(t.closedAt ?? t.lastReplyAt ?? t.createdAt, now) }
  if (t.lastReplyAt) return { key: 'lastReply', when: relativeWhen(t.lastReplyAt, now) }
  return { key: 'opened_proposed', when: relativeWhen(t.createdAt, now) }
}

/** Status → badge key and DS variant. */
export const TICKET_STATUS = {
  open: { key: 'open_proposed', variant: 'info' },
  'in-progress': { key: 'in-progress', variant: 'warning' },
  resolved: { key: 'resolved', variant: 'success' },
}

/** Subject from the description: the first 60 characters, cut at a word boundary (Q22). */
export function ticketSubject(description) {
  const s = String(description ?? '').replace(/\s+/g, ' ').trim()
  if (s.length <= SUBJECT_MAX) return s
  const cut = s.slice(0, SUBJECT_MAX)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > 20 ? cut.slice(0, sp) : cut).replace(/[\s،,.؛;:]+$/, '')}…`
}

/**
 * Order number → candidate {type, id} (map §4.X): PO- / SO- / RFQ- / INV- by prefix, anything else is looked up in
 * the invoices (provider invoices such as NV-…, WH-INV-…). '' → null. The server checks that it exists.
 */
export function parseOrderRef(input) {
  const id = String(input ?? '').trim().toUpperCase()
  if (!id) return null
  if (id.startsWith('PO-')) return { type: 'purchaseOrder', id }
  if (id.startsWith('SO-')) return { type: 'salesOrder', id }
  if (id.startsWith('RFQ-')) return { type: 'rfq', id }
  return { type: 'invoice', id }
}

/** The collection an order ref lives in. */
export const ORDER_REF_COLLECTION = { purchaseOrder: 'purchaseOrders', salesOrder: 'salesOrders', rfq: 'rfqs', invoice: 'invoices' }

/** Attachments are metadata only: at most 3, each with a name and a size ≤ 5 MB. */
export function validAttachments(list) {
  if (list == null) return []
  if (!Array.isArray(list) || list.length > MAX_FILES) return null
  const out = []
  for (const f of list) {
    const name = typeof f?.name === 'string' ? f.name.trim().slice(0, 200) : ''
    const size = f?.size
    if (!name || !Number.isInteger(size) || size < 0 || size > MAX_FILE_BYTES) return null
    out.push({ name, size, type: typeof f.type === 'string' ? f.type.slice(0, 100) : '' })
  }
  return out
}

/**
 * Validate the ticket body (map §4.X). Returns {error} (an ActionError code) or {value}.
 * topicIds: the seed topic ids ('other' is always allowed).
 */
export function validateTicket(body = {}, { topicIds = [] } = {}) {
  const topicId = body.topicId
  if (typeof topicId !== 'string' || !(topicId === 'other' || topicIds.includes(topicId))) return { error: 'topicNotFound' }
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) return { error: 'descriptionInvalid' }
  if (body.orderRef != null && typeof body.orderRef !== 'string') return { error: 'orderRefInvalid' }
  const attachments = validAttachments(body.attachments)
  if (!attachments) return { error: 'attachmentInvalid' }
  const channels = body.channels
  if (!Array.isArray(channels) || !channels.length || channels.some((c) => !TICKET_CHANNELS.includes(c))) return { error: 'channelsInvalid' }
  return { value: { topicId, description, orderRef: parseOrderRef(body.orderRef), attachments, channels: [...new Set(channels)] } }
}

/** Contact hours → values for help.contact.hours («من الأحد إلى الخميس، من 8 الصبح إلى 10 الليل»). */
export function contactHours(hours, locale = 'ar') {
  if (!hours || typeof hours !== 'object' || !Array.isArray(hours.days)) return null
  return { fromDay: hours.days[0], toDay: hours.days[hours.days.length - 1], from: formatClockWords(hours.from, locale), to: formatClockWords(hours.to, locale) }
}

/** "053 000 0210" → "966530000210" for wa.me; "920 000 000" → "920000000" for tel:. */
export const waNumber = (phone) => {
  const d = String(phone ?? '').replace(/\D/g, '')
  return d.startsWith('0') ? `966${d.slice(1)}` : d
}
export const telNumber = (phone) => String(phone ?? '').replace(/[^\d+]/g, '')
