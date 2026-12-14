import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import * as V from '@/lib/domain/providers-view'
import * as R from '@/lib/domain/reports'

const require = createRequire(import.meta.url)
const seed = (n) => require(`../../data/seed/${n}.json`)
const TODAY = '2026-12-10'
const d = {
  providers: seed('providers'), pos: seed('purchaseOrders'), sos: seed('salesOrders'), invoices: seed('invoices'), payments: seed('payments'),
  ratings: seed('ratings'), org: seed('org'), batches: seed('batches'), movements: seed('movements'), stockDocs: seed('stockDocs'), listings: seed('listings'),
}
const w = V.periodWindow('m6', TODAY)

describe('tabs', () => {
  it('12 suppliers (2 preferred), 18 buyers, 20 in the directory', () => {
    const sup = d.providers.filter((p) => V.isSupplier(p, d.pos))
    expect(sup).toHaveLength(12)
    expect(d.providers.filter((p) => V.isBuyer(p, d.sos))).toHaveLength(18)
    expect(d.providers.filter((p) => V.isDirectory(p, d.pos))).toHaveLength(20)
    expect(sup.filter((p) => V.supplierStatus(p) === 'preferred')).toHaveLength(2)
    expect(V.supplierStatus(d.providers.find((p) => p.id === 'prv-al-riaya-trading'))).toBe('watch')
  })

  it('detail variants', () => {
    const by = (id) => d.providers.find((p) => p.id === id)
    expect(V.detailVariant(by('prv-al-waha'), d)).toBe('supplier')
    expect(V.detailVariant(by('prv-al-basma'), d)).toBe('buyer')
    expect(V.detailVariant(by('prv-al-mada'), d)).toBe('directory')
  })
})

describe('I buy from', () => {
  const rows = d.providers.filter((p) => V.isSupplier(p, d.pos)).map((p) => V.supplierRow(p, { pos: d.pos, invoices: d.invoices, window: w }))
  it('Al Waha: 6 POs (no drafts), latest PO-1448-125, purchases = its invoices in the window', () => {
    const waha = rows.find((r) => r.id === 'prv-al-waha')
    expect(waha).toMatchObject({ poCount: 6, lastPoId: 'PO-1448-125', status: 'preferred', rating: 4.7, onTimePct: 93 })
    expect(waha.purchasesHalalas).toBe(3966695)
  })
  it('stats: Σ rows = purchases, 39 shipments 95% on time, 37 ratings ★ 4.3', () => {
    const k = V.supplierKpis(rows, { pos: d.pos, invoices: d.invoices, ratings: d.ratings, orgId: d.org.id, window: w })
    expect(k).toMatchObject({ count: 12, preferred: 2, shipments: 39, onTimePct: 95, ratingsCount: 37, avgRating: 4.3 })
    expect(rows.reduce((s, r) => s + r.purchasesHalalas, 0)).toBe(k.purchases)
  })
})

describe('They buy from me', () => {
  const ev = R.pnlEvents({ salesOrders: d.sos, batches: d.batches, movements: d.movements, stockDocs: d.stockDocs, listings: d.listings, window: w })
  const sales = V.salesByBuyer(ev, d.batches)
  const rows = d.providers.filter((p) => V.isBuyer(p, d.sos)).map((p) => V.buyerRow(p, { sos: d.sos, invoices: d.invoices, payments: d.payments, sales, today: TODAY }))

  it('sales = the Reports P&L sales of the window, and Σ per buyer = the total', () => {
    const k = R.pnlKpis(R.ledgerRows(ev, d.batches), ev, d.batches)
    expect(V.salesTotal(ev, d.batches)).toBe(k.sales)
    expect(k.sales).toBe(4371943)
    expect(rows.reduce((s, r) => s + r.salesHalalas, 0)).toBe(k.sales)
  })
  it('Al Shifa row and the late payer', () => {
    expect(rows.find((r) => r.id === 'prv-al-shifa')).toMatchObject({ soCount: 6, lastSoId: 'SO-1448-074', salesHalalas: 500750 })
    expect(rows.find((r) => r.id === 'prv-al-riaya-dispensary')).toMatchObject({ status: 'late', overdue: { count: 1, days: 10, balance: 51800 } })
  })
  it('stats', () => {
    const k = V.buyerKpis(rows, { sos: d.sos, invoices: d.invoices, payments: d.payments, salesNow: V.salesTotal(ev, d.batches), salesBefore: 0, today: TODAY })
    expect(k).toMatchObject({ count: 18, newThisMonth: 0, deltaPct: null, returning: 10, returningPct: 71, paidInvoices: 35 })
  })
})

describe('directory', () => {
  it('20 on Nabdi, all cover our products, 19 verified, 4 near Riyadh', () => {
    const rows = d.providers.filter((p) => V.isDirectory(p, d.pos)).map(V.directoryRow)
    expect(V.directoryKpis(rows, { orgCity: d.org.city })).toMatchObject({ count: 20, cover: 20, verified: 19, verifiedPct: 95, near: 4 })
    expect(V.filterRows(rows, { q: 'المدى', searchSells: true })).toHaveLength(1)
    expect(V.filterRows(rows, { city: 'Riyadh' }).every((r) => r.city.en === 'Riyadh')).toBe(true)
  })
})

describe('detail', () => {
  const waha = d.providers.find((p) => p.id === 'prv-al-waha')
  const h = V.supplierHistory(waha, { pos: d.pos, invoices: d.invoices, payments: d.payments, ratings: d.ratings, today: TODAY })
  it('history newest first; PO-116 is the only one to rate; PO-125 is on the way', () => {
    expect(h.map((x) => x.id)).toEqual(['PO-1448-125', 'PO-1448-116', 'PO-1448-114', 'PO-1448-109', 'PO-1448-097', 'PO-1448-088'])
    expect(h.filter((x) => x.ratable).map((x) => x.id)).toEqual(['PO-1448-116'])
    expect(h[0].arrival).toEqual({ kind: 'onTheWay', date: '2026-12-10' })
    expect(h[1].arrival).toMatchObject({ kind: 'arrived', lateDays: 1 })
    expect(h[3]).toMatchObject({ rating: 5, totalHalalas: 506000 })
  })
  it('stats and joined year', () => {
    expect(V.supplierDetailStats(waha, h, { invoices: d.invoices, ratings: d.ratings, orgId: d.org.id, window: w })).toMatchObject({ poCount: 6, purchasesHalalas: 3966695, rating: 4.7, ratingsCount: 41 })
    expect(V.joinedYear(waha)).toBe(1445)
    expect(V.relativeDay('2026-12-09', TODAY)).toBe('yesterday')
  })
})
