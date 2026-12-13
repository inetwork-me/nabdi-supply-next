/**
 * Dashboard maths (pure, client- and server-safe). Every KPI, chart and list on /dashboard, /dashboard/purchasing
 * and /dashboard/sales is computed here from records (+ periodStats for closed Hijri months). Formatting and copy
 * live in the components; this file returns numbers, ids and "kinds".
 *
 * Period rule (WAVE2 map §2.1 "Sales this month", 2.C #9): periodStats only exist per closed Hijri month and the app's
 * today is 1 Rajab, so "this month" money KPIs report the LAST CLOSED Hijri month (= the chart's last point and the
 * chart footer, as in Figma), compared with the month before it.
 */
import { toHijri, addDays } from '@/lib/dates'
import { daysBetween } from '@/lib/format'
import { netFromGross } from '@/lib/money'
import { isLive } from '@/lib/domain/stock'
import { isRfqOpen } from '@/lib/domain/rfq'

// ── time ─────────────────────────────────────────────────────────────────────

/** Hour (0–23) of a Date in Riyadh time. */
export function riyadhHour(date = new Date()) {
  const h = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }).format(date)
  return Number(h) % 24
}

/** Saudi greeting by hour: «صباح الخير» 04:00–11:59, «مساء الخير» otherwise (map 2.C #8). */
export function greetingKind(hour) {
  return hour >= 4 && hour < 12 ? 'morning' : 'evening'
}

/**
 * Relative day of `iso` from `today`: { kind: 'today' | 'tomorrow' | 'inDays' | 'yesterday' | 'daysAgo' | 'date', days }.
 * Relative only within ±`range` days (default 2), else 'date' (shown as Hijri day + month).
 */
export function relativeDay(iso, today, { range = 2 } = {}) {
  if (!iso) return { kind: 'date', days: null }
  const days = daysBetween(today, iso.slice(0, 10))
  if (days === 0) return { kind: 'today', days }
  if (days === 1) return { kind: 'tomorrow', days }
  if (days === -1) return { kind: 'yesterday', days }
  if (days > 1 && days <= range) return { kind: 'inDays', days }
  if (days < -1 && -days <= range) return { kind: 'daysAgo', days: -days }
  return { kind: 'date', days }
}

/** Date part of an ISO datetime in Riyadh time ("2026-12-10T01:00:00+03:00" → "2026-12-10"). */
export function riyadhDate(isoDateTime) {
  if (!isoDateTime) return null
  if (isoDateTime.length <= 10) return isoDateTime
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(isoDateTime))
}

/** Hijri month key "1448-06" of an ISO date or datetime (Riyadh date). */
export function hijriMonthKey(iso) {
  const h = toHijri(riyadhDate(iso))
  return `${h.year}-${String(h.month).padStart(2, '0')}`
}

/** Month key arithmetic: shiftMonth('1448-01', -1) → '1447-12'. */
export function shiftMonth(key, n) {
  const [y, m] = key.split('-').map(Number)
  const idx = y * 12 + (m - 1) + n
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`
}

/** The reporting months for `today`: current = last closed Hijri month, previous = the one before, last6 (oldest first). */
export function reportingMonths(today, count = 6) {
  const current = shiftMonth(hijriMonthKey(today), -1)
  return { current, previous: shiftMonth(current, -1), lastN: Array.from({ length: count }, (_, i) => shiftMonth(current, i - count + 1)) }
}

/** Start (Sunday) and end (Saturday) of the week holding `today`. */
export function weekRange(today) {
  const dow = new Date(`${today}T12:00:00Z`).getUTCDay()
  const start = addDays(today, -dow)
  return { start, end: addDays(start, 6) }
}

// ── numbers ──────────────────────────────────────────────────────────────────

/** Percent change cur vs prev, one decimal; null when prev is 0/missing. */
export function pctChange(cur, prev) {
  if (prev == null || prev === 0 || cur == null) return null
  return Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10
}

/** Delta tone by meaning: higher is good unless `lowerIsBetter`; 0/null → secondary. */
export function deltaTone(delta, { lowerIsBetter = false } = {}) {
  if (delta == null || delta === 0) return 'secondary'
  return (delta > 0) !== lowerIsBetter ? 'success' : 'destructive'
}

const inScope = (branchIds) => (row) => !branchIds || !row.branchId || branchIds.includes(row.branchId)

/** periodStats rows → { [month]: { sales, cogs, fees, expiryLoss, purchases, stockValue, profit } } summed over branches. */
export function monthTotals(periodStats = [], branchIds) {
  const out = {}
  for (const r of periodStats.filter(inScope(branchIds))) {
    const m = (out[r.month] ??= { sales: 0, cogs: 0, fees: 0, expiryLoss: 0, purchases: 0, stockValue: 0 })
    m.sales += r.salesHalalas ?? 0
    m.cogs += r.cogsHalalas ?? 0
    m.fees += r.feesHalalas ?? 0
    m.expiryLoss += r.expiryLossHalalas ?? 0
    m.purchases += r.purchasesHalalas ?? 0
    m.stockValue += r.stockValueHalalas ?? 0
  }
  for (const m of Object.values(out)) m.profit = m.sales - m.cogs - m.fees - m.expiryLoss
  return out
}

/** Net sales of a month from records (sales invoices, VAT excluded) — used only when periodStats has no row. */
export function invoiceSalesByMonth(invoices = [], { pricesIncludeVat = false } = {}) {
  const out = {}
  for (const i of invoices) {
    if (i.kind !== 'sales' || !i.issuedAt) continue
    const net = i.subtotal ?? (pricesIncludeVat ? netFromGross(i.total ?? 0) : i.total ?? 0)
    const k = hijriMonthKey(i.issuedAt)
    out[k] = (out[k] ?? 0) + net
  }
  return out
}

/**
 * Monthly figure for `month`: periodStats when the month has a row, else the records fallback (or 0).
 */
function monthValue(totals, fallback, month, field) {
  if (totals[month]) return totals[month][field]
  return fallback?.[month] ?? 0
}

/** Sales area series: [{ month, value (halalas) }] for months (oldest first) + KPI numbers. */
export function salesSeries({ totals, fallback, months }) {
  const series = months.lastN.map((m) => ({ month: m, value: monthValue(totals, fallback, m, 'sales') }))
  const cur = monthValue(totals, fallback, months.current, 'sales')
  const prev = monthValue(totals, fallback, months.previous, 'sales')
  const sameYear = series.filter((p) => p.month.slice(0, 4) === months.current.slice(0, 4))
  const best = sameYear.every((p) => p.value <= cur) && sameYear.length > 1
  return { series, current: cur, previous: prev, delta: pctChange(cur, prev), isBest: best }
}

/** Net profit + margin for the reporting month (periodStats: sales − COGS − fees − expiry losses). */
export function profitKpi({ totals, months }) {
  const c = totals[months.current]
  const p = totals[months.previous]
  if (!c) return { value: null, delta: null, marginPct: null }
  return {
    value: c.profit,
    delta: pctChange(c.profit, p?.profit),
    marginPct: c.sales ? Math.round((c.profit / c.sales) * 1000) / 10 : null,
  }
}

// ── stock ────────────────────────────────────────────────────────────────────

/** Σ product values (summarizeProducts rows) = live batches qtyOnHand × cost. */
export const stockValue = (productRows = []) => productRows.reduce((s, r) => s + (r.valueHalalas ?? 0), 0)

/** Σ qtyListed × price of active listings (in scope). */
export function listedValue(listings = [], branchIds) {
  return listings.filter((l) => l.status === 'active' && inScope(branchIds)(l)).reduce((s, l) => s + (l.qtyListed ?? 0) * (l.priceHalalas ?? 0), 0)
}

/** Live, unexpired batches expiring within `window` days, any status ("Loss you can avoid"): { count, value, ids }. */
export function nearExpiry(batches = [], { window = 90 } = {}) {
  // Same rule as Stock › Near expiry and the assistant: live, not expired, 0 ≤ daysToExpiry ≤ window, any status.
  const rows = batches.filter((b) => isLive(b) && b.status !== 'expired' && b.daysToExpiry != null && b.daysToExpiry >= 0 && b.daysToExpiry <= window)
  return { count: rows.length, value: rows.reduce((s, b) => s + b.qtyOnHand * b.costHalalas, 0), ids: rows.map((b) => b.id) }
}

/** Live batches expiring from today to today + days (Overview warning alert): { count, value }. */
export function expiringWithin(batches = [], days = 30) {
  const rows = batches.filter((b) => isLive(b) && b.status !== 'expired' && b.daysToExpiry != null && b.daysToExpiry >= 0 && b.daysToExpiry <= days)
  return { count: rows.length, value: rows.reduce((s, b) => s + b.qtyOnHand * b.costHalalas, 0) }
}

/** Expired batches with stock left, most recent expiry first: { count, latest } (latest = the batch row). */
export function expiredBatches(batches = []) {
  const rows = batches.filter((b) => isLive(b) && b.status === 'expired').sort((a, b) => String(b.expiry).localeCompare(String(a.expiry)))
  return { count: rows.length, latest: rows[0] ?? null }
}

/**
 * Stock value by status at batch cost (donut, decision 40): reserved = qtyReserved × cost of every counted batch;
 * the rest of each batch goes to its status bucket (in-stock · listed · near-expiry; a stored `reserved` counts as in-stock).
 * Expired, sold-out and written-off batches are excluded. Returns { inStock, listed, reserved, nearExpiry, total }.
 */
export function stockByStatus(batches = []) {
  const out = { inStock: 0, listed: 0, reserved: 0, nearExpiry: 0 }
  for (const b of batches) {
    if (!isLive(b) || b.status === 'expired') continue
    const reserved = Math.min(b.qtyReserved ?? 0, b.qtyOnHand) * b.costHalalas
    const rest = b.qtyOnHand * b.costHalalas - reserved
    out.reserved += reserved
    if (b.status === 'listed') out.listed += rest
    else if (b.status === 'near-expiry') out.nearExpiry += rest
    else out.inStock += rest
  }
  out.total = out.inStock + out.listed + out.reserved + out.nearExpiry
  return out
}

/** Rounded percentages that add up to 100 (largest remainder). values: number[] */
export function roundedShares(values) {
  const sum = values.reduce((s, v) => s + v, 0)
  if (!sum) return values.map(() => 0)
  const raw = values.map((v) => (v / sum) * 100)
  const out = raw.map(Math.floor)
  let left = 100 - out.reduce((s, v) => s + v, 0)
  const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0])
  for (let k = 0; left > 0 && k < order.length; k++, left--) out[order[k][1]] += 1
  return out
}

/**
 * Listed share target for the donut footer (map §2.1 proposal): (listed value + cost value of open `list`
 * recommendations) ÷ stock value, in whole percent. null when there is nothing to add.
 */
export function listedTarget({ byStatus, recommendations = [] }) {
  const extra = recommendations
    .filter((r) => r.status === 'open' && r.type === 'list')
    .reduce((s, r) => s + (r.action?.qty ?? 0) * (r.action?.costHalalas ?? 0), 0)
  if (!extra || !byStatus.total) return null
  return Math.round(((byStatus.listed + extra) / byStatus.total) * 100)
}

/**
 * Products under the reorder point (summarizeProducts status `reorder`), lowest cover first.
 * progress = stock ÷ reorderPoint; without a reorder point, days of cover ÷ (lead + safety days).
 */
export function stockAlerts(productRows = [], thresholds = {}) {
  const rows = productRows
    .filter((r) => r.status === 'reorder')
    .sort((a, b) => (a.coverDays ?? Infinity) - (b.coverDays ?? Infinity) || a.productId.localeCompare(b.productId))
  return {
    count: rows.length,
    rows: rows.map((r) => {
      const avg = r.product.avgDaily30 ?? 0
      const limit = r.product.reorderPoint ?? null
      const days = avg > 0 ? Math.floor(r.free / avg) : null
      const need = (r.product.leadTimeDays ?? thresholds.leadTimeDays ?? 3) + (thresholds.safetyStockDays ?? 7)
      const ratio = limit ? r.onHand / limit : days != null ? days / need : null
      return {
        productId: r.productId,
        product: r.product,
        qty: r.onHand,
        limit,
        days,
        progress: ratio == null ? null : Math.max(0, Math.min(100, Math.round(ratio * 100))),
      }
    }),
  }
}

// ── RFQs, offers, decisions ─────────────────────────────────────────────────

const OPEN_MINE = new Set(['sent', 'offers-in'])

/** My open RFQs (sent / offers-in) with their received offers; `fresh` = offers received on `today`. */
export function openRfqs({ rfqs = [], offers = [], today, branchIds }) {
  const mine = rfqs.filter((r) => r.direction === 'mine' && isRfqOpen(r, today) && inScope(branchIds)(r))
  const rows = mine.map((r) => {
    const received = offers.filter((o) => o.rfqId === r.id && o.status === 'received')
    return {
      rfq: r,
      received,
      fresh: received.filter((o) => riyadhDate(o.receivedAt) === today).length,
      lastAt: received.map((o) => o.receivedAt).sort().at(-1) ?? null,
    }
  })
  return {
    count: rows.length,
    withNew: rows.filter((r) => r.fresh > 0).length,
    offersReceived: rows.reduce((s, r) => s + r.received.length, 0),
    rows,
  }
}

/** Net total of an offer (Σ qty × price, before VAT: RFQ prices are entered before VAT). */
export const offerNet = (o) => (o.lines ?? []).reduce((s, l) => s + Math.round(l.qty * l.priceHalalas), 0)

/** The RFQ whose newest received offer is the most recent: { rfq, count, best (offer), bestNet } or null. */
export function newestOffers(open) {
  const rows = open.rows.filter((r) => r.received.length).sort((a, b) => String(b.lastAt).localeCompare(String(a.lastAt)))
  const top = rows[0]
  if (!top) return null
  const best = [...top.received].sort((a, b) => offerNet(a) - offerNet(b))[0]
  return { rfq: top.rfq, count: top.received.length, best, bestNet: offerNet(best) }
}

/** Shipped POs that arrived at the branch (arrivedAt) and have no receipt yet, newest first. */
export function arrivedShipments(pos = [], branchIds) {
  return pos
    .filter((p) => p.status === 'shipped' && p.arrivedAt && !(p.receiptIds ?? []).length && inScope(branchIds)(p))
    .sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt))
}

/** Returns where the provider answered and we must reply (replacement offered), newest first. */
export function returnsAwaitingReply(returns = []) {
  return returns.filter((r) => r.status === 'replacement-offered').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** "Needs your decision" items (Purchasing): offers to approve · arrived shipment · return reply. Empty ones dropped. */
export function decisions({ open, pos, returns, branchIds }) {
  const items = []
  const offers = newestOffers(open)
  if (offers) items.push({ kind: 'offers', ...offers })
  const arrived = arrivedShipments(pos, branchIds)[0]
  if (arrived) items.push({ kind: 'arrived', po: arrived })
  const ret = returnsAwaitingReply(returns)[0]
  if (ret) items.push({ kind: 'return', ret })
  return items
}

/** In shipping: shipped POs; `next` = those not yet arrived on the nearest expected day ({ count, date }). */
export function inShipping(pos = [], { today, branchIds } = {}) {
  const shipped = pos.filter((p) => p.status === 'shipped' && inScope(branchIds)(p))
  const coming = shipped.filter((p) => !p.arrivedAt && p.expectedAt && p.expectedAt >= today)
  const date = coming.map((p) => p.expectedAt).sort()[0] ?? null
  return { count: shipped.length, next: date ? { date, count: coming.filter((p) => p.expectedAt === date).length } : null }
}

/**
 * Savings vs the market median on the reporting month's POs (created that month; not draft / pending / cancelled):
 * Σ (median − paid) × qty over lines whose product has a median; pct = savings ÷ (Σ median × qty) × 100.
 */
export function savings({ pos = [], marketStats = [], month, branchIds }) {
  const median = new Map(marketStats.map((m) => [m.productId, m.medianHalalas]))
  let saved = 0
  let atMedian = 0
  for (const p of pos) {
    if (['draft', 'pending-approval', 'cancelled'].includes(p.status) || !inScope(branchIds)(p)) continue
    if (hijriMonthKey(p.createdAt) !== month) continue
    for (const l of p.lines ?? []) {
      const m = median.get(l.productId)
      if (!m) continue
      saved += (m - l.priceHalalas) * l.qty
      atMedian += m * l.qty
    }
  }
  return { value: saved, pct: atMedian ? Math.round((saved / atMedian) * 1000) / 10 : null }
}

/**
 * Savings amount for the month: the saving rate measured on PO lines (savings().pct) applied to the month's
 * purchases (periodStats). paid = median × (1 − r) ⇒ saved = paid × r ÷ (1 − r). Keeps the KPI on the same scale
 * as "Purchases this month" (the seeded PO lines are on a different scale than periodStats, see the report).
 */
export function savingsAmount(purchases, pct) {
  if (pct == null || pct >= 100 || !purchases) return null
  return Math.round((purchases * pct) / (100 - pct))
}

// ── sales side ───────────────────────────────────────────────────────────────

/** Incoming RFQs awaiting my offer, soonest closing first. */
export function incomingAwaiting(rfqs = []) {
  return rfqs
    .filter((r) => r.direction === 'incoming' && r.myStatus === 'awaiting')
    .sort((a, b) => String(a.closesAt).localeCompare(String(b.closesAt)) || a.id.localeCompare(b.id))
}

/** Win rate on incoming RFQs decided (won / lost) with closesAt in `month`: { pct, decided } (pct null when none). */
export function winRate(rfqs = [], month) {
  const decided = rfqs.filter((r) => r.direction === 'incoming' && (r.myStatus === 'won' || r.myStatus === 'lost') && r.closesAt && hijriMonthKey(r.closesAt) === month)
  const won = decided.filter((r) => r.myStatus === 'won').length
  return { decided: decided.length, pct: decided.length ? Math.round((won / decided.length) * 100) : null }
}

const soQty = (so) => (so.lines ?? []).reduce((s, l) => s + l.qty, 0)

/**
 * Order fill rate for SOs closed in `month`: delivered qty ÷ ordered qty, where ordered = delivered + declined +
 * cancelled orders (by deliveredAt / declinedAt / cancelledAt). Whole percent, null when nothing closed.
 */
export function fillRate(sos = [], month, branchIds) {
  let ordered = 0
  let delivered = 0
  for (const so of sos.filter(inScope(branchIds))) {
    const at = so.status === 'delivered' ? so.deliveredAt : so.status === 'declined' ? so.declinedAt : so.status === 'cancelled' ? so.cancelledAt : null
    if (!at || hijriMonthKey(at) !== month) continue
    ordered += soQty(so)
    if (so.status === 'delivered') delivered += soQty(so)
  }
  return ordered ? Math.round((delivered / ordered) * 100) : null
}

/** Average preparation time (shippedAt − acceptedAt, days, 1 decimal) of SOs shipped in `month`; null when none. */
export function prepTime(sos = [], month, branchIds) {
  const rows = sos.filter((s) => inScope(branchIds)(s) && s.shippedAt && s.acceptedAt && hijriMonthKey(s.shippedAt) === month)
  if (!rows.length) return null
  const total = rows.reduce((s, so) => s + (new Date(so.shippedAt) - new Date(so.acceptedAt)) / 86400000, 0)
  return Math.round((total / rows.length) * 10) / 10
}

/** SO display status: ready (preparing + readyAt), late (open and due before today), else the stored status. */
export function soDisplayStatus(so, today) {
  const open = !['delivered', 'declined', 'cancelled'].includes(so.status)
  if (open && so.dueAt && so.dueAt < today) return 'late'
  if (so.status === 'preparing' && so.readyAt) return 'ready'
  return so.status
}

/** Shipping status card (this week, Sun–Sat): ready list, shipped+delivered count + latest delivery, late list. */
export function shippingStatus(sos = [], today, branchIds) {
  const { start, end } = weekRange(today)
  const inWeek = (iso) => iso && riyadhDate(iso) >= start && riyadhDate(iso) <= end
  const scoped = sos.filter(inScope(branchIds))
  const ready = scoped.filter((s) => soDisplayStatus(s, today) === 'ready').sort((a, b) => a.id.localeCompare(b.id))
  const moved = scoped.filter((s) => (s.status === 'shipped' && inWeek(s.shippedAt)) || (s.status === 'delivered' && inWeek(s.deliveredAt)))
  const latest = moved.filter((s) => s.status === 'delivered').sort((a, b) => b.deliveredAt.localeCompare(a.deliveredAt))[0] ?? null
  const late = scoped
    .filter((s) => soDisplayStatus(s, today) === 'late')
    .map((s) => ({ so: s, days: daysBetween(s.dueAt, today) }))
    .sort((a, b) => b.days - a.days)
  return { week: { start, end }, ready, shipped: { count: moved.length, latest }, late }
}

/** Latest `n` documents by createdAt (newest first), skipping drafts. */
export function latest(rows = [], n = 4, branchIds) {
  return rows
    .filter((r) => r.status !== 'draft' && inScope(branchIds)(r))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
    .slice(0, n)
}

/** PO delivery cell: delivered → { kind:'arrived', date }, else the expected date. */
export function poDelivery(po) {
  if (po.deliveredAt) return { arrived: true, date: riyadhDate(po.deliveredAt) }
  if (po.arrivedAt) return { arrived: true, date: riyadhDate(po.arrivedAt) }
  return { arrived: false, date: po.expectedAt ?? null }
}

// ── recommendations ──────────────────────────────────────────────────────────

const REC_ORDER = ['list', 'drop-price', 'reorder']

/**
 * Overview table rows: the most pressing open recommendation of each type list · drop-price · reorder
 * (list: largest profit; drop-price: soonest expiry; reorder: lowest cover), then the rest by |impact| to fill `n`.
 */
export function pickRecommendations(recs = [], { batchesById = {}, today, n = 3 } = {}) {
  const open = recs.filter((r) => r.status === 'open')
  const impact = (r) => Math.abs(r.type === 'reorder' ? (r.action?.costHalalas ?? 0) : (r.effect?.profitHalalas ?? 0))
  const daysLeft = (r) => {
    const exp = batchesById[r.batchId]?.expiry
    return exp ? daysBetween(today, exp) : Infinity
  }
  const rank = {
    list: (a, b) => (b.effect?.profitHalalas ?? 0) - (a.effect?.profitHalalas ?? 0),
    'drop-price': (a, b) => daysLeft(a) - daysLeft(b),
    reorder: (a, b) => (a.inputs?.coverDays ?? Infinity) - (b.inputs?.coverDays ?? Infinity),
  }
  const picked = []
  for (const type of REC_ORDER) {
    const top = open.filter((r) => r.type === type).sort((a, b) => rank[type](a, b) || a.id.localeCompare(b.id))[0]
    if (top) picked.push(top)
  }
  const rest = open.filter((r) => !picked.includes(r)).sort((a, b) => impact(b) - impact(a) || a.id.localeCompare(b.id))
  return [...picked, ...rest].slice(0, n)
}

/** An org with nothing to show yet (Empty state): no live batches, no RFQs of mine and no listings. */
export function isEmptyOrg({ batches = [], rfqs = [], listings = [] }) {
  return !batches.some(isLive) && !rfqs.some((r) => r.direction === 'mine') && listings.length === 0
}
