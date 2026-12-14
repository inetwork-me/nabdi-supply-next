// Reports view helpers on the full seed (WAVE5 map §3.T invariants that the screens rely on).
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import * as V from '@/lib/domain/reports-view'
import { rollUp } from '@/lib/domain/pnl'
import { exportTable } from '@/components/reports/export-table'

const require = createRequire(import.meta.url)
const seed = (n) => require(`../../data/seed/${n}.json`)
const TODAY = '2026-12-10'
const c = { salesOrders: seed('salesOrders'), batches: seed('batches'), movements: seed('movements'), stockDocs: seed('stockDocs'), listings: seed('listings'), products: seed('products') }
const ALL = seed('org').branches.map((b) => b.id)
const { window: W } = V.periodWindow({}, TODAY)
const sum = (rows, k) => rows.reduce((s, r) => s + (r[k] ?? 0), 0)

describe('period filter', () => {
  it('defaults to the last 6 closed Hijri months', () => {
    expect(V.periodWindow({}, TODAY)).toMatchObject({ period: 'm6', error: null, window: { from: '2026-06-16', to: '2026-12-09' } })
    expect(V.periodWindow({ period: 'nope' }, TODAY).period).toBe('m6')
  })
  it('custom range: valid, reversed, in the future', () => {
    expect(V.periodWindow({ period: 'custom', from: '2026-10-01', to: '2026-11-30' }, TODAY)).toMatchObject({ period: 'custom', window: { from: '2026-10-01', to: '2026-11-30' } })
    expect(V.periodWindow({ period: 'custom', from: '2026-11-30', to: '2026-10-01' }, TODAY)).toMatchObject({ period: 'm6', error: 'periodInvalid' })
    expect(V.periodWindow({ period: 'custom', from: '2026-11-30', to: '2026-12-20' }, TODAY).error).toBe('periodInFuture')
  })
  it('branch scope stays inside the user branches', () => {
    expect(V.branchScope('br-olaya', ALL)).toEqual(['br-olaya'])
    expect(V.branchScope('br-elsewhere', ALL)).toEqual(ALL)
    expect(V.branchScope('all', ALL)).toEqual(ALL)
  })
})

describe('P&L ties (§3.T)', () => {
  const r = V.pnlReport(c, { window: W, branchIds: ALL })
  it('the seed figures (decision 56): sales 43,719.43 · cost 34,631.20 · gross 9,088.23 · expiry 2,190.00 from 4', () => {
    expect(r.kpis).toMatchObject({ sales: 4371943, cost: 3463120, gross: 908823, marginPct: 20.8, expiryLoss: 219000, expiredBatches: 4 })
  })
  it('I1: Σ product rows = stats 1–3, for every branch', () => {
    for (const ids of [ALL, ...ALL.map((b) => [b])]) {
      const x = V.pnlReport(c, { window: W, branchIds: ids })
      expect([sum(x.products, 'revenue'), sum(x.products, 'cost'), sum(x.products, 'gross')]).toEqual([x.kpis.sales, x.kpis.cost, x.kpis.gross])
    }
  })
  it('the branch filter changes the numbers and the branches add up', () => {
    const per = ALL.map((b) => V.pnlReport(c, { window: W, branchIds: [b] }).kpis.sales)
    expect(per.reduce((s, v) => s + v, 0)).toBe(r.kpis.sales)
    expect(per.some((v) => v !== r.kpis.sales)).toBe(true)
  })
  it('no previous figures → no comparison', () => {
    expect(r.prevSales).toBe(0)
    expect(r.deltaPct).toBeNull()
  })
  it('batch and month views sum to the stats', () => {
    const b = V.pnlReport(c, { window: W, branchIds: ALL, view: 'batch' })
    const m = V.pnlReport(c, { window: W, branchIds: ALL, view: 'month' })
    expect(sum(b.table, 'gross')).toBe(r.kpis.gross)
    expect(sum(m.table, 'revenue')).toBe(r.kpis.sales)
    expect(sum(m.table, 'writeOffLoss')).toBe(r.kpis.expiryLoss + r.kpis.otherLoss)
  })
  it('search filters the table, not the stats', () => {
    const x = V.pnlReport(c, { window: W, branchIds: ALL, q: 'B-2609-0233' })
    expect(x.table.map((t) => t.productId)).toEqual(['prd-gauze'])
    expect(x.kpis).toEqual(r.kpis)
  })
  it('donut shares add to 100; bars are the top 5 by gross, highest first', () => {
    expect(r.categories.slices.reduce((s, x) => s + x.share, 0)).toBe(100)
    expect(r.bars).toHaveLength(5)
    expect(r.bars[0].value).toBe(Math.max(...r.products.map((p) => p.gross)))
  })
})

describe('P&L by batch (§3.T I2/I3)', () => {
  const pnl = V.pnlReport(c, { window: W, branchIds: ALL })
  const b = V.byBatchReport(c, { productId: 'prd-gauze', window: W, branchIds: ALL })
  const row = pnl.products.find((p) => p.productId === 'prd-gauze')
  it('summary = the P&L product row (155 boxes, 2,958.00, 2,905.00, +53.00, 1.8%)', () => {
    for (const k of ['qty', 'revenue', 'cost', 'gross', 'grossMarginPct']) expect(b.summary[k]).toBe(row[k])
    expect(b.summary).toMatchObject({ qty: 155, revenue: 295800, cost: 290500, gross: 5300, grossMarginPct: 1.8 })
    expect(b.batchesSold).toBe(row.batches)
  })
  it('Σ batch rows = the product row', () => {
    expect([sum(b.rows, 'qty'), sum(b.rows, 'revenue'), sum(b.rows, 'cost'), sum(b.rows, 'gross')]).toEqual([row.qty, row.revenue, row.cost, row.gross])
    expect(rollUp(b.rows.filter((x) => x.qty > 0)).revenue).toBe(row.revenue)
  })
  it('the deal batch: offer badge, loss alert, saved = Expiry stat 2', () => {
    const deal = b.rows.find((x) => x.batchId === 'B-2609-0233')
    expect(deal).toMatchObject({ status: 'offer', qty: 90, gross: -5400, avgPrice: 1840, offered: 180 })
    expect(b.lossAlert).toEqual({ batchId: 'B-2609-0233', price: 1840, expiry: '2026-12-25', wouldLose: 171000, saved: 165600 })
    expect(V.expiryReport(c, { window: W, today: TODAY, branchIds: ALL }).kpis.saved).toBe(b.lossAlert.saved)
  })
  it('rows sell nearest-expiry first', () => {
    const exp = b.rows.map((x) => x.expiry)
    expect([...exp].sort()).toEqual(exp)
  })
})

describe('Expiry and ageing', () => {
  const pnl = V.pnlReport(c, { window: W, branchIds: ALL })
  const e = V.expiryReport(c, { window: W, today: TODAY, branchIds: ALL })
  it('I4/I5: Expiry stat 1 = P&L stat 4 = Σ expired rows; stat 4 = stat 1 ÷ sales', () => {
    expect(e.kpis.expiryLoss).toBe(pnl.kpis.expiryLoss)
    expect(sum(e.table.filter((r) => r.kind === 'expired'), 'loss')).toBe(e.kpis.expiryLoss)
    expect(e.kpis.lossSharePct).toBe(Math.round((pnl.kpis.expiryLoss / pnl.kpis.sales) * 1000) / 10)
    expect(e.kpis).toMatchObject({ saved: 165600, dealBatches: 1, dealProductId: 'prd-gauze' })
  })
  it('rows: 4 expired write-offs + the gauze deal; biggest loss first', () => {
    expect(e.table.map((r) => [r.kind, r.batchId, r.loss])).toEqual([
      ['expired', 'B-2511-0090', 98000], ['expired', 'B-2512-0130', 46000], ['expired', 'B-2510-0412', 42000],
      ['expired', 'B-2605-0112', 33000], ['deal', 'B-2609-0233', 5400],
    ])
    expect(e.months.reduce((s, m) => s + m.share, 0)).toBe(100)
  })
  it('I9: ageing stat 1 = stock value 1,284,021.53; buckets add up; table holds only slow / not-moving batches', () => {
    const a = V.ageingReport(c, { today: TODAY, branchIds: ALL })
    expect(a.kpis.value).toBe(128402153)
    expect(sum(a.buckets, 'value')).toBe(a.kpis.value)
    expect(a.buckets.reduce((s, b) => s + b.share, 0)).toBe(100)
    expect(a.table.every((r) => r.pace !== 'moving')).toBe(true)
    expect(a.table[0].ageDays).toBeGreaterThanOrEqual(a.table.at(-1).ageDays)
  })
})

describe('export', () => {
  const t = (k, v) => (v ? `${k}${JSON.stringify(v)}` : k)
  it('CSV table of the P&L by product: totals = the stats, fees column present', () => {
    const d = V.exportData(c, { report: 'pnlProduct', window: W, today: TODAY, branchIds: ALL })
    const products = Object.fromEntries(c.products.map((p) => [p.id, p]))
    const tb = exportTable({ ...d, productsById: products }, { t, locale: 'ar', mode: 'csv' })
    expect(tb.head).toContain('export.cols_proposed.fees')
    expect(tb.total.slice(-6)).toEqual([sum(d.rows, 'qty'), '43719.43', '34631.20', '9088.23', '20.8', '0.00'])
  })
  it('every report builds; page count grows with rows', () => {
    for (const report of V.EXPORT_REPORTS) expect(V.exportData(c, { report, window: W, today: TODAY, branchIds: ALL }).rows.length).toBeGreaterThan(0)
    expect(V.printPages(0)).toBe(1)
    expect(V.printPages(100)).toBeGreaterThan(V.printPages(10))
  })
  it('short chart labels', () => {
    expect(V.shortLabel('شاش معقم 10×10 سم (100)')).toBe('شاش معقم')
    expect(V.shortLabel('Oxygen mask, adult')).toBe('Oxygen mask')
  })
})
