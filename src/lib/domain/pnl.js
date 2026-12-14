/**
 * Batch P&L. All money is integer halalas; each line is rounded once, then lines are summed.
 * Rule (brief §6): profit per batch = (sale price − batch cost) × qty − fees − write-off loss.
 * Revenue is always net of VAT: a sale line with pricesIncludeVat uses netFromGross(round(qty × price)) per line.
 */
import { netFromGross } from '@/lib/money'

/** Margin in percent of revenue, one decimal; null when there is no revenue. */
export function marginPct(profit, revenue) {
  if (!revenue) return null
  return Math.round((profit / revenue) * 1000) / 10
}

function emptyRow(extra) {
  return { qty: 0, revenue: 0, cost: 0, fees: 0, writeOffQty: 0, writeOffLoss: 0, expiryLoss: 0, otherLoss: 0, profit: 0, marginPct: null, ...extra }
}
function finish(row) {
  row.profit = row.revenue - row.cost - row.fees - row.writeOffLoss
  row.marginPct = marginPct(row.profit, row.revenue)
  return row
}

/**
 * Per-batch P&L rows.
 * - sale line: revenue = round(qty × priceHalalas), cost = round(qty × batch.costHalalas), fees = feesHalalas (line total).
 *   With line.pricesIncludeVat (or the pricesIncludeVat option as the default for every line) the price is gross:
 *   revenue = netFromGross(round(qty × priceHalalas)), so VAT never counts as revenue or profit.
 * - write-off: loss = round(qty × batch.costHalalas), qty not counted as sold. The loss is also split by kind:
 *   expiryLoss (kind 'expired' or no kind) and otherLoss (damaged, recalled, count shortage); writeOffLoss = both.
 * - profit = revenue − cost − fees − writeOffLoss; marginPct = profit / revenue (1 decimal, null without revenue).
 * With `periodOf(at)` the rows are split per batch and period (row.period), ready for rollUp(…, 'period').
 * Throws when a sale or write-off names an unknown batch.
 * @returns {{batchId, productId, period?, qty, revenue, cost, fees, writeOffQty, writeOffLoss, profit, marginPct}[]}
 */
export function batchPnl({ sales = [], batches = [], writeOffs = [], periodOf, pricesIncludeVat = false } = {}) {
  const byId = new Map(batches.map((b) => [b.id, b]))
  const rows = new Map()
  const rowFor = (batchId, productId, at) => {
    const b = byId.get(batchId)
    if (!b) throw new Error(`batchPnl: unknown batch ${batchId}`)
    const period = periodOf ? periodOf(at) : undefined
    const k = periodOf ? `${batchId}|${period}` : batchId
    if (!rows.has(k)) rows.set(k, emptyRow({ batchId, productId: productId ?? b.productId, ...(periodOf ? { period } : {}) }))
    return { row: rows.get(k), cost: b.costHalalas ?? 0 }
  }
  for (const s of sales) {
    const { row, cost } = rowFor(s.batchId, s.productId, s.at)
    row.qty += s.qty
    const gross = Math.round(s.qty * s.priceHalalas)
    row.revenue += (s.pricesIncludeVat ?? pricesIncludeVat) ? netFromGross(gross) : gross
    row.cost += Math.round(s.qty * cost)
    row.fees += Math.round(s.feesHalalas ?? 0)
  }
  for (const w of writeOffs) {
    const { row, cost } = rowFor(w.batchId, w.productId, w.at)
    const loss = Math.round(w.qty * cost)
    row.writeOffQty += w.qty
    row.writeOffLoss += loss
    if (!w.kind || w.kind === 'expired') row.expiryLoss += loss
    else row.otherLoss += loss
  }
  return [...rows.values()].map(finish)
}

const SUM = ['qty', 'revenue', 'cost', 'fees', 'writeOffQty', 'writeOffLoss', 'expiryLoss', 'otherLoss']

/**
 * Roll batch rows up. by: 'product' → [{productId, …}], 'period' → [{period, …}], 'overall' → one row object.
 * Sums qty, revenue, cost, fees and write-offs; profit and marginPct are recomputed from the sums (never averaged).
 * For 'period' the key is periodOf(row) when given, else row.period. Groups keep first-seen order.
 */
export function rollUp(rows = [], by = 'overall', { periodOf } = {}) {
  if (by === 'overall') {
    const out = emptyRow()
    for (const r of rows) for (const f of SUM) out[f] += r[f] ?? 0
    return finish(out)
  }
  if (by !== 'product' && by !== 'period') throw new Error(`rollUp: unknown grouping ${by}`)
  const groups = new Map()
  for (const r of rows) {
    const k = by === 'product' ? r.productId : periodOf ? periodOf(r) : r.period
    if (!groups.has(k)) groups.set(k, emptyRow(by === 'product' ? { productId: k } : { period: k }))
    const g = groups.get(k)
    for (const f of SUM) g[f] += r[f] ?? 0
  }
  return [...groups.values()].map(finish)
}
