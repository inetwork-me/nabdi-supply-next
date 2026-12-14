/**
 * Reports view helpers (WAVE5 map §3). Pure. Every money figure comes from the shared ledger in `domain/reports.js`
 * (pnlEvents → ledgerRows/batchPnl → rollUp, pnlKpis, productRows, expiryRows, dealSavings, ageingRows, ageingKpis,
 * ageBuckets, expiringSoon, topN, donutShares). Nothing here computes money a second way: it filters, sorts, groups
 * the shared rows and picks what each screen, the CSV export and the print view show. Money in halalas.
 */
import {
  ageBuckets, ageingKpis, ageingRows, dealSavings, donutShares, expiringSoon, expiryRows, grossOf, ledgerRows,
  marginPct, marginTone, pnlEvents, pnlKpis, previousWindow, productRows, rollUp, topN, windowOf,
} from './reports'
import { hijriMonthKey } from './dashboard'
import { matches, paginate } from './stock-views'
import { isLive } from './stock'
import { parseISO } from '../dates'

export { marginTone, paginate }

export const REPORT_TABS = [
  { key: 'pnl', href: '/reports' },
  { key: 'ageing', href: '/reports/ageing' },
  { key: 'expiry', href: '/reports/expiry' },
]
export const PAGE_SIZE = 4
export const BATCH_PAGE_SIZE = 10
export const PERIOD_OPTIONS = ['month', 'm3', 'm6', 'year', 'custom']
export const DEFAULT_PERIOD = 'm6'
export const VIEWS = ['product', 'batch', 'month']
export const AGEING_SORTS = ['oldest', 'value']
export const EXPIRY_SORTS = ['loss', 'date']
export const EXPORT_REPORTS = ['pnlProduct', 'pnlBatch', 'pnlMonth', 'ageing', 'expiry']
export const STALE_DAYS = 60
export const SLOW_PCT = 10
const DAY = 86400000

const ISO = /^\d{4}-\d{2}-\d{2}$/
const isIso = (s) => typeof s === 'string' && ISO.test(s) && !Number.isNaN(parseISO(s).getTime())
const both = (t) => (t == null ? [] : typeof t === 'string' ? [t] : [t.ar, t.en].filter(Boolean))

/**
 * The window of the period filter. period ∈ PERIOD_OPTIONS (unknown → default); custom needs from ≤ to ≤ today.
 * → { period, window:{from,to,months?}, error: null | 'periodInvalid' | 'periodInFuture' }. A bad custom range
 * falls back to the default window and reports the error.
 */
export function periodWindow({ period, from, to } = {}, today) {
  const p = PERIOD_OPTIONS.includes(period) ? period : DEFAULT_PERIOD
  if (p !== 'custom') return { period: p, window: windowOf(p, today), error: null }
  const error = !isIso(from) || !isIso(to) || to < from ? 'periodInvalid' : to > today ? 'periodInFuture' : null
  if (error) return { period: DEFAULT_PERIOD, window: windowOf(DEFAULT_PERIOD, today), error }
  return { period: 'custom', window: windowOf({ from, to }, today), error: null }
}

/** The branches a read covers: the chosen one when the user may see it, else all the user's branches. */
export function branchScope(branch, allowedIds) {
  return branch && branch !== 'all' && allowedIds.includes(branch) ? [branch] : allowedIds
}

/** Received qty per batch (receive movements), for «من 100 استلمتها». */
export function receivedQty(movements = []) {
  const out = new Map()
  for (const m of movements) if (m.type === 'receive') out.set(m.batchId, (out.get(m.batchId) ?? 0) + Math.abs(m.qty))
  return out
}

/** Chart label from a product name: up to two words before the first size/count («شاش معقم 10×10 سم» → «شاش معقم»); one word when two run long. */
export function shortLabel(name) {
  const s = String(name ?? '').split(/[\d(,،]/)[0].trim()
  const words = (s || String(name ?? '')).split(/\s+/).filter(Boolean)
  const two = words.slice(0, 2).join(' ')
  return two.length > 12 ? words[0] : two
}

/** Signed percent change (1 decimal), null when there is nothing to compare with. */
export const pctChange = (cur, prev) => (prev ? Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10 : null)

function ledgerOf(c, window, branchIds) {
  const events = pnlEvents({ salesOrders: c.salesOrders, batches: c.batches, movements: c.movements, stockDocs: c.stockDocs, listings: c.listings, window, branchIds, pricesIncludeVat: c.pricesIncludeVat ?? false })
  return { events, rows: ledgerRows(events, c.batches) }
}

const productText = (p) => [...both(p?.name), p?.code, ...(p?.aliases ?? [])]

// ── P&L ─────────────────────────────────────────────────────────────────────

/**
 * The P&L tab. c = collections {salesOrders, batches, movements, stockDocs, listings, products}.
 * → { kpis, prevSales, deltaPct, products (all, gross desc), table (filtered by q / view), bars, categories, empty }
 * Invariant: Σ products (revenue, cost, gross) = kpis (sales, cost, gross); Σ batch rows of a product = its row.
 */
export function pnlReport(c, { window, branchIds, view = 'product', q = '' }) {
  const productsById = new Map(c.products.map((p) => [p.id, p]))
  const { events, rows } = ledgerOf(c, window, branchIds)
  const kpis = pnlKpis(rows, events, c.batches)
  const prev = ledgerOf(c, previousWindow(window), branchIds)
  const prevSales = rollUp(prev.rows, 'overall').revenue
  const sold = rows.filter((r) => r.qty > 0)
  const batchesOf = new Map()
  for (const r of sold) batchesOf.set(r.productId, (batchesOf.get(r.productId) ?? 0) + 1)
  const products = productRows(sold)
    .map((r) => ({ ...r, batches: batchesOf.get(r.productId) ?? 0, tone: marginTone(r.grossMarginPct) }))
    .sort((a, b) => b.gross - a.gross || b.revenue - a.revenue || String(a.productId).localeCompare(String(b.productId)))
  const batchById = new Map(c.batches.map((b) => [b.id, b]))
  const hit = (productId, batchIds = []) => matches(q, [...productText(productsById.get(productId)), ...batchIds])
  let table
  if (view === 'batch') {
    table = sold
      .map((r) => ({ ...r, key: r.batchId, gross: grossOf(r), grossMarginPct: marginPct(grossOf(r), r.revenue), expiry: batchById.get(r.batchId)?.expiry ?? null }))
      .map((r) => ({ ...r, tone: marginTone(r.grossMarginPct) }))
      .filter((r) => hit(r.productId, [r.batchId]))
      .sort((a, b) => b.gross - a.gross || a.batchId.localeCompare(b.batchId))
  } else if (view === 'month') {
    const byMonth = ledgerRows(events, c.batches, { byMonth: true }).filter((r) => (r.qty > 0 || r.writeOffQty > 0) && hit(r.productId, [r.batchId]))
    table = rollUp(byMonth, 'period')
      .map((r) => ({ ...r, key: r.period, gross: grossOf(r), grossMarginPct: marginPct(grossOf(r), r.revenue) }))
      .map((r) => ({ ...r, tone: marginTone(r.grossMarginPct) }))
      .sort((a, b) => b.period.localeCompare(a.period))
  } else {
    const batchIdsOf = new Map()
    for (const r of sold) batchIdsOf.set(r.productId, [...(batchIdsOf.get(r.productId) ?? []), r.batchId])
    table = products.map((r) => ({ ...r, key: r.productId })).filter((r) => hit(r.productId, batchIdsOf.get(r.productId)))
  }
  const bars = topN(products.filter((r) => r.gross > 0), 'gross', 5).filter((x) => x.key !== 'other').map((x) => ({ productId: x.key, value: x.value }))
  return { kpis, prevSales, deltaPct: pctChange(kpis.sales, prevSales), products, table, bars, categories: categoryShares(products, productsById), empty: sold.length === 0 }
}

/**
 * Profit by category for the donut: categories by gross (desc); the ring holds the positive ones (top 4 + the rest
 * as 'other' when there are more than 5), shares sum to 100. lowest = the category with the least gross; lossOn =
 * the product with the biggest loss in it (null when none lost money).
 */
export function categoryShares(products, productsById) {
  const groups = new Map()
  for (const r of products) {
    const p = productsById.get(r.productId)
    const key = p?.category?.en ?? 'other'
    const g = groups.get(key) ?? { key, name: p?.category ?? null, gross: 0, rows: [] }
    g.gross += r.gross
    g.rows.push(r)
    groups.set(key, g)
  }
  const all = [...groups.values()].sort((a, b) => b.gross - a.gross || a.key.localeCompare(b.key))
  const positive = all.filter((g) => g.gross > 0)
  let slices = positive.map((g) => ({ key: g.key, name: g.name, value: g.gross }))
  if (slices.length > 5) slices = [...slices.slice(0, 4), { key: 'other', name: null, value: slices.slice(4).reduce((s, g) => s + g.value, 0) }]
  const shares = donutShares(slices.map((s) => s.value))
  slices = slices.map((s, i) => ({ ...s, share: shares[i] }))
  const lowest = all.at(-1) ?? null
  const loser = lowest ? [...lowest.rows].sort((a, b) => a.gross - b.gross)[0] : null
  return {
    slices,
    lowest: lowest && all.length > 1 ? { key: lowest.key, name: lowest.name } : null,
    lossOn: loser && loser.gross < 0 ? loser.productId : null,
  }
}

// ── P&L by batch ────────────────────────────────────────────────────────────

/**
 * One product's batches. rows = batches with sales or write-offs in the window, plus live batches still in stock;
 * nearest expiry first (FEFO). summary = the P&L product row itself (same function, same rows): invariant I3.
 * status: 'soldOut' | 'offer' | 'inStock' | 'expired' (written off in the window).
 */
export function byBatchReport(c, { productId, window, branchIds, received = receivedQty(c.movements) }) {
  const { events, rows } = ledgerOf(c, window, branchIds)
  const mine = rows.filter((r) => r.productId === productId)
  const sold = mine.filter((r) => r.qty > 0)
  const summary = productRows(sold)[0] ?? { productId, qty: 0, revenue: 0, cost: 0, fees: 0, writeOffQty: 0, writeOffLoss: 0, gross: 0, grossMarginPct: null }
  const rowById = new Map(mine.map((r) => [r.batchId, r]))
  const dealListing = new Map()
  for (const l of c.listings ?? []) if (l.isDeal && l.status !== 'ended') for (const id of l.batchIds ?? []) dealListing.set(id, l)
  const scoped = c.batches.filter((b) => b.productId === productId && (!branchIds || branchIds.includes(b.branchId)))
  const shown = scoped.filter((b) => rowById.has(b.id) || isLive(b))
  const out = shown.map((b) => {
    const r = rowById.get(b.id) ?? { qty: 0, revenue: 0, cost: 0, writeOffQty: 0, writeOffLoss: 0 }
    const listing = dealListing.get(b.id) ?? null
    const offer = b.qtyOnHand > 0 && (listing != null || b.dealPriceHalalas != null)
    const status = (r.writeOffQty > 0 && r.qty === 0) || b.status === 'expired' ? 'expired' : b.qtyOnHand === 0 ? 'soldOut' : offer ? 'offer' : 'inStock'
    return {
      batchId: b.id, branchId: b.branchId, receivedAt: b.receivedAt ?? null, expiry: b.expiry ?? null,
      qty: r.qty, revenue: r.revenue, cost: r.cost, gross: grossOf(r), writeOffQty: r.writeOffQty, writeOffLoss: r.writeOffLoss,
      avgPrice: r.qty ? Math.round(r.revenue / r.qty) : null, listPrice: b.priceHalalas ?? null, unitCost: b.costHalalas ?? 0,
      received: received.get(b.id) ?? r.qty + b.qtyOnHand, onHand: b.qtyOnHand, offered: offer ? (listing?.qtyListed ?? b.qtyOnHand) : null, status,
    }
  }).sort((a, b) => String(a.expiry).localeCompare(String(b.expiry)) || a.batchId.localeCompare(b.batchId))
  const lossRow = out.find((r) => r.qty > 0 && r.gross < 0) ?? null
  let lossAlert = null
  if (lossRow) {
    const ev = { sales: events.sales.filter((s) => s.batchId === lossRow.batchId), writeOffs: [] }
    const { saved } = dealSavings(ev, c.batches)
    lossAlert = { batchId: lossRow.batchId, price: lossRow.avgPrice, expiry: lossRow.expiry, wouldLose: lossRow.qty * lossRow.unitCost, saved }
  }
  const expiryLoss = mine.reduce((s, r) => s + r.writeOffLoss, 0)
  return { summary, rows: out, batchesSold: sold.length, lossAlert, expiryLoss }
}

// ── Stock ageing ────────────────────────────────────────────────────────────

/**
 * The Stock age tab (not windowed: stock now). rows of the table = batches of slow / not-moving products.
 * kpis: value (= Dashboard stock value), products, branches, avgAgeDays, over6 {value, pct}, staleProducts.
 */
export function ageingReport(c, { today, branchIds, q = '', sort = 'oldest', staleDays = STALE_DAYS, slowPct = SLOW_PCT }) {
  const productsById = new Map(c.products.map((p) => [p.id, p]))
  const rows = ageingRows(c.batches, c.movements, { today, branchIds, staleDays, slowPct })
  const k = ageingKpis(rows)
  const buckets = ageBuckets(rows)
  const shares = donutShares(buckets.map((b) => b.value))
  const older = buckets.find((b) => b.key === 'older')
  const stale = new Map()
  for (const r of rows.filter((x) => x.pace === 'stale')) {
    const g = stale.get(r.productId) ?? { productId: r.productId, value: 0, oldestDays: 0 }
    g.value += r.value
    g.oldestDays = Math.max(g.oldestDays, r.ageDays)
    stale.set(r.productId, g)
  }
  const bars = topN([...stale.values()], 'value', 5, (r) => r.productId).filter((x) => x.key !== 'other').map((x) => ({ productId: x.key, value: x.value, oldestDays: x.row.oldestDays }))
  const receivedAt = new Map(c.batches.map((b) => [b.id, b.receivedAt ?? null]))
  const table = rows
    .filter((r) => r.pace !== 'moving' && matches(q, [...productText(productsById.get(r.productId)), r.batchId]))
    .map((r) => ({ ...r, key: r.batchId, receivedAt: receivedAt.get(r.batchId), lastSaleDays: r.lastSaleAt ? Math.round((parseISO(today) - parseISO(r.lastSaleAt)) / DAY) : null }))
    .sort(sort === 'value' ? (a, b) => b.value - a.value || a.batchId.localeCompare(b.batchId) : (a, b) => b.ageDays - a.ageDays || a.batchId.localeCompare(b.batchId))
  return {
    kpis: {
      value: k.value, products: new Set(rows.map((r) => r.productId)).size, branches: new Set(rows.map((r) => r.branchId)).size,
      avgAgeDays: k.avgAgeDays, over6: { value: older.value, pct: k.value ? Math.round((older.value / k.value) * 1000) / 10 : 0 }, staleProducts: k.staleProducts,
    },
    buckets: buckets.map((b, i) => ({ ...b, share: shares[i] })),
    bars,
    table,
    empty: rows.length === 0,
  }
}

// ── Expiry losses ───────────────────────────────────────────────────────────

/**
 * The Expiry losses tab. Stats 1/2/4 are windowed; stat 3 and the charts look 90 days ahead from today.
 * kpis.expiryLoss = the P&L stat 4 (same pnlKpis); lossSharePct = expiryLoss ÷ P&L sales.
 */
export function expiryReport(c, { window, today, branchIds, q = '', sort = 'loss', days = 90 }) {
  const productsById = new Map(c.products.map((p) => [p.id, p]))
  const { events, rows } = ledgerOf(c, window, branchIds)
  const k = pnlKpis(rows, events, c.batches)
  const all = expiryRows(events, c.batches)
  const savings = dealSavings(events, c.batches)
  const dealBatches = [...new Set(events.sales.filter((s) => s.isDeal).map((s) => s.batchId))]
  const soon = expiringSoon(c.batches, { today, days, listings: c.listings, branchIds })
  const byProduct = new Map()
  for (const r of soon.rows) {
    const g = byProduct.get(r.productId) ?? { productId: r.productId, value: 0, nearest: r.expiry }
    g.value += r.value
    if (r.expiry < g.nearest) g.nearest = r.expiry
    byProduct.set(r.productId, g)
  }
  const bars = topN([...byProduct.values()], 'value', 5, (r) => r.productId).filter((x) => x.key !== 'other').map((x) => ({ productId: x.key, value: x.value, nearest: x.row.nearest }))
  const shares = donutShares(soon.byMonth.map((m) => m.value))
  const months = soon.byMonth.slice(0, 5).map((m, i) => ({ ...m, share: shares[i] }))
  const batchById = new Map(c.batches.map((b) => [b.id, b]))
  const table = all
    .filter((r) => matches(q, [...productText(productsById.get(r.productId)), r.batchId]))
    .map((r) => {
      const b = batchById.get(r.batchId)
      return { ...r, key: `${r.kind}-${r.batchId}-${r.docId ?? ''}`, unitCost: b?.costHalalas ?? 0, listPrice: b?.priceHalalas ?? null, avgPrice: r.kind === 'deal' && r.qty ? Math.round(r.revenue / r.qty) : null }
    })
    .sort(sort === 'date' ? (a, b) => String(a.expiry).localeCompare(String(b.expiry)) || b.loss - a.loss : () => 0)
  return {
    kpis: {
      expiryLoss: k.expiryLoss, expiredBatches: k.expiredBatches, saved: savings.saved, dealBatches: dealBatches.length,
      dealProductId: dealBatches.length === 1 ? batchById.get(dealBatches[0])?.productId ?? null : null,
      expiring: soon.value, expiringCount: soon.count, needOffer: soon.withoutListing,
      lossSharePct: k.sales ? Math.round((k.expiryLoss / k.sales) * 1000) / 10 : null, sales: k.sales,
    },
    bars,
    months,
    thisMonth: soon.byMonth.find((m) => m.month === hijriMonthKey(today))?.value ?? 0,
    expiringTotal: soon.value,
    table,
    empty: all.length === 0 && soon.count === 0 && k.sales === 0,
  }
}

// ── export ──────────────────────────────────────────────────────────────────

/** Which export report the dialog preselects for a tab + view. */
export function defaultExportReport(tab, view = 'product') {
  if (tab === 'ageing') return 'ageing'
  if (tab === 'expiry') return 'expiry'
  return view === 'batch' ? 'pnlBatch' : view === 'month' ? 'pnlMonth' : 'pnlProduct'
}

/** Rows per printed A4 page (formal layout, one line per row) and the page count of a report. */
export const PRINT_ROWS_PER_PAGE = 22
export const printPages = (rowCount) => Math.max(1, Math.ceil((rowCount + 2) / PRINT_ROWS_PER_PAGE))

/**
 * The data of one export (CSV and print share it). report ∈ EXPORT_REPORTS.
 * → { report, rows, totals? } with the same rows the screens show (unfiltered by search).
 */
export function exportData(c, { report, window, today, branchIds }) {
  if (report === 'ageing') {
    const r = ageingReport(c, { today, branchIds })
    const all = ageingRows(c.batches, c.movements, { today, branchIds, staleDays: STALE_DAYS, slowPct: SLOW_PCT })
    return { report, rows: r.table, totals: { value: r.kpis.value, listed: r.table.reduce((s, x) => s + x.value, 0), batches: all.length } }
  }
  if (report === 'expiry') {
    const r = expiryReport(c, { window, today, branchIds })
    return { report, rows: r.table, totals: { expiryLoss: r.kpis.expiryLoss, saved: r.kpis.saved } }
  }
  const view = report === 'pnlBatch' ? 'batch' : report === 'pnlMonth' ? 'month' : 'product'
  const r = pnlReport(c, { window, branchIds, view })
  return { report, rows: r.table, totals: r.kpis }
}
