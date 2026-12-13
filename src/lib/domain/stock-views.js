/**
 * Stock module view logic (pure; client- and server-safe). Filters, sorting, paging and the derived cells of the
 * Stock tabs and the product page (WAVE2_SCREEN_MAP §3). `today` is always passed in.
 */
import { toHijri, addDays } from '@/lib/dates'

/** Page sizes from Figma: Products / Batches 10, Near expiry / Movements 8. */
export const PAGE_SIZE = { products: 10, batches: 10, nearExpiry: 8, movements: 8 }

/** Product status precedence for the default sort (map §3.1). `out` never shows (only products with stock are listed). */
export const PRODUCT_STATUSES = ['reorder', 'near-expiry', 'listed', 'partly-reserved', 'in-stock']
export const BATCH_STATUSES = ['expired', 'near-expiry', 'listed', 'in-stock', 'reserved', 'written-off', 'sold-out']
export const MOVEMENT_TYPES = ['receive', 'sale', 'reserve', 'transfer', 'adjust', 'write-off', 'return']
export const NEAR_WINDOWS = [30, 60, 90]
export const PERIODS = ['7', '30', '90', 'all']
export const WRITE_OFF_REASONS = ['expired', 'damaged', 'recalled', 'countShortage']

/** Lower-case, Arabic diacritics and tatweel removed, alef forms unified: search is forgiving in both languages. */
export function normalize(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .trim()
}

/** true when every word of q appears in one of the texts. */
export function matches(q, texts) {
  const words = normalize(q).split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const hay = texts.map(normalize).join(' \u0001 ')
  return words.every((w) => hay.includes(w))
}

/** Bilingual text values, both languages (so an English query finds an Arabic page and the other way round). */
const both = (t) => (t == null ? [] : typeof t === 'string' ? [t] : [t.ar, t.en].filter(Boolean))

/** One page of rows: { rows, page, pages, from, to, total } (page clamped to 1..pages). */
export function paginate(all, page, size) {
  const total = all.length
  const pages = Math.max(1, Math.ceil(total / size))
  const p = Math.min(Math.max(1, Number.parseInt(page, 10) || 1), pages)
  const start = (p - 1) * size
  const rows = all.slice(start, start + size)
  return { rows, page: p, pages, from: total ? start + 1 : 0, to: start + rows.length, total }
}

/** Products tab rows: only products with live stock; filters q / status / category; status precedence then name. */
export function filterProducts(rows, { q = '', status = 'all', category = 'all', locale = 'ar' } = {}) {
  return rows
    .filter((r) => r.batchCount > 0)
    .filter((r) => status === 'all' || r.status === status)
    .filter((r) => category === 'all' || r.product.category?.en === category)
    .filter((r) => matches(q, [...both(r.product.name), r.product.code, ...(r.product.aliases ?? []), ...r.batches.map((b) => b.id)]))
    .sort((a, b) => rank(a.status) - rank(b.status) || String(a.product.name?.[locale] ?? '').localeCompare(String(b.product.name?.[locale] ?? ''), locale))
}
const rank = (s) => {
  const i = PRODUCT_STATUSES.indexOf(s)
  return i === -1 ? PRODUCT_STATUSES.length : i
}

/** FEFO list order for the batch tables: expiry ascending (no expiry last), then id. */
export const byExpiry = (a, b) =>
  (a.expiry ?? '9999') < (b.expiry ?? '9999') ? -1 : (a.expiry ?? '9999') > (b.expiry ?? '9999') ? 1 : String(a.id).localeCompare(String(b.id))

const live = (b) => b.status !== 'written-off' && b.status !== 'sold-out' && (b.qtyOnHand ?? 0) > 0

/**
 * Batches tab rows (describeBatches rows). status 'all' = live batches (the «126 تشغيلة»); a written-off / sold-out
 * status shows those records instead. q matches the batch number, its receipt (GRN) and the product name / code.
 */
export function filterBatches(batches, { q = '', status = 'all', productsById = {} } = {}) {
  return batches
    .filter((b) => (status === 'all' ? live(b) : b.status === status))
    .filter((b) => {
      const p = productsById[b.productId]
      return matches(q, [b.id, b.grnId ?? '', ...both(p?.name), p?.code ?? '', ...(p?.aliases ?? [])])
    })
    .sort(byExpiry)
}

/** Expected profit of a batch: qty × (price − cost); an expired batch is a loss at cost (−qty × cost). */
export function batchProfit(b) {
  if (b.status === 'expired') return -(b.qtyOnHand * b.costHalalas)
  return b.qtyOnHand * ((b.priceHalalas ?? 0) - b.costHalalas)
}

/**
 * Suggestion badge for a near-expiry row (map §3.3): expired → write off; open drop-price rec → «خصم N% مقترح»;
 * open sell-first / list rec → «اعرضها أول»; on an active listing → «معروضة بالسوق»; otherwise the batch status.
 * Returns { kind: 'writeOff'|'discount'|'listFirst'|'listed'|'status', pct? }.
 */
export function suggestionFor(b, openRecsByBatch = {}) {
  if (b.status === 'expired') return { kind: 'writeOff' }
  const recs = openRecsByBatch[b.id] ?? []
  const drop = recs.find((r) => r.type === 'drop-price')
  if (drop) return { kind: 'discount', pct: drop.action?.discountPct ?? 0 }
  if (recs.some((r) => r.type === 'sell-first' || r.type === 'list')) return { kind: 'listFirst' }
  if ((b.listedQty ?? 0) > 0 || b.status === 'listed') return { kind: 'listed' }
  return { kind: 'status' }
}

/**
 * Near expiry tab: live batches that are expired, or expire within `window` days. Expired first (most recently expired
 * first, as Figma 35:1578: yesterday, 5 days ago, 8 days ago), then the nearest expiry. Returns { rows (after q + pill), counts {all, near, expired}, alert {count, valueHalalas, discount, expired} }.
 * counts follow q; the alert covers the whole window (branch scoped by the caller).
 */
const isExp = (b) => b.status === 'expired'

export function nearExpiryView(batches, { window = 90, q = '', pill = 'all', productsById = {}, openRecsByBatch = {} } = {}) {
  const inWindow = batches
    .filter((b) => live(b) && b.expiry && b.daysToExpiry != null && (b.status === 'expired' || b.daysToExpiry <= window))
    .sort((a, b) => (isExp(a) !== isExp(b) ? (isExp(a) ? -1 : 1) : isExp(a) ? byExpiry(b, a) : byExpiry(a, b)))
  const near = inWindow.filter((b) => !isExp(b))
  const alert = {
    count: near.length,
    valueHalalas: near.reduce((s, b) => s + b.qtyOnHand * b.costHalalas, 0),
    discount: near.filter((b) => ['discount', 'listFirst'].includes(suggestionFor(b, openRecsByBatch).kind)).length,
    expired: inWindow.length - near.length,
  }
  const searched = inWindow.filter((b) => {
    const p = productsById[b.productId]
    return matches(q, [b.id, ...both(p?.name), p?.code ?? ''])
  })
  const counts = { all: searched.length, near: searched.filter((b) => !isExp(b)).length, expired: searched.filter(isExp).length }
  const rows = searched.filter((b) => pill === 'all' || (pill === 'expired' ? isExp(b) : !isExp(b)))
  return { rows, counts, alert }
}

/** First day (ISO) a movements period includes, or null for 'all'. */
export function periodStart(today, period) {
  if (period === 'all' || !PERIODS.includes(String(period))) return null
  return addDays(today, -Number(period))
}

/** Movements tab: q (product, batch, reference id or the underlying GRN/RET/doc id, party text), type, period; newest first. Rows carry `refId` and `partyText`. */
export function filterMovements(rows, { q = '', type = 'all', from = null, productsById = {} } = {}) {
  return rows
    .filter((m) => type === 'all' || m.type === type)
    .filter((m) => !from || String(m.at).slice(0, 10) >= from)
    .filter((m) => {
      const p = productsById[m.productId]
      return matches(q, [m.batchId ?? '', m.refId ?? '', m.docId ?? '', ...both(m.partyText), ...both(p?.name), p?.code ?? ''])
    })
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : String(b.id).localeCompare(String(a.id))))
}

/**
 * Units sold per Hijri month for the product chart: the `months` closed Hijri months before today's month
 * (oldest first). sales = movements of type `sale` (negative qty). → [{ year, month, qty }]
 */
export function monthlySales(movements, productId, today, months = 6) {
  const now = toHijri(today)
  const out = []
  for (let i = months; i >= 1; i--) {
    let m = now.month - i
    let y = now.year
    while (m < 1) {
      m += 12
      y -= 1
    }
    out.push({ year: y, month: m, qty: 0 })
  }
  const idx = new Map(out.map((o, i) => [`${o.year}-${o.month}`, i]))
  for (const mv of movements) {
    if (mv.type !== 'sale' || mv.productId !== productId) continue
    const h = toHijri(String(mv.at).slice(0, 10))
    const i = idx.get(`${h.year}-${h.month}`)
    if (i != null) out[i].qty += Math.abs(mv.qty)
  }
  return out
}

/** Unit label for a quantity. Arabic keeps the noun as stored («2,400 علبة»); English pluralises (box → boxes). */
export function unitLabel(unit, qty, locale = 'ar') {
  if (!unit) return ''
  if (locale === 'ar') return unit.ar ?? unit.en ?? ''
  const en = unit.en ?? ''
  if (Math.abs(qty) === 1) return en
  return /(x|s|ch|sh)$/.test(en) ? `${en}es` : `${en}s`
}

/** Most common provider of a product's batches (the «المورد الأساسي»), or null. */
export function mainProviderId(batches) {
  const n = new Map()
  for (const b of batches) if (b.providerId) n.set(b.providerId, (n.get(b.providerId) ?? 0) + 1)
  let best = null
  for (const [id, c] of n) if (!best || c > best[1]) best = [id, c]
  return best?.[0] ?? null
}

/** Batch status on the product page: first FEFO unexpired → sell first; received in the last 30 days → new; else the stock status. */
export function productBatchStatus(b, { firstId, today }) {
  if (b.status === 'expired') return 'expired'
  if (b.id === firstId) return 'sellFirst'
  if (b.receivedAt && String(b.receivedAt).slice(0, 10) >= addDays(today, -30)) return 'new'
  return 'available'
}

/** RFC 4180 CSV with a BOM (Excel opens Arabic correctly). rows = [[cell…]…]. */
export function toCsv(rows) {
  const cell = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return `﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`
}
