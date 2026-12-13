import { describe, it, expect } from 'vitest'
import * as D from '@/lib/domain/dashboard'
import { describeBatches } from '@/lib/domain/stock'
import { nearExpiryView } from '@/lib/domain/stock-views'
import seedBatches from '../../data/seed/batches.json'
import seedListings from '../../data/seed/listings.json'
import settings from '../../data/seed/settings.json'

const today = '2026-12-10' // 1 Rajab 1448 (Thursday)

describe('greeting and time', () => {
  it('morning 04:00–11:59, evening otherwise', () => {
    expect(D.greetingKind(4)).toBe('morning')
    expect(D.greetingKind(11)).toBe('morning')
    expect(D.greetingKind(12)).toBe('evening')
    expect(D.greetingKind(23)).toBe('evening')
    expect(D.greetingKind(0)).toBe('evening')
    expect(D.greetingKind(3)).toBe('evening')
  })
  it('riyadhHour reads Riyadh time (UTC+3)', () => {
    expect(D.riyadhHour(new Date('2026-12-10T06:30:00Z'))).toBe(9)
    expect(D.riyadhHour(new Date('2026-12-10T21:00:00Z'))).toBe(0)
  })
  it('riyadhDate keeps the Riyadh calendar day', () => {
    expect(D.riyadhDate('2026-12-09T22:30:00Z')).toBe('2026-12-10')
    expect(D.riyadhDate('2026-12-10')).toBe('2026-12-10')
  })
})

describe('relativeDay', () => {
  it('today / tomorrow / in 2 days / yesterday / days ago / date', () => {
    expect(D.relativeDay('2026-12-10', today)).toEqual({ kind: 'today', days: 0 })
    expect(D.relativeDay('2026-12-11', today)).toEqual({ kind: 'tomorrow', days: 1 })
    expect(D.relativeDay('2026-12-12', today)).toEqual({ kind: 'inDays', days: 2 })
    expect(D.relativeDay('2026-12-09', today)).toEqual({ kind: 'yesterday', days: -1 })
    expect(D.relativeDay('2026-12-08', today)).toEqual({ kind: 'daysAgo', days: 2 })
    expect(D.relativeDay('2026-12-20', today).kind).toBe('date')
    expect(D.relativeDay('2026-12-15', today, { range: 6 })).toEqual({ kind: 'inDays', days: 5 })
    expect(D.relativeDay(null, today).kind).toBe('date')
  })
})

describe('months and periods', () => {
  it('reporting month = last closed Hijri month', () => {
    const m = D.reportingMonths(today)
    expect(m.current).toBe('1448-06')
    expect(m.previous).toBe('1448-05')
    expect(m.lastN).toEqual(['1448-01', '1448-02', '1448-03', '1448-04', '1448-05', '1448-06'])
  })
  it('shiftMonth crosses years', () => {
    expect(D.shiftMonth('1448-01', -1)).toBe('1447-12')
    expect(D.shiftMonth('1447-12', 1)).toBe('1448-01')
  })
  it('weekRange is Sunday–Saturday', () => {
    expect(D.weekRange(today)).toEqual({ start: '2026-12-06', end: '2026-12-12' })
  })
  it('pctChange and deltaTone', () => {
    expect(D.pctChange(998000, 970000)).toBe(2.9)
    expect(D.pctChange(5, 0)).toBeNull()
    expect(D.deltaTone(2)).toBe('success')
    expect(D.deltaTone(-2)).toBe('destructive')
    expect(D.deltaTone(-2, { lowerIsBetter: true })).toBe('success')
    expect(D.deltaTone(0)).toBe('secondary')
  })
})

describe('period stats', () => {
  const ps = [
    { month: '1448-06', branchId: 'a', salesHalalas: 600, cogsHalalas: 500, feesHalalas: 0, expiryLossHalalas: 0, purchasesHalalas: 700, stockValueHalalas: 1000 },
    { month: '1448-06', branchId: 'b', salesHalalas: 400, cogsHalalas: 300, feesHalalas: 10, expiryLossHalalas: 0, purchasesHalalas: 300, stockValueHalalas: 500 },
    { month: '1448-05', branchId: 'a', salesHalalas: 800, cogsHalalas: 700, feesHalalas: 0, expiryLossHalalas: 20, purchasesHalalas: 500, stockValueHalalas: 900 },
  ]
  it('sums branches, scopes by branch, profit = sales − cogs − fees − expiry loss', () => {
    const all = D.monthTotals(ps)
    expect(all['1448-06']).toMatchObject({ sales: 1000, cogs: 800, purchases: 1000, stockValue: 1500, profit: 190 })
    expect(D.monthTotals(ps, ['a'])['1448-06'].sales).toBe(600)
  })
  it('sales series, best month and profit KPI', () => {
    const totals = D.monthTotals(ps)
    const months = D.reportingMonths(today)
    const s = D.salesSeries({ totals, months })
    expect(s.series.at(-1)).toEqual({ month: '1448-06', value: 1000 })
    expect(s.current).toBe(1000)
    expect(s.delta).toBe(25)
    expect(s.isBest).toBe(true)
    const p = D.profitKpi({ totals, months })
    expect(p.value).toBe(190)
    expect(p.marginPct).toBe(19)
    expect(p.delta).toBe(137.5) // 80 → 190
  })
  it('falls back to records when a month has no periodStats', () => {
    const months = D.reportingMonths(today)
    const fallback = D.invoiceSalesByMonth([{ kind: 'sales', issuedAt: '2026-12-01T10:00:00+03:00', subtotal: 5000 }, { kind: 'purchase', issuedAt: '2026-12-01T10:00:00+03:00', subtotal: 9 }])
    expect(fallback).toEqual({ '1448-06': 5000 })
    expect(D.salesSeries({ totals: {}, fallback, months }).current).toBe(5000)
  })
})

const batch = (id, extra = {}) => ({ id, productId: 'p', branchId: 'a', qtyOnHand: 10, qtyReserved: 0, costHalalas: 100, status: 'in-stock', expiry: '2027-06-01', daysToExpiry: 200, ...extra })

describe('stock', () => {
  const rows = [
    batch('a'),
    batch('b', { status: 'listed' }),
    batch('c', { status: 'near-expiry', daysToExpiry: 15 }),
    batch('d', { status: 'near-expiry', daysToExpiry: 80, qtyReserved: 4 }),
    batch('e', { status: 'expired', daysToExpiry: -1, expiry: '2026-12-09' }),
    batch('f', { status: 'written-off' }),
    batch('g', { qtyOnHand: 0, status: 'sold-out' }),
    batch('h', { status: 'expired', daysToExpiry: -5, expiry: '2026-12-05' }),
  ]
  it('near-expiry value and count within the window', () => {
    expect(D.nearExpiry(rows, { window: 90 })).toMatchObject({ count: 2, value: 2000 })
    expect(D.nearExpiry(rows, { window: 30 }).count).toBe(1)
  })
  it('expiring within 30 days excludes expired', () => {
    expect(D.expiringWithin(rows, 30)).toEqual({ count: 1, value: 1000 })
  })
  it('latest expired batch first', () => {
    const e = D.expiredBatches(rows)
    expect(e.count).toBe(2)
    expect(e.latest.id).toBe('e')
  })
  it('stock by status: reserved split out, expired/written-off/sold-out excluded', () => {
    expect(D.stockByStatus(rows)).toEqual({ inStock: 1000, listed: 1000, reserved: 400, nearExpiry: 1600, total: 4000 })
  })
  it('rounded shares add up to 100', () => {
    expect(D.roundedShares([1, 1, 1])).toEqual([34, 33, 33])
    expect(D.roundedShares([0, 0])).toEqual([0, 0])
  })
  it('listed target adds the open list recommendations at cost', () => {
    const byStatus = { listed: 1000, total: 10000 }
    expect(D.listedTarget({ byStatus, recommendations: [{ status: 'open', type: 'list', action: { qty: 10, costHalalas: 100 } }] })).toBe(20)
    expect(D.listedTarget({ byStatus, recommendations: [] })).toBeNull()
  })
  it('listed value of active listings only', () => {
    expect(D.listedValue([{ status: 'active', qtyListed: 2, priceHalalas: 500 }, { status: 'draft', qtyListed: 9, priceHalalas: 500 }])).toBe(1000)
  })
  it('stock alerts: reorder products, lowest cover first, progress vs reorder point', () => {
    const p = (id, extra) => ({ productId: id, status: 'reorder', onHand: 40, free: 40, coverDays: 10, product: { id, avgDaily30: 4, reorderPoint: 120, ...extra } })
    const a = D.stockAlerts([p('x'), { ...p('y'), coverDays: 3 }, { ...p('z', { reorderPoint: undefined }), coverDays: 5 }, { ...p('ok'), status: 'in-stock' }], { safetyStockDays: 7, leadTimeDays: 3 })
    expect(a.count).toBe(3)
    expect(a.rows.map((r) => r.productId)).toEqual(['y', 'z', 'x'])
    expect(a.rows[2]).toMatchObject({ qty: 40, limit: 120, days: 10, progress: 33 })
    expect(a.rows[1]).toMatchObject({ limit: null, progress: 100 }) // 10 days ÷ (3 + 7)
  })
})

describe('purchasing', () => {
  const rfqs = [
    { id: 'R1', direction: 'mine', status: 'offers-in', branchId: 'a', closesAt: '2026-12-12' },
    { id: 'R2', direction: 'mine', status: 'sent', branchId: 'a', closesAt: '2026-12-10' },
    { id: 'R3', direction: 'mine', status: 'closed', branchId: 'a', closesAt: '2026-12-12' },
    { id: 'R4', direction: 'mine', status: 'offers-in', branchId: 'a', closesAt: '2026-12-13' },
    // Offer window past → not open (same rule as My RFQs: isRfqOpen).
    { id: 'R5', direction: 'mine', status: 'offers-in', branchId: 'a', closesAt: '2026-12-09' },
  ]
  const offers = [
    { id: 'o1', rfqId: 'R1', status: 'received', receivedAt: '2026-12-10T09:30:00+03:00', lines: [{ qty: 100, priceHalalas: 2280 }] },
    { id: 'o2', rfqId: 'R1', status: 'received', receivedAt: '2026-12-09T09:30:00+03:00', lines: [{ qty: 100, priceHalalas: 2320 }] },
    { id: 'o3', rfqId: 'R4', status: 'received', receivedAt: '2026-12-10T08:00:00+03:00', lines: [{ qty: 1, priceHalalas: 1 }] },
    { id: 'o4', rfqId: 'R1', status: 'declined', receivedAt: '2026-12-10T10:00:00+03:00', lines: [] },
  ]
  it('open RFQs, offers received and those with offers today', () => {
    const o = D.openRfqs({ rfqs, offers, today })
    expect(o).toMatchObject({ count: 3, withNew: 2, offersReceived: 3 })
  })
  it('newest offers → the RFQ with the latest received offer, best = lowest net', () => {
    const n = D.newestOffers(D.openRfqs({ rfqs, offers, today }))
    expect(n.rfq.id).toBe('R1')
    expect(n.count).toBe(2)
    expect(n.bestNet).toBe(228000)
  })
  it('decisions: offers · arrived shipment without receipt · return awaiting reply', () => {
    const open = D.openRfqs({ rfqs, offers, today })
    const pos = [
      { id: 'P1', status: 'shipped', arrivedAt: '2026-12-10T10:20:00+03:00', receiptIds: [] },
      { id: 'P2', status: 'shipped', arrivedAt: null, receiptIds: [] },
      { id: 'P3', status: 'shipped', arrivedAt: '2026-12-10T11:00:00+03:00', receiptIds: ['G'] },
    ]
    const returns = [{ id: 'RET1', status: 'replacement-offered', createdAt: '2026-12-06' }, { id: 'RET2', status: 'credited', createdAt: '2026-12-07' }]
    expect(D.decisions({ open, pos, returns }).map((d) => d.kind)).toEqual(['offers', 'arrived', 'return'])
    expect(D.decisions({ open: { rows: [] }, pos: [], returns: [] })).toEqual([])
  })
  it('in shipping: shipped count, next arrival among not-arrived', () => {
    const pos = [
      { id: 'A', status: 'shipped', arrivedAt: '2026-12-10T10:20:00+03:00', expectedAt: '2026-12-10' },
      { id: 'B', status: 'shipped', expectedAt: '2026-12-11' },
      { id: 'C', status: 'shipped', expectedAt: '2026-12-11' },
      { id: 'D', status: 'preparing', expectedAt: '2026-12-11' },
    ]
    expect(D.inShipping(pos, { today })).toEqual({ count: 3, next: { date: '2026-12-11', count: 2 } })
  })
  it('savings vs market median in the month, then applied to the month purchases', () => {
    const pos = [
      { status: 'closed', createdAt: '2026-11-20T10:00:00+03:00', lines: [{ productId: 'x', qty: 10, priceHalalas: 90 }, { productId: 'nomedian', qty: 5, priceHalalas: 1 }] },
      { status: 'draft', createdAt: '2026-11-20T10:00:00+03:00', lines: [{ productId: 'x', qty: 100, priceHalalas: 1 }] },
      { status: 'closed', createdAt: '2026-10-01T10:00:00+03:00', lines: [{ productId: 'x', qty: 100, priceHalalas: 1 }] },
    ]
    const s = D.savings({ pos, marketStats: [{ productId: 'x', medianHalalas: 100 }], month: '1448-06' })
    expect(s).toEqual({ value: 100, pct: 10 })
    expect(D.savingsAmount(9000, 10)).toBe(1000)
    expect(D.savingsAmount(9000, null)).toBeNull()
  })
  it('latest skips drafts and sorts by createdAt', () => {
    const rows = [
      { id: 'a', status: 'draft', createdAt: '2026-12-10' },
      { id: 'b', status: 'closed', createdAt: '2026-12-01' },
      { id: 'c', status: 'shipped', createdAt: '2026-12-09' },
    ]
    expect(D.latest(rows, 4).map((r) => r.id)).toEqual(['c', 'b'])
  })
  it('PO delivery cell', () => {
    expect(D.poDelivery({ deliveredAt: '2026-12-10T09:00:00+03:00' })).toEqual({ arrived: true, date: '2026-12-10' })
    expect(D.poDelivery({ expectedAt: '2026-12-11' })).toEqual({ arrived: false, date: '2026-12-11' })
  })
})

describe('sales', () => {
  it('incoming awaiting, soonest closing first', () => {
    const rfqs = [
      { id: '1', direction: 'incoming', myStatus: 'awaiting', closesAt: '2026-12-13' },
      { id: '2', direction: 'incoming', myStatus: 'submitted', closesAt: '2026-12-11' },
      { id: '3', direction: 'incoming', myStatus: 'awaiting', closesAt: '2026-12-11' },
    ]
    expect(D.incomingAwaiting(rfqs).map((r) => r.id)).toEqual(['3', '1'])
  })
  it('win rate in the month', () => {
    const rfqs = [
      { direction: 'incoming', myStatus: 'won', closesAt: '2026-12-04' },
      { direction: 'incoming', myStatus: 'lost', closesAt: '2026-12-07' },
      { direction: 'incoming', myStatus: 'won', closesAt: '2026-10-01' },
    ]
    expect(D.winRate(rfqs, '1448-06')).toEqual({ decided: 2, pct: 50 })
    expect(D.winRate(rfqs, '1448-02').pct).toBeNull()
  })
  it('fill rate and preparation time', () => {
    const sos = [
      { status: 'delivered', deliveredAt: '2026-12-05T10:00:00+03:00', acceptedAt: '2026-12-03T10:00:00+03:00', shippedAt: '2026-12-04T22:00:00+03:00', lines: [{ qty: 90 }] },
      { status: 'declined', declinedAt: '2026-12-06T10:00:00+03:00', lines: [{ qty: 10 }] },
      { status: 'new', lines: [{ qty: 500 }] },
    ]
    expect(D.fillRate(sos, '1448-06')).toBe(90)
    expect(D.fillRate(sos, '1448-01')).toBeNull()
    expect(D.prepTime(sos, '1448-06')).toBe(1.5)
    expect(D.prepTime([], '1448-06')).toBeNull()
  })
  it('SO display status: ready, late, else stored', () => {
    expect(D.soDisplayStatus({ status: 'preparing', readyAt: 'x', dueAt: '2026-12-11' }, today)).toBe('ready')
    expect(D.soDisplayStatus({ status: 'shipped', dueAt: '2026-12-09' }, today)).toBe('late')
    expect(D.soDisplayStatus({ status: 'delivered', dueAt: '2026-12-01' }, today)).toBe('delivered')
  })
  it('shipping status this week', () => {
    const sos = [
      { id: 'S1', status: 'preparing', readyAt: '2026-12-10T08:00:00+03:00', dueAt: '2026-12-11' },
      { id: 'S2', status: 'shipped', shippedAt: '2026-12-08T09:00:00+03:00', dueAt: '2026-12-10' },
      { id: 'S3', status: 'delivered', deliveredAt: '2026-12-10T09:10:00+03:00', dueAt: '2026-12-10' },
      { id: 'S4', status: 'delivered', deliveredAt: '2026-12-09T09:10:00+03:00', dueAt: '2026-12-09' },
      { id: 'S5', status: 'delivered', deliveredAt: '2026-12-01T09:10:00+03:00', dueAt: '2026-12-01' },
      { id: 'S6', status: 'accepted', dueAt: '2026-12-08' },
    ]
    const s = D.shippingStatus(sos, today)
    expect(s.ready.map((x) => x.id)).toEqual(['S1'])
    expect(s.shipped.count).toBe(3)
    expect(s.shipped.latest.id).toBe('S3')
    expect(s.late).toEqual([{ so: sos[5], days: 2 }])
  })
})

describe('recommendations and empty org', () => {
  const recs = [
    { id: 'l1', type: 'list', status: 'open', effect: { profitHalalas: 100 } },
    { id: 'l2', type: 'list', status: 'open', effect: { profitHalalas: 900 } },
    { id: 'd1', type: 'drop-price', status: 'open', batchId: 'B1', effect: { profitHalalas: 1000 } },
    { id: 'd2', type: 'drop-price', status: 'open', batchId: 'B2', effect: { profitHalalas: -10 } },
    { id: 'r1', type: 'reorder', status: 'open', inputs: { coverDays: 9 }, action: { costHalalas: 50 } },
    { id: 'r2', type: 'reorder', status: 'open', inputs: { coverDays: 2 }, action: { costHalalas: 5 } },
    { id: 'x', type: 'list', status: 'accepted', effect: { profitHalalas: 99999 } },
  ]
  const batchesById = { B1: { expiry: '2027-01-30' }, B2: { expiry: '2026-12-25' } }
  it('one per type: best list, soonest drop-price, lowest-cover reorder', () => {
    expect(D.pickRecommendations(recs, { batchesById, today }).map((r) => r.id)).toEqual(['l2', 'd2', 'r2'])
  })
  it('fills with the rest by impact when a type is missing', () => {
    expect(D.pickRecommendations(recs.filter((r) => r.type !== 'reorder'), { batchesById, today }).map((r) => r.id)).toEqual(['l2', 'd2', 'd1'])
  })
  it('empty org = no live batches, no RFQs of mine, no listings', () => {
    expect(D.isEmptyOrg({})).toBe(true)
    expect(D.isEmptyOrg({ batches: [batch('a')] })).toBe(false)
    expect(D.isEmptyOrg({ batches: [batch('a', { status: 'written-off' })], rfqs: [{ direction: 'incoming' }] })).toBe(true)
  })
})

describe('near expiry matches Stock › Near expiry (one rule, M5)', () => {
  it('any status counts: a listed batch inside the window is near expiry', () => {
    const rows = [batch('l', { status: 'listed', daysToExpiry: 40 }), batch('x', { status: 'expired', daysToExpiry: -1 }), batch('far', { daysToExpiry: 91 })]
    expect(D.nearExpiry(rows, { window: 90 })).toMatchObject({ count: 1, value: 1000, ids: ['l'] })
  })
  it('seed: same count and value as the Stock view (14 batches)', () => {
    const rows = describeBatches({ batches: seedBatches, listings: seedListings, today: settings.today })
    const window = settings.thresholds.nearExpiryWindowDays
    const stock = nearExpiryView(rows, { window }).alert
    const mine = D.nearExpiry(rows, { window })
    expect(mine.count).toBe(stock.count)
    expect(mine.value).toBe(stock.valueHalalas)
    expect(mine.count).toBe(14)
  })
})
