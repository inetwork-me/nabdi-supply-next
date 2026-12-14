/**
 * Reports: one ledger, one set of pure functions (WAVE5 map §3.T; decisions 56, 58). Every money figure on Reports,
 * the Providers sales card and (through the seed's periodStats) the Dashboard come from pnlEvents → batchPnl → rollUp.
 *
 * Definitions (the "How we calculate" card cites these):
 *  - Revenue is recognised when a sales order is delivered (deliveredAt), at the line price net of VAT, one event per
 *    batch pick. Cost = qty × the batch's cost.
 *  - Gross profit = revenue − cost. A batch sold below cost (a near-expiry deal) is a negative line INSIDE gross.
 *  - Expiry loss = qty written off as expired × batch cost, OUTSIDE gross. Other write-offs (damaged, recalled, count
 *    shortage) are `otherLoss`, also outside gross.
 *  - Net profit = gross − expiry loss − other losses − fees = rollUp(rows).profit (= Dashboard profit).
 * Windows are whole Hijri months for month presets (last N CLOSED months) and rolling days for day presets.
 * Money in halalas; percentages through marginPct (1 decimal).
 */
import { batchPnl, rollUp, marginPct } from './pnl'
import { picksOf } from './sales-orders'
import { hijriMonthKey, riyadhDate, shiftMonth } from './dashboard'
import { isLive } from './stock'
import { netFromGross } from '../money'
import { addDays, fromHijri, toHijri, hijriMonthLength, parseISO } from '../dates'

export { batchPnl, rollUp, marginPct }

const DAY = 86400000

// ── windows ─────────────────────────────────────────────────────────────────

const monthStart = (key) => { const [y, m] = key.split('-').map(Number); return fromHijri(y, m, 1) }
const monthEnd = (key) => { const [y, m] = key.split('-').map(Number); return fromHijri(y, m, hijriMonthLength(y, m)) }

export const PERIODS = ['month', 'm3', 'm6', 'year', 'd30', 'd90', 'all']

/**
 * The date window of a period preset, inclusive ISO dates: { from, to, months? (Hijri keys, oldest first) }.
 *  month = this Hijri month to today · m3 / m6 = last 3 / 6 closed Hijri months · year = this Hijri year to today ·
 *  d30 / d90 = rolling days ending today · all = everything up to today · {from, to} = custom.
 */
export function windowOf(period, today) {
  if (period && typeof period === 'object') return { from: period.from, to: period.to }
  const cur = hijriMonthKey(today)
  if (period === 'month') return { from: monthStart(cur), to: today, months: [cur] }
  if (period === 'm3' || period === 'm6') {
    const n = period === 'm3' ? 3 : 6
    const months = Array.from({ length: n }, (_, i) => shiftMonth(cur, i - n))
    return { from: monthStart(months[0]), to: monthEnd(months.at(-1)), months }
  }
  if (period === 'year') {
    const y = toHijri(today).year
    return { from: fromHijri(y, 1, 1), to: today, months: Array.from({ length: toHijri(today).month }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`) }
  }
  if (period === 'd30' || period === 'd90') return { from: addDays(today, -(period === 'd30' ? 29 : 89)), to: today }
  if (period === 'all') return { from: '0000-01-01', to: today }
  throw new Error(`windowOf: unknown period ${period}`)
}

/** The window of the same length just before (month windows: the N months before; day windows: shifted). */
export function previousWindow(w) {
  if (w.months?.length) {
    const n = w.months.length
    const months = Array.from({ length: n }, (_, i) => shiftMonth(w.months[0], i - n))
    return { from: monthStart(months[0]), to: monthEnd(months.at(-1)), months }
  }
  const len = Math.round((parseISO(w.to) - parseISO(w.from)) / DAY) + 1
  return { from: addDays(w.from, -len), to: addDays(w.from, -1) }
}

const inWindow = (iso, w) => { const d = riyadhDate(iso); return !!d && d >= w.from && d <= w.to }

// ── the ledger ──────────────────────────────────────────────────────────────

/** Largest-remainder split of an integer total by weights (Σ = total). */
export function splitByWeight(total, weights) {
  const sum = weights.reduce((s, w) => s + w, 0)
  if (!total || !sum) return weights.map(() => 0)
  const raw = weights.map((w) => (total * w) / sum)
  const out = raw.map(Math.floor)
  let left = total - out.reduce((s, v) => s + v, 0)
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { out[i] += 1; left -= 1 } })
  return out
}

/** Write-off reason key of a stock doc: stored reasonKey, else from its English label (seed docs). */
export function writeOffKind(doc) {
  if (doc?.reasonKey) return doc.reasonKey
  const en = String(doc?.reason?.en ?? doc?.reason ?? '').toLowerCase()
  if (en.startsWith('expired')) return 'expired'
  if (en.startsWith('damaged')) return 'damaged'
  if (en.startsWith('recalled')) return 'recalled'
  return en ? 'other' : 'expired'
}

/**
 * The P&L events of a window.
 * sales: one per pick of every line of a DELIVERED order whose deliveredAt is in the window:
 *   { batchId, productId, at, qty, priceHalalas, pricesIncludeVat, feesHalalas, soId, branchId, buyerId, isDeal }
 *   fees = so.feesHalalas split over its picks by revenue; isDeal = sold through a deal listing or below batch cost.
 * writeOffs: one per write-off movement in the window: { batchId, productId, at, qty (> 0), kind, docId, branchId }
 */
export function pnlEvents({ salesOrders = [], batches = [], movements = [], stockDocs = [], listings = [], window, branchIds = null, pricesIncludeVat = false }) {
  const inBranch = (id) => !branchIds || branchIds.includes(id)
  const batchById = new Map(batches.map((b) => [b.id, b]))
  const listingById = new Map(listings.map((l) => [l.id, l]))
  const sales = []
  for (const so of salesOrders) {
    if (!so.deliveredAt || !['delivered', 'closed', 'invoiced'].includes(so.status ?? 'delivered')) continue
    if (!inWindow(so.deliveredAt, window) || !inBranch(so.branchId)) continue
    const events = []
    for (const line of so.lines ?? []) {
      const incl = line.pricesIncludeVat ?? so.pricesIncludeVat ?? pricesIncludeVat
      const listing = line.listingId ? listingById.get(line.listingId) : null
      for (const p of picksOf(line)) {
        const b = batchById.get(p.batchId)
        const gross = Math.round(p.qty * line.priceHalalas)
        const net = incl ? netFromGross(gross) : gross
        events.push({
          batchId: p.batchId, productId: line.productId ?? b?.productId, at: so.deliveredAt, qty: p.qty, priceHalalas: line.priceHalalas,
          pricesIncludeVat: incl, feesHalalas: 0, soId: so.id, branchId: so.branchId, buyerId: so.buyerProviderId,
          isDeal: listing?.isDeal === true || (b ? net < Math.round(p.qty * (b.costHalalas ?? 0)) : false), _net: net,
        })
      }
    }
    const fees = splitByWeight(Math.round(so.feesHalalas ?? 0), events.map((e) => e._net))
    events.forEach((e, i) => { e.feesHalalas = fees[i]; delete e._net; sales.push(e) })
  }
  const docById = new Map(stockDocs.map((d) => [d.id, d]))
  const writeOffs = movements
    .filter((m) => m.type === 'write-off' && inWindow(m.at, window) && inBranch(m.branchId))
    .map((m) => ({ batchId: m.batchId, productId: m.productId, at: m.at, qty: Math.abs(m.qty), kind: writeOffKind(docById.get(m.ref?.id)), docId: m.ref?.id ?? null, branchId: m.branchId }))
  return { sales, writeOffs }
}

/** Batch rows of a window (optionally split by Hijri month: row.period = '1448-06'). */
export function ledgerRows(events, batches, { byMonth = false } = {}) {
  return batchPnl({ sales: events.sales, writeOffs: events.writeOffs, batches, periodOf: byMonth ? (at) => hijriMonthKey(at) : undefined })
}

/** revenue − cost: what the P&L table and stats show (fees and write-offs stay out of gross). */
export const grossOf = (row) => (row.revenue ?? 0) - (row.cost ?? 0)

/** Expiry vs other write-off losses of the events, at batch cost. */
export function lossesOf(events, batches) {
  const cost = new Map(batches.map((b) => [b.id, b.costHalalas ?? 0]))
  let expiry = 0
  let other = 0
  const expiredBatches = new Set()
  for (const w of events.writeOffs) {
    const loss = Math.round(w.qty * (cost.get(w.batchId) ?? 0))
    if (w.kind === 'expired') { expiry += loss; expiredBatches.add(w.batchId) } else other += loss
  }
  return { expiry, other, expiredBatches: expiredBatches.size }
}

/**
 * P&L stats of a window: { sales, cost, gross, costPct, marginPct, expiryLoss, expiredBatches, otherLoss, fees, net }.
 * net = rollUp(rows).profit, so it ties with the batch rows by construction.
 */
export function pnlKpis(rows, events, batches) {
  const all = rollUp(rows, 'overall')
  const gross = grossOf(all)
  const { expiry, other, expiredBatches } = lossesOf(events, batches)
  return {
    sales: all.revenue, cost: all.cost, gross, costPct: marginPct(all.cost, all.revenue), marginPct: marginPct(gross, all.revenue),
    expiryLoss: expiry, expiredBatches, otherLoss: other, fees: all.fees, net: all.profit,
  }
}

/** Product rows for the P&L table: rollUp by product with gross + margin on gross. Biggest sales first. */
export function productRows(rows) {
  return rollUp(rows, 'product')
    .map((r) => ({ ...r, gross: grossOf(r), grossMarginPct: marginPct(grossOf(r), r.revenue) }))
    .sort((a, b) => b.revenue - a.revenue || String(a.productId).localeCompare(String(b.productId)))
}

/** Margin badge tone (Q17): < 0 destructive · < 10 warning · < 14 secondary · ≥ 14 success. */
export const marginTone = (pct) => (pct == null ? 'secondary' : pct < 0 ? 'destructive' : pct < 10 ? 'warning' : pct < 14 ? 'secondary' : 'success')

/**
 * Expiry-loss rows: one per expired write-off (kind 'expired', loss at cost) plus, for information, every batch whose
 * deal sales were below cost (kind 'deal', loss = cost − revenue). Biggest loss first.
 */
export function expiryRows(events, batches) {
  const byId = new Map(batches.map((b) => [b.id, b]))
  const out = []
  for (const w of events.writeOffs.filter((x) => x.kind === 'expired')) {
    const b = byId.get(w.batchId)
    out.push({ kind: 'expired', batchId: w.batchId, productId: w.productId, at: w.at, qty: w.qty, loss: Math.round(w.qty * (b?.costHalalas ?? 0)), docId: w.docId, branchId: w.branchId, expiry: b?.expiry ?? null })
  }
  const deals = new Map()
  for (const s of events.sales.filter((x) => x.isDeal)) {
    const b = byId.get(s.batchId)
    const gross = Math.round(s.qty * s.priceHalalas)
    const net = s.pricesIncludeVat ? netFromGross(gross) : gross
    const d = deals.get(s.batchId) ?? { kind: 'deal', batchId: s.batchId, productId: s.productId, at: s.at, qty: 0, revenue: 0, cost: 0, branchId: s.branchId, expiry: b?.expiry ?? null }
    d.qty += s.qty
    d.revenue += net
    d.cost += Math.round(s.qty * (b?.costHalalas ?? 0))
    if (String(s.at) > String(d.at)) d.at = s.at
    deals.set(s.batchId, d)
  }
  for (const d of deals.values()) if (d.cost > d.revenue) out.push({ ...d, loss: d.cost - d.revenue })
  return out.sort((a, b) => b.loss - a.loss || String(a.batchId).localeCompare(String(b.batchId)))
}

/** "Saved with near-expiry deals" (Q7): Σ over deal sales of min(cost, revenue) = cost recovered on boxes actually sold. */
export function dealSavings(events, batches) {
  const cost = new Map(batches.map((b) => [b.id, b.costHalalas ?? 0]))
  let saved = 0
  let qty = 0
  for (const s of events.sales.filter((x) => x.isDeal)) {
    const gross = Math.round(s.qty * s.priceHalalas)
    const net = s.pricesIncludeVat ? netFromGross(gross) : gross
    saved += Math.min(Math.round(s.qty * (cost.get(s.batchId) ?? 0)), net)
    qty += s.qty
  }
  return { saved, qty }
}

// ── stock ageing and expiry outlook ─────────────────────────────────────────

export const AGE_BUCKETS = [{ key: 'd30', max: 30 }, { key: 'd90', max: 90 }, { key: 'd180', max: 180 }, { key: 'older', max: Infinity }]

/**
 * Live batches with their age and how they move (Q16): age = today − receivedAt; value = on hand × cost;
 * pace: 'stale' (no sale of the product in the branch for ≥ staleDays), 'slow' (sold < slowPct% of on hand in
 * staleDays), else 'moving'. Oldest first.
 */
export function ageingRows(batches = [], movements = [], { today, branchIds = null, staleDays = 60, slowPct = 10 } = {}) {
  const since = addDays(today, -(staleDays - 1))
  const lastSale = new Map()
  const sold = new Map()
  for (const m of movements) {
    if (m.type !== 'sale') continue
    const k = `${m.productId}|${m.branchId}`
    const d = riyadhDate(m.at)
    if (!lastSale.has(k) || d > lastSale.get(k)) lastSale.set(k, d)
    if (d >= since && d <= today) sold.set(k, (sold.get(k) ?? 0) + Math.abs(m.qty))
  }
  const onHand = new Map()
  const live = batches.filter((b) => isLive(b) && (!branchIds || branchIds.includes(b.branchId)))
  for (const b of live) onHand.set(`${b.productId}|${b.branchId}`, (onHand.get(`${b.productId}|${b.branchId}`) ?? 0) + b.qtyOnHand)
  return live.map((b) => {
    const k = `${b.productId}|${b.branchId}`
    const ageDays = b.receivedAt ? Math.max(0, Math.round((parseISO(today) - parseISO(riyadhDate(b.receivedAt))) / DAY)) : 0
    const last = lastSale.get(k) ?? null
    const quiet = !last || Math.round((parseISO(today) - parseISO(last)) / DAY) >= staleDays
    const pace = quiet ? 'stale' : (sold.get(k) ?? 0) * 100 < slowPct * (onHand.get(k) ?? 0) ? 'slow' : 'moving'
    return { batchId: b.id, productId: b.productId, branchId: b.branchId, qty: b.qtyOnHand, value: Math.round(b.qtyOnHand * (b.costHalalas ?? 0)), ageDays, lastSaleAt: last, pace, expiry: b.expiry ?? null }
  }).sort((a, b) => b.ageDays - a.ageDays || String(a.batchId).localeCompare(String(b.batchId)))
}

/** Value per age bucket (rows → [{key, value, count}]). */
export function ageBuckets(rows) {
  return AGE_BUCKETS.map((bk, i) => {
    const lo = i === 0 ? -Infinity : AGE_BUCKETS[i - 1].max
    const inB = rows.filter((r) => r.ageDays > lo && r.ageDays <= bk.max)
    return { key: bk.key, value: inB.reduce((s, r) => s + r.value, 0), count: inB.length }
  })
}

/** { value, batches, avgAgeDays (value-weighted, whole days), staleValue, staleProducts, slowValue }. value = Dashboard stock value. */
export function ageingKpis(rows) {
  const value = rows.reduce((s, r) => s + r.value, 0)
  const weighted = rows.reduce((s, r) => s + r.value * r.ageDays, 0)
  const stale = rows.filter((r) => r.pace === 'stale')
  return {
    value, batches: rows.length, avgAgeDays: value ? Math.round(weighted / value) : 0,
    staleValue: stale.reduce((s, r) => s + r.value, 0), staleProducts: new Set(stale.map((r) => r.productId)).size,
    slowValue: rows.filter((r) => r.pace === 'slow').reduce((s, r) => s + r.value, 0),
  }
}

/**
 * Live batches expiring within `days` (not yet expired): { value, count, withoutListing, rows, byMonth:[{month, value, count}] }.
 * withoutListing = batches no active/paused listing holds.
 */
export function expiringSoon(batches = [], { today, days = 90, listings = [], branchIds = null } = {}) {
  const end = addDays(today, days)
  const listed = new Set(listings.filter((l) => ['active', 'paused'].includes(l.status)).flatMap((l) => l.batchIds ?? []))
  const rows = batches.filter((b) => isLive(b) && b.expiry && b.expiry >= today && b.expiry <= end && (!branchIds || branchIds.includes(b.branchId)))
    .map((b) => ({ batchId: b.id, productId: b.productId, branchId: b.branchId, qty: b.qtyOnHand, value: Math.round(b.qtyOnHand * (b.costHalalas ?? 0)), expiry: b.expiry, listed: listed.has(b.id) }))
    .sort((a, b) => a.expiry.localeCompare(b.expiry) || a.batchId.localeCompare(b.batchId))
  const byMonth = new Map()
  for (const r of rows) {
    const k = hijriMonthKey(r.expiry)
    const m = byMonth.get(k) ?? { month: k, value: 0, count: 0 }
    m.value += r.value
    m.count += 1
    byMonth.set(k, m)
  }
  return { value: rows.reduce((s, r) => s + r.value, 0), count: rows.length, withoutListing: rows.filter((r) => !r.listed).length, rows, byMonth: [...byMonth.values()] }
}

// ── chart helpers ───────────────────────────────────────────────────────────

/** Top n rows by a metric, the rest summed into one { key:'other' } row when there is a rest. */
export function topN(rows, metric, n = 5, keyOf = (r) => r.productId) {
  const sorted = [...rows].sort((a, b) => (b[metric] ?? 0) - (a[metric] ?? 0))
  const top = sorted.slice(0, n).map((r) => ({ key: keyOf(r), value: r[metric] ?? 0, row: r }))
  const rest = sorted.slice(n).reduce((s, r) => s + (r[metric] ?? 0), 0)
  return rest ? [...top, { key: 'other', value: rest, row: null }] : top
}

/** Whole-number shares that sum to 100 (largest remainder); all 0 when the total is 0. */
export function donutShares(values) {
  const total = values.reduce((s, v) => s + Math.max(0, v), 0)
  return total ? splitByWeight(100, values.map((v) => Math.max(0, v))) : values.map(() => 0)
}

// ── seed: periodStats from the records (decision 56) ────────────────────────

/**
 * Month × branch rows of sales / cogs / fees / expiryLoss (expired write-offs) / otherLoss (other write-offs) / purchases
 * from the records, for the
 * given Hijri months. purchases = purchase invoice subtotals by issuedAt and the PO's branch.
 */
export function periodStatsFromRecords({ months, branchIds, salesOrders, batches, movements, stockDocs, invoices = [], purchaseOrders = [], pricesIncludeVat = false }) {
  const out = []
  const poBranch = new Map(purchaseOrders.map((p) => [p.id, p.branchId]))
  for (const month of months) {
    const w = { from: monthStart(month), to: monthEnd(month) }
    for (const branchId of branchIds) {
      const ev = pnlEvents({ salesOrders, batches, movements, stockDocs, window: w, branchIds: [branchId], pricesIncludeVat })
      const all = rollUp(ledgerRows(ev, batches), 'overall')
      const purchases = invoices
        .filter((i) => i.kind === 'purchase' && inWindow(i.issuedAt, w) && poBranch.get(i.orderRef?.id) === branchId)
        .reduce((s, i) => s + (i.subtotal ?? 0), 0)
      out.push({ month, branchId, salesHalalas: all.revenue, cogsHalalas: all.cost, feesHalalas: all.fees, expiryLossHalalas: all.expiryLoss, otherLossHalalas: all.otherLoss, purchasesHalalas: purchases })
    }
  }
  return out
}
