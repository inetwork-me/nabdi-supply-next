/**
 * Smart assistant · view logic (pure, no IO, no clock). Used by the assistant pages, the accept/edit/dismiss actions
 * and their unit tests. The engine itself is assistant.js; this file only reads its records.
 */

export const NEAR_EXPIRY_TYPES = ['sell-first', 'drop-price', 'write-off']
export const TYPE_GROUPS = ['all', 'list', 'reorder', 'nearExpiry']
/** `?type=` values the Recommendations tab reads; `near-expiry` is an alias of `nearExpiry` (links from other modules). */
export const TYPE_ALIASES = { 'near-expiry': 'nearExpiry' }
export const normalizeTypeGroup = (type) => {
  const t = TYPE_ALIASES[type] ?? type
  return TYPE_GROUPS.includes(t) ? t : 'all'
}
export const OUTCOMES = ['accepted', 'edited', 'dismissed', 'expired']
export const DISMISS_REASONS = ['otherPlan', 'priceWrong', 'qtyWrong', 'notSelling']
export const PERIODS = ['7d', '30d', '90d', 'all']
export const ANALYSIS_STATUSES = ['surplus', 'short', 'nearExpiry', 'balanced']
export const REC_PAGE = 8 // first page of cards (Figma)
export const REC_MORE = 10 // «اعرض 10 توصيات ثانية»
export const ANALYSIS_PAGE = 10
export const HISTORY_PAGE = 8

/**
 * Plural category for the unit messages: the number itself up to 10; above 10 (and for fractions) the singular-noun
 * form, as Saudi copy and Figma write it («610 علبة», «102 يوم») rather than CLDR "few" for x03–x10 («610 علب»).
 */
export const pluralCount = (n) => (Number.isInteger(n) && n <= 10 ? n : 11)

/** Params for metric.expiredAgo: whole days since expiry (≥ 1), always with the number shown. */
export const expiredAgoParams = (daysLeft, fmt = String) => {
  const d = Math.max(1, Math.round(Math.abs(Number(daysLeft) || 0)))
  return { count: pluralCount(d), n: fmt(d) }
}

/** Type → the type pill it belongs to. */
export const typeGroup = (type) => (type === 'list' ? 'list' : type === 'reorder' ? 'reorder' : 'nearExpiry')

const day = (iso) => String(iso ?? '').slice(0, 10)
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[ً-ْـ]/g, '')

/** How much a card is worth acting on: profit, or the loss it avoids / books (halalas, ≥ 0). */
export function impactOf(rec) {
  const e = rec?.effect ?? {}
  return Math.max(Math.abs(e.profitHalalas ?? 0), e.lossIfUnsoldHalalas ?? 0)
}

const ROTATION = ['list', 'reorder', 'sell-first', 'drop-price']
const seq = (r) => Number(String(r.id).replace(/\D/g, '')) || 0
/** The order the engine raised the cards in: its id sequence (ties: the id string). */
const byRaised = (a, b) => seq(a) - seq(b) || String(a.id).localeCompare(String(b.id))

/**
 * Open cards in the Figma reading order (map §4.2): the designed types take turns in rounds — each round shows the next
 * card of every type (list · reorder · sell-first · drop-price), and inside a type and inside a round the cards keep
 * the order the engine raised them in. Seed: rec-065…072 = swabs, syringes, cannula, gauze drop, thermometer, masks,
 * bandages drop, gauze roll (round 2 raised the drop before the sell-first). Write-off cards (and any other type)
 * come after the rotation, in raised order.
 */
export function sortOpen(recs) {
  const queues = ROTATION.map((type) => recs.filter((r) => r.type === type).sort(byRaised))
  const other = recs.filter((r) => !ROTATION.includes(r.type)).sort(byRaised)
  const out = []
  for (let i = 0; queues.some((q) => q.length > i); i++) out.push(...queues.map((q) => q[i]).filter(Boolean).sort(byRaised))
  return [...out, ...other]
}

/** Text a search box matches: product names (both languages), code and aliases, batch ids, rec title. */
export function searchText(rec, product) {
  return norm([
    rec?.title?.ar, rec?.title?.en, rec?.batchId, ...(rec?.inputs?.picks ?? []).map((p) => p.batchId),
    product?.name?.ar, product?.name?.en, product?.code, ...(product?.aliases ?? []),
  ].filter(Boolean).join(' '))
}

export const matchesQuery = (text, q) => !q || norm(text).includes(norm(q).trim())

/**
 * Recommendations tab: filters (q, branch, confidence) then the type pill. Pill counts reflect the other filters.
 * @returns {{ items, counts: {all, list, reorder, nearExpiry}, total }}
 */
export function filterOpen(recs, { q, branch, confidence, type = 'all' } = {}, productsById = {}) {
  const base = sortOpen(recs.filter((r) => r.status === 'open'))
    .filter((r) => !branch || branch === 'all' || r.branchId === branch)
    .filter((r) => !confidence || confidence === 'all' || r.confidence === confidence)
    .filter((r) => matchesQuery(searchText(r, productsById[r.productId]), q))
  const counts = { all: base.length, list: 0, reorder: 0, nearExpiry: 0 }
  for (const r of base) counts[typeGroup(r.type)]++
  const group = normalizeTypeGroup(type)
  const items = group === 'all' ? base : base.filter((r) => typeGroup(r.type) === group)
  return { items, counts, total: items.length }
}

const inLastDays = (iso, today, days) => {
  const d = day(iso)
  if (!d) return false
  const t = Date.parse(`${today}T00:00:00Z`)
  const x = Date.parse(`${d}T00:00:00Z`)
  return x <= t && x > t - days * 86400000
}

/** Accepted + edited ÷ every decided card (dismissed and timed-out included) in a window ending today; null when none. */
export function acceptanceRate(recs, today, { days = 30, offsetDays = 0 } = {}) {
  const end = offsetDays ? new Date(Date.parse(`${today}T00:00:00Z`) - offsetDays * 86400000).toISOString().slice(0, 10) : today
  const decided = recs.filter((r) => r.status !== 'open' && inLastDays(r.decidedAt, end, days))
  if (!decided.length) return null
  return Math.round((decided.filter((r) => r.status === 'accepted' || r.status === 'edited').length / decided.length) * 100)
}

/**
 * Stat cards. nearExpiry = { valueHalalas, batches } (live, unexpired batches inside the near-expiry window, at cost).
 * profitDeltaPct: Σ positive profit of cards created in the last 30 days vs the 30 days before (null when no base).
 */
export function assistantStats(recs, { today, nearExpiry = { valueHalalas: 0, batches: 0 } } = {}) {
  const open = recs.filter((r) => r.status === 'open')
  const pos = (r) => Math.max(0, r.effect?.profitHalalas ?? 0)
  const expectedProfitHalalas = open.reduce((s, r) => s + pos(r), 0)
  const created = (from, to) => recs.filter((r) => { const d = day(r.createdAt); return d > from && d <= to }).reduce((s, r) => s + pos(r), 0)
  const shift = (n) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86400000).toISOString().slice(0, 10)
  const now30 = created(shift(30), today)
  const prev30 = created(shift(60), shift(30))
  const rate = acceptanceRate(recs, today)
  const prevRate = acceptanceRate(recs, today, { offsetDays: 30 })
  return {
    open: open.length,
    newToday: open.filter((r) => day(r.createdAt) === today).length,
    expectedProfitHalalas,
    profitDeltaPct: prev30 > 0 ? Math.round(((now30 - prev30) / prev30) * 100) : null,
    avoidableLossHalalas: nearExpiry.valueHalalas,
    nearExpiryBatches: nearExpiry.batches,
    acceptancePct: rate,
    acceptanceDeltaPct: rate != null && prevRate != null ? rate - prevRate : null,
  }
}

/** The last successful engine run = newest createdAt of any card (ISO datetime) or null. */
export const lastRunAt = (recs) => recs.reduce((m, r) => (r.createdAt && (!m || r.createdAt > m) ? r.createdAt : m), null)

// ── Edit bounds and the values an edit produces (client live summary + server validation) ──

/**
 * Bounds per type. Every number comes from the card (rec.action / rec.inputs).
 *   list:       qty 1..surplus,  price ≥ floor (ceiling = market median, shown as help)
 *   reorder:    qty ≥ 1
 *   sell-first: price ≥ batch cost (never sell below cost to move a batch that will sell anyway)
 *   drop-price: discount 1..maxNearExpiryDiscountPct
 *   write-off:  qty 1..card qty (what is left in the batch)
 */
export function editBounds(rec) {
  const a = rec?.action ?? {}
  const i = rec?.inputs ?? {}
  switch (rec?.type) {
    case 'list':
      return { fields: ['qty', 'price'], qty: { min: 1, max: i.surplus ?? a.qty, suggested: a.qty }, price: { min: i.floorHalalas ?? 1, max: i.ceilingHalalas ?? null, suggested: a.priceHalalas } }
    case 'reorder':
      return { fields: ['qty'], qty: { min: 1, max: null, suggested: a.qty } }
    case 'sell-first':
      return { fields: ['price'], price: { min: i.batchCostHalalas ?? 1, max: null, suggested: a.priceHalalas } }
    case 'drop-price':
      return { fields: ['discount'], discount: { min: 1, max: i.maxNearExpiryDiscountPct ?? 25, suggested: a.discountPct } }
    case 'write-off':
      return { fields: ['qty'], qty: { min: 1, max: i.qty ?? a.qty, suggested: a.qty } }
    default:
      return { fields: [] }
  }
}

/** New price after a discount on the batch's list price (the engine's own rounding). */
export const discounted = (priceHalalas, pct) => Math.round((priceHalalas ?? 0) * (1 - pct / 100))

/**
 * The card's values after an edit (missing fields keep the card's own). Pure; no validation.
 * @returns {{ qty, priceHalalas?, discountPct?, costHalalas?, profitHalalas, lossIfUnsoldHalalas?, leftInStock? }}
 */
export function applyEdit(rec, { qty, priceHalalas, discountPct } = {}) {
  const a = rec?.action ?? {}
  const i = rec?.inputs ?? {}
  const q = qty ?? a.qty
  switch (rec?.type) {
    case 'list': {
      const p = priceHalalas ?? a.priceHalalas
      const cost = i.batchCostHalalas ?? a.costHalalas ?? 0
      return { qty: q, priceHalalas: p, profitHalalas: q * (p - cost), leftInStock: (i.stock ?? 0) - q }
    }
    case 'reorder': {
      const unit = i.lastBuyPriceHalalas ?? a.priceHalalas ?? null
      return { qty: q, priceHalalas: unit, costHalalas: unit != null ? q * unit : null, profitHalalas: rec.effect?.profitHalalas ?? 0 }
    }
    case 'sell-first': {
      const p = priceHalalas ?? a.priceHalalas
      return { qty: q, priceHalalas: p, profitHalalas: q * (p - (i.batchCostHalalas ?? 0)) }
    }
    case 'drop-price': {
      const d = discountPct ?? a.discountPct
      const p = discountPct != null ? discounted(i.batchPriceHalalas, d) : (priceHalalas ?? a.priceHalalas)
      const cost = i.batchCostHalalas ?? 0
      return { qty: q, discountPct: d, priceHalalas: p, profitHalalas: q * (p - cost), lossIfUnsoldHalalas: q * cost }
    }
    case 'write-off': {
      const cost = i.batchCostHalalas ?? 0
      return { qty: q, costHalalas: q * cost, profitHalalas: -q * cost }
    }
    default:
      return { qty: q, profitHalalas: rec?.effect?.profitHalalas ?? 0 }
  }
}

/**
 * Validate an edit against the card's bounds. Returns null when fine, else an error key
 * (fieldNotEditable, qtyInvalid, qtyAboveMax, priceInvalid, priceBelowFloor, priceAboveCeiling, discountInvalid).
 */
export function validateEdit(rec, { qty, priceHalalas, discountPct } = {}) {
  const b = editBounds(rec)
  if (qty != null) {
    if (!b.qty) return 'fieldNotEditable'
    if (!Number.isInteger(qty) || qty < b.qty.min) return 'qtyInvalid'
    if (b.qty.max != null && qty > b.qty.max) return 'qtyAboveMax'
  }
  if (priceHalalas != null) {
    if (!b.price) return 'fieldNotEditable'
    if (!Number.isInteger(priceHalalas) || priceHalalas <= 0) return 'priceInvalid'
    if (priceHalalas < b.price.min) return 'priceBelowFloor'
    if (b.price.max != null && priceHalalas > b.price.max) return 'priceAboveCeiling'
  }
  if (discountPct != null) {
    if (!b.discount) return 'fieldNotEditable'
    if (!Number.isInteger(discountPct) || discountPct < b.discount.min || discountPct > b.discount.max) return 'discountInvalid'
  }
  return null
}

/**
 * An edit must carry at least one field the card's type allows, and differ from the card in at least one of them.
 * Returns null when fine, else 'fieldNotEditable' (a field the type doesn't allow) or 'invalidBody'.
 * Values compare as numbers ("30" = 30); validation of the values themselves is validateEdit's job.
 */
export function editFieldsError(rec, edits = {}) {
  const keyOf = { qty: 'qty', priceHalalas: 'price', discountPct: 'discount' }
  const allowed = editBounds(rec).fields
  const sent = Object.keys(keyOf).filter((k) => edits[k] != null && edits[k] !== '')
  if (sent.some((k) => !allowed.includes(keyOf[k]))) return 'fieldNotEditable'
  if (!sent.length) return 'invalidBody'
  const a = rec?.action ?? {}
  const same = sent.every((k) => a[k] != null && Number(edits[k]) === Number(a[k]))
  return same ? 'invalidBody' : null
}

/** Dismiss reason: one of DISMISS_REASONS, or free text (1..200 chars after trimming). Returns the stored value or null. */
export function normalizeReason(reason) {
  if (typeof reason !== 'string') return null
  const r = reason.trim()
  if (!r || r.length > 200) return null
  return r
}

// ── Product analysis ──

/**
 * One row per product. `summary` = a summarizeProducts row (free, coverDays, daysToNearest, product).
 * status precedence (map 4.7): near expiry (an open sell-first/drop-price/write-off card, or a batch within 45 days)
 *   > short (cover < lead + safety, or an open reorder card) > surplus (free − (target + safety) × daily > 0) > balanced.
 * rec = the open card that explains the status (list cards of one product add up).
 */
export function analysisRow(summary, openRecs = [], thresholds = {}) {
  const p = summary.product
  const avg = p.avgDaily30 ?? 0
  const target = thresholds.targetCoverDays ?? 30
  const safety = thresholds.safetyStockDays ?? 7
  const lead = p.leadTimeDays ?? thresholds.leadTimeDays ?? 3
  const mine = openRecs.filter((r) => r.productId === p.id)
  const near = mine.filter((r) => NEAR_EXPIRY_TYPES.includes(r.type)).sort((a, b) => impactOf(b) - impactOf(a))
  const reorder = mine.filter((r) => r.type === 'reorder')
  const lists = mine.filter((r) => r.type === 'list')
  const surplus = Math.floor(summary.free - (target + safety) * avg)
  let status = 'balanced'
  let rec = null
  if (near.length || (summary.daysToNearest != null && summary.daysToNearest <= 45)) {
    status = 'nearExpiry'
    rec = near[0] ?? null
  } else if ((summary.coverDays != null && summary.coverDays < lead + safety) || reorder.length) {
    status = 'short'
    rec = reorder[0] ?? null
  } else if (avg > 0 && surplus > 0) {
    status = 'surplus'
    rec = lists[0] ?? null
  }
  const recQty = rec?.type === 'list' ? lists.reduce((s, r) => s + (r.action?.qty ?? 0), 0) : rec?.type === 'reorder' ? reorder.reduce((s, r) => s + (r.action?.qty ?? 0), 0) : rec?.action?.qty ?? null
  return {
    id: p.id, product: p, stock: summary.free, onHand: summary.onHand, avgDaily30: avg, avgDaily90: p.avgDaily90 ?? null,
    coverDays: summary.coverDays, targetCoverDays: target, status, rec, recQty, surplus, impact: rec ? impactOf(rec) : 0,
  }
}

const STATUS_ORDER = { surplus: 0, short: 0, nearExpiry: 0, balanced: 1 }

/** Rows with an open card first (biggest impact first), then the rest in catalogue order. */
export function sortAnalysis(rows) {
  return rows.map((r, i) => [r, i]).sort(([a, i], [b, j]) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || (b.rec ? 1 : 0) - (a.rec ? 1 : 0) || b.impact - a.impact || i - j).map(([r]) => r)
}

export function filterAnalysis(rows, { q, status } = {}) {
  return rows
    .filter((r) => !status || status === 'all' || r.status === status)
    .filter((r) => matchesQuery([r.product.name?.ar, r.product.name?.en, r.product.code, ...(r.product.aliases ?? [])].join(' '), q))
}

// ── History ──

const PERIOD_DAYS = { '7d': 7, '30d': 30, '90d': 90 }

/** Decided cards, newest decision first, filtered by q, branch, outcome and period (ending on `today`). */
export function filterHistory(recs, { q, branch, outcome, period = '30d' } = {}, { today, productsById = {} } = {}) {
  const days = PERIOD_DAYS[period]
  return recs
    .filter((r) => r.status !== 'open' && r.decidedAt)
    .filter((r) => !days || inLastDays(r.decidedAt, today, days))
    .filter((r) => !branch || branch === 'all' || r.branchId === branch)
    .filter((r) => !outcome || outcome === 'all' || r.status === outcome)
    .filter((r) => matchesQuery(searchText(r, productsById[r.productId]), q))
    .sort((a, b) => (a.decidedAt < b.decidedAt ? 1 : a.decidedAt > b.decidedAt ? -1 : 0))
}

/** Page slice helper: page is 1-based and clamped. */
export function paginate(rows, page, size) {
  const pageCount = Math.max(1, Math.ceil(rows.length / size))
  const p = Math.min(Math.max(1, Number(page) || 1), pageCount)
  const from = (p - 1) * size
  return { page: p, pageCount, rows: rows.slice(from, from + size), from: rows.length ? from + 1 : 0, to: Math.min(from + size, rows.length), total: rows.length }
}
