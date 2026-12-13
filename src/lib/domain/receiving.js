/**
 * Receiving & returns: pure maths and view logic (client- and server-safe; WAVE3_SCREEN_MAP §5).
 * Receive maths per line: good (goes into stock), damaged (refused at the door), short (never arrived), and the
 * payable = Σ good × PO price + VAT (the invoice stays as the provider billed it; Invoices settle the difference).
 * `today` is always passed in. Money in halalas.
 */
import { addDays } from '@/lib/dates'
import { linesTotal, vat, withVat } from '@/lib/money'
import { poTotalWithVat } from '@/lib/domain/po-status'

/** POs that wait on a receipt (lead decision: every one of them can be received). */
export const RECEIVABLE = ['accepted', 'preparing', 'shipped']
/** Condition of a line. damaged / wrong = refused at the door; short = never arrived. */
export const CONDITIONS = ['good', 'damaged', 'short', 'wrong']
export const REFUSED = new Set(['damaged', 'wrong'])
export const RETURN_REASONS = ['damaged', 'wrong-item', 'near-expiry', 'other']
export const COMPENSATIONS = ['credit', 'refund', 'replacement']
export const OPEN_RETURN = ['awaiting-provider', 'provider-agreed', 'replacement-offered']
export const RETURN_STATUSES = ['awaiting-provider', 'provider-agreed', 'replacement-offered', 'collected', 'credited', 'rejected', 'cancelled']
/** Returns that gave nothing back to the provider (their qty can be returned again). */
export const VOID_RETURN = ['rejected', 'cancelled']
export const AWAITING_STATUSES = ['arrived', 'shipped', 'preparing', 'accepted']
export const RECEIPT_STATUSES = ['matched', 'discrepancy']
export const PERIODS = ['30', '90', 'year', 'all']
export const PAGE_SIZE = 10

export const BATCH_NO = /^B-\d{2}(0[1-9]|1[0-2])-\d{4}$/
const isInt = (n) => typeof n === 'number' && Number.isInteger(n)

/**
 * One received line → { ordered, received, good, damaged, short }.
 * received is what was accepted into stock (= good). The rest of the ordered qty is damaged (condition damaged/wrong)
 * or short (any other condition: a lower count with "good" is a shortage).
 */
export function lineOutcome({ ordered, received, condition = 'good' }) {
  const o = Math.max(0, Number(ordered) || 0)
  const r = Math.min(o, Math.max(0, Number(received) || 0))
  const rest = o - r
  const refused = REFUSED.has(condition)
  return { ordered: o, received: r, good: r, damaged: refused ? rest : 0, short: refused ? 0 : rest }
}

/**
 * Totals of a receive: lines = [{ ordered, received, condition, priceHalalas, batchId }].
 * → { ordered, good, damaged, short, batchCount, net, vat, payable, status }
 * batchCount = distinct batch numbers with good qty > 0; status = 'discrepancy' when anything is damaged or short.
 */
export function receiveTotals(lines = []) {
  let ordered = 0
  let good = 0
  let damaged = 0
  let short = 0
  const batches = new Set()
  const priced = []
  for (const l of lines) {
    const o = lineOutcome(l)
    ordered += o.ordered
    good += o.good
    damaged += o.damaged
    short += o.short
    if (o.good > 0 && l.batchId) batches.add(String(l.batchId).trim().toUpperCase())
    priced.push({ qty: o.good, unit: l.priceHalalas ?? 0 })
  }
  const net = linesTotal(priced)
  return { ordered, good, damaged, short, batchCount: batches.size, net, vat: vat(net), payable: withVat(net), status: damaged + short > 0 ? 'discrepancy' : 'matched' }
}

/**
 * Validate the receive form before confirm (client and server). Returns [{ index, field, code }] (empty = ok).
 * Rules: received integer 0…ordered; a line with good qty needs a batch number B-YYMM-NNNN and an expiry after
 * today (unless the product has no expiry); the same batch number twice in one receipt is refused; at least one line > 0;
 * receivedOn not after today.
 */
export function validateReceive({ lines = [], receivedOn, today }) {
  const errs = []
  const seen = new Map()
  let any = false
  lines.forEach((l, index) => {
    const r = l.received
    if (!isInt(r) || r < 0) return errs.push({ index, field: 'received', code: 'qtyInvalid' })
    if (r > l.ordered) return errs.push({ index, field: 'received', code: 'qtyOverOrdered_proposed' })
    if (r === 0) return undefined
    any = true
    const b = String(l.batchId ?? '').trim().toUpperCase()
    if (!b) errs.push({ index, field: 'batchId', code: 'batchRequired' })
    else if (!BATCH_NO.test(b)) errs.push({ index, field: 'batchId', code: 'batchNoInvalid' })
    else if (seen.has(b)) errs.push({ index, field: 'batchId', code: 'batchOtherProduct' })
    else seen.set(b, index)
    if (!l.expiry) {
      if (!l.noExpiry) errs.push({ index, field: 'expiry', code: 'expiryRequired' })
    } else if (today && l.expiry <= today) errs.push({ index, field: 'expiry', code: 'expiryInvalid' })
    return undefined
  })
  if (lines.length && !any && !errs.length) errs.push({ index: -1, field: 'lines', code: 'nothingReceived' })
  if (receivedOn && today && receivedOn > today) errs.push({ index: -1, field: 'receivedOn', code: 'receivedOnFuture' })
  return errs
}

/** Return lines for what a receive refused or missed: [{ productId, batchId, qty, reasonKey }] (damaged / wrong / short). */
export function returnLinesFromReceive(lines = []) {
  const out = []
  for (const l of lines) {
    const o = lineOutcome(l)
    const qty = o.damaged + o.short
    if (qty <= 0) continue
    const reasonKey = o.damaged > 0 ? (l.condition === 'wrong' ? 'wrong-item' : 'damaged') : 'short'
    out.push({ productId: l.productId, batchId: l.batchId ? String(l.batchId).trim().toUpperCase() : null, qty, reasonKey })
  }
  return out
}

/** Selling price for a brand-new batch: latest live batch price of the product, else cost × (1 + margin %). */
export function newBatchPrice({ costHalalas, latestPriceHalalas = null, minMarginPct = 8 }) {
  if (latestPriceHalalas && latestPriceHalalas > 0) return latestPriceHalalas
  return Math.round(costHalalas * (1 + (minMarginPct ?? 8) / 100))
}

/** Minutes from arrival to confirmation (null when the PO has no arrival time or the result is negative). */
export function durationMinutes(arrivedAt, at) {
  if (!arrivedAt || !at) return null
  const m = Math.round((new Date(at) - new Date(arrivedAt)) / 60000)
  return Number.isFinite(m) && m >= 0 ? m : null
}

// ── Awaiting receipt ─────────────────────────────────────────────────────────────────────────────────────────

/** Row status of an awaiting PO: arrived (shipped + arrivedAt) · shipped · preparing · accepted. */
export function awaitingStatus(po) {
  if (po.status === 'shipped' && po.arrivedAt) return 'arrived'
  return po.status
}

/** Arrival caption: { kind: 'arrived', at } | { kind: 'todayBefore', at } | { kind: 'today' } | { kind: 'tomorrow' } | { kind: 'inDays', days } | { kind: 'late', days }. */
export function arrivalCaption(po, today) {
  if (po.arrivedAt) return { kind: 'arrived', at: po.arrivedAt }
  const exp = po.expectedAt
  if (!exp) return { kind: 'none' }
  const days = Math.round((Date.parse(`${exp}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000)
  if (days === 0) return po.expectedBy ? { kind: 'todayBefore', at: po.expectedBy } : { kind: 'today' }
  if (days === 1) return { kind: 'tomorrow' }
  if (days > 1) return { kind: 'inDays', days }
  return { kind: 'late', days: -days }
}

/** Awaiting order: arrived first, then expectedAt ascending, then id. */
export function sortAwaiting(pos) {
  const rank = (p) => (awaitingStatus(p) === 'arrived' ? 0 : 1)
  return [...pos].sort((a, b) => rank(a) - rank(b) || String(a.expectedAt ?? '9').localeCompare(String(b.expectedAt ?? '9')) || String(a.id).localeCompare(String(b.id)))
}

/** Lines summary: { count, qty, unit } (unit = the shared unit when every line has the same one, else null = "units"). */
export function linesSummary(lines = [], productsById = {}, qtyKey = 'qty') {
  const units = new Set(lines.map((l) => productsById[l.productId]?.unit?.en ?? '?'))
  const first = productsById[lines[0]?.productId]?.unit ?? null
  return { count: lines.length, qty: lines.reduce((s, l) => s + (l[qtyKey] ?? 0), 0), unit: units.size === 1 ? first : null }
}

/** Awaiting KPIs: count, arriving today, value with VAT. */
export function awaitingKpis(pos, today) {
  return {
    count: pos.length,
    today: pos.filter((p) => p.expectedAt === today).length,
    valueHalalas: pos.reduce((s, p) => s + poTotalWithVat(p), 0),
  }
}

// ── Periods and KPIs ────────────────────────────────────────────────────────────────────────────────────────

/** Start (inclusive ISO date) of a period ending today: '30' | '90' | 'year' (1 Jan) | 'all' (null). */
export function periodFrom(today, period) {
  if (period === '30') return addDays(today, -29)
  if (period === '90') return addDays(today, -89)
  if (period === 'year') return `${today.slice(0, 4)}-01-01`
  return null
}

const day = (iso) => String(iso ?? '').slice(0, 10)
const inRange = (iso, from, to) => day(iso) >= from && day(iso) <= to
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

/** Two 90-day windows ending today: { cur: [from, to], prev: [from, to] }. */
export function windows90(today) {
  return { cur: [addDays(today, -89), today], prev: [addDays(today, -179), addDays(today, -90)] }
}

/** Mean receiving minutes over the last 90 days and its change vs the 90 days before (rounded; null when no data). */
export function receivingTimeKpi(receipts, today) {
  const { cur, prev } = windows90(today)
  const m = (w) => mean(receipts.filter((r) => r.durationMin != null && inRange(r.receivedAt, ...w)).map((r) => r.durationMin))
  const a = m(cur)
  const b = m(prev)
  return { minutes: a == null ? null : Math.round(a), delta: a == null || b == null ? null : Math.round(a) - Math.round(b) }
}

/** Value of a receipt with VAT: payableHalalas when stored, else Σ qtyReceived × the PO line price + VAT. */
export function receiptValue(receipt, po) {
  if (receipt.payableHalalas != null) return receipt.payableHalalas
  const price = Object.fromEntries((po?.lines ?? []).map((l) => [l.productId, l.priceHalalas]))
  return withVat(linesTotal(receipt.lines.map((l) => ({ qty: l.qtyReceived ?? 0, unit: price[l.productId] ?? 0 }))))
}

/** Receipts tab KPIs (90 days vs the 90 before). valueOf(receipt) → halalas. */
export function receiptsKpis(receipts, today, valueOf) {
  const { cur, prev } = windows90(today)
  const a = receipts.filter((r) => inRange(r.receivedAt, ...cur))
  const b = receipts.filter((r) => inRange(r.receivedAt, ...prev))
  const pct = (xs) => (xs.length ? (xs.filter((r) => r.status === 'matched').length / xs.length) * 100 : null)
  const batches = (xs) => new Set(xs.flatMap((r) => r.lines.filter((l) => (l.qtyReceived ?? 0) > 0 && l.batchId).map((l) => l.batchId))).size
  const value = (xs) => xs.reduce((s, r) => s + valueOf(r), 0)
  const va = value(a)
  const vb = value(b)
  return {
    count: a.length,
    countDelta: a.length - b.length,
    matched: a.filter((r) => r.status === 'matched').length,
    matchedPct: pct(a),
    matchedDelta: pct(a) == null || pct(b) == null ? null : Math.round(pct(a)) - Math.round(pct(b)),
    batches: batches(a),
    batchesDelta: batches(a) - batches(b),
    valueHalalas: va,
    valueDeltaPct: vb ? Math.round(((va - vb) / vb) * 100) : null,
  }
}

/** Discrepancy receipts in the last 30 days (map §5.1: the Hijri month has just started; label kept). */
export function discrepancies30(receipts, today) {
  return receipts.filter((r) => r.status === 'discrepancy' && inRange(r.receivedAt, addDays(today, -29), today)).length
}

/** Value of a return with VAT: Σ qty × PO line price (fallback: the batch cost) + VAT. */
export function returnValue(ret, po, batchesById = {}) {
  const price = Object.fromEntries((po?.lines ?? []).map((l) => [l.productId, l.priceHalalas]))
  return withVat(linesTotal(ret.lines.map((l) => ({ qty: l.qty, unit: price[l.productId] ?? batchesById[l.batchId]?.costHalalas ?? 0 }))))
}

/** Returns tab KPIs. valueOf(ret) → halalas. */
export function returnsKpis(returns, today, valueOf) {
  const { cur, prev } = windows90(today)
  const open = returns.filter((r) => OPEN_RETURN.includes(r.status))
  const recent = returns.filter((r) => inRange(r.createdAt, ...cur))
  const credited = returns.filter((r) => r.status === 'credited')
  const days = (xs) => mean(xs.filter((r) => r.resolvedAt).map((r) => Math.max(0, Math.round((new Date(r.resolvedAt) - new Date(r.createdAt)) / 86400000))))
  const dCur = days(returns.filter((r) => inRange(r.resolvedAt ?? '', ...cur)))
  const dPrev = days(returns.filter((r) => inRange(r.resolvedAt ?? '', ...prev)))
  return {
    open: open.length,
    valueHalalas: recent.reduce((s, r) => s + valueOf(r), 0),
    valueCount: recent.length,
    creditedHalalas: credited.reduce((s, r) => s + valueOf(r), 0),
    creditedCount: credited.length,
    avgDays: dCur == null ? null : Math.round(dCur),
    avgDelta: dCur == null || dPrev == null ? null : Math.round(dCur) - Math.round(dPrev),
  }
}

/**
 * Units of a receipt line that can still be returned: received − already returned from that GRN batch (returns that
 * were not rejected/cancelled and did not come from the receive itself), capped by what can leave the batch now (`free`).
 */
export function returnableQty({ grnId, batchId, qtyReceived, returns = [], free = Infinity }) {
  const done = returns
    .filter((r) => r.grnId === grnId && !VOID_RETURN.includes(r.status) && !r.fromReceipt)
    .flatMap((r) => r.lines)
    .filter((l) => l.batchId === batchId)
    .reduce((s, l) => s + l.qty, 0)
  return Math.max(0, Math.min(qtyReceived - done, free))
}

/** Product short name for captions: the name up to its first digit or "(" («كمامات جراحية 3 طبقات (50)» → «كمامات جراحية»). */
export function shortName(name) {
  const s = String(name ?? '')
  const cut = s.search(/[\d(]/)
  const out = (cut > 0 ? s.slice(0, cut) : s).trim()
  return out || s
}
