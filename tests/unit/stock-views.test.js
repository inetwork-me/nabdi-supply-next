import { describe, it, expect } from 'vitest'
import {
  normalize, matches, paginate, filterProducts, filterBatches, batchProfit, suggestionFor, nearExpiryView, periodStart,
  filterMovements, monthlySales, unitLabel, mainProviderId, productBatchStatus, toCsv,
} from '@/lib/domain/stock-views'

const today = '2026-12-10'
const prod = (id, extra = {}) => ({ id, code: `NS-${id}`, aliases: [], name: { ar: `منتج ${id}`, en: `Product ${id}` }, category: { ar: 'مستهلكات', en: 'Consumables' }, ...extra })
const row = (id, status, extra = {}) => ({ productId: id, product: prod(id), batchCount: 1, batches: [{ id: `B-${id}` }], status, ...extra })
const batch = (id, extra = {}) => ({ id, productId: 'p', branchId: 'br', qtyOnHand: 10, qtyReserved: 0, costHalalas: 1000, priceHalalas: 1500, status: 'in-stock', expiry: '2027-06-01', daysToExpiry: 173, listedQty: 0, ...extra })

describe('search', () => {
  it('normalises Arabic alef forms, diacritics and case', () => {
    expect(normalize('إبرة')).toBe('ابرة')
    expect(normalize('Gauze')).toBe('gauze')
    expect(matches('ابره'.replace('ه', 'ة'), ['إبرة طبية'])).toBe(true)
    expect(matches('gloves m', ['Nitrile gloves size M'])).toBe(true)
    expect(matches('xyz', ['Nitrile'])).toBe(false)
    expect(matches('', ['x'])).toBe(true)
  })
})

describe('paginate', () => {
  it('clamps the page and reports the range', () => {
    const all = Array.from({ length: 23 }, (_, i) => i)
    expect(paginate(all, '3', 10)).toMatchObject({ page: 3, pages: 3, from: 21, to: 23, total: 23, rows: [20, 21, 22] })
    expect(paginate(all, '99', 10).page).toBe(3)
    expect(paginate(all, 'x', 10).page).toBe(1)
    expect(paginate([], 1, 10)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0, total: 0 })
  })
})

describe('filterProducts', () => {
  const rows = [row('a', 'in-stock'), row('b', 'reorder'), row('c', 'listed', { product: prod('c', { category: { ar: 'أجهزة', en: 'Devices' } }) }), row('d', 'out', { batchCount: 0 })]
  it('lists only products with stock, sorted by status precedence', () => {
    expect(filterProducts(rows).map((r) => r.productId)).toEqual(['b', 'c', 'a'])
  })
  it('filters by status, category and batch number', () => {
    expect(filterProducts(rows, { status: 'listed' }).map((r) => r.productId)).toEqual(['c'])
    expect(filterProducts(rows, { category: 'Devices' }).map((r) => r.productId)).toEqual(['c'])
    expect(filterProducts(rows, { q: 'b-a' }).map((r) => r.productId)).toEqual(['a'])
  })
})

describe('batches', () => {
  it('all = live batches in FEFO order; a written-off status shows those records', () => {
    const bs = [batch('B2', { expiry: '2027-01-01' }), batch('B1', { expiry: '2026-12-20' }), batch('B3', { expiry: null }), batch('B4', { status: 'written-off', qtyOnHand: 0 })]
    expect(filterBatches(bs).map((b) => b.id)).toEqual(['B1', 'B2', 'B3'])
    expect(filterBatches(bs, { status: 'written-off' }).map((b) => b.id)).toEqual(['B4'])
  })
  it('expected profit: margin × qty, expired = loss at cost', () => {
    expect(batchProfit(batch('x'))).toBe(5000)
    expect(batchProfit(batch('x', { status: 'expired' }))).toBe(-10000)
  })
})

describe('near expiry', () => {
  const recs = { N1: [{ type: 'drop-price', action: { discountPct: 20 } }], N2: [{ type: 'sell-first' }] }
  const bs = [
    batch('E1', { status: 'expired', expiry: '2026-12-09', daysToExpiry: -1 }),
    batch('N1', { status: 'near-expiry', expiry: '2026-12-25', daysToExpiry: 15 }),
    batch('N2', { status: 'near-expiry', expiry: '2027-01-01', daysToExpiry: 22 }),
    batch('L1', { status: 'listed', expiry: '2027-02-18', daysToExpiry: 70, listedQty: 5 }),
    batch('F1', { expiry: '2027-12-01', daysToExpiry: 356 }),
  ]
  it('suggestions follow expired → drop-price → sell-first → listed', () => {
    expect(suggestionFor(bs[0], recs)).toEqual({ kind: 'writeOff' })
    expect(suggestionFor(bs[1], recs)).toEqual({ kind: 'discount', pct: 20 })
    expect(suggestionFor(bs[2], recs)).toEqual({ kind: 'listFirst' })
    expect(suggestionFor(bs[3], recs)).toEqual({ kind: 'listed' })
    expect(suggestionFor(bs[4], recs)).toEqual({ kind: 'status' })
  })
  it('window, pills, counts and alert', () => {
    const v = nearExpiryView(bs, { window: 90, openRecsByBatch: recs })
    expect(v.rows.map((b) => b.id)).toEqual(['E1', 'N1', 'N2', 'L1'])
    expect(v.counts).toEqual({ all: 4, near: 3, expired: 1 })
    expect(v.alert).toEqual({ count: 3, valueHalalas: 30000, discount: 2, expired: 1 })
    expect(nearExpiryView(bs, { window: 30, pill: 'near' }).rows.map((b) => b.id)).toEqual(['N1', 'N2'])
    expect(nearExpiryView(bs, { pill: 'expired' }).rows.map((b) => b.id)).toEqual(['E1'])
  })
  it('expired rows come first, most recently expired first (Figma order)', () => {
    const more = [...bs, batch('E2', { status: 'expired', expiry: '2026-12-02', daysToExpiry: -8 }), batch('E3', { status: 'expired', expiry: '2026-12-05', daysToExpiry: -5 })]
    expect(nearExpiryView(more).rows.map((b) => b.id)).toEqual(['E1', 'E3', 'E2', 'N1', 'N2', 'L1'])
  })
})

describe('movements', () => {
  it('period start, filters and newest first', () => {
    expect(periodStart(today, '30')).toBe('2026-11-10')
    expect(periodStart(today, 'all')).toBeNull()
    const ms = [
      { id: 'm1', at: '2026-11-01T10:00:00+03:00', type: 'receive', batchId: 'B-1', refId: 'PO-1448-118', productId: 'p' },
      { id: 'm2', at: '2026-12-09T10:00:00+03:00', type: 'sale', batchId: 'B-2', refId: 'SO-1448-074', productId: 'p' },
      { id: 'm3', at: '2026-12-10T09:00:00+03:00', type: 'write-off', batchId: 'B-3', refId: 'WO-1448-012', productId: 'p' },
    ]
    expect(filterMovements(ms, { from: '2026-11-10' }).map((m) => m.id)).toEqual(['m3', 'm2'])
    expect(filterMovements(ms, { type: 'receive' }).map((m) => m.id)).toEqual(['m1'])
    expect(filterMovements(ms, { q: 'so-1448' }).map((m) => m.id)).toEqual(['m2'])
  })
  it('monthly sales: the 6 closed Hijri months before today, oldest first', () => {
    const ms = [
      { type: 'sale', productId: 'p', qty: -10, at: '2026-12-01T10:00:00+03:00' }, // Jumada II 1448
      { type: 'sale', productId: 'p', qty: -5, at: '2026-12-02T10:00:00+03:00' },
      { type: 'receive', productId: 'p', qty: 50, at: '2026-12-02T10:00:00+03:00' },
      { type: 'sale', productId: 'q', qty: -7, at: '2026-12-02T10:00:00+03:00' },
    ]
    const out = monthlySales(ms, 'p', today, 6)
    expect(out.map((m) => m.month)).toEqual([1, 2, 3, 4, 5, 6])
    expect(out.at(-1)).toEqual({ year: 1448, month: 6, qty: 15 })
  })
})

describe('labels and helpers', () => {
  it('unit labels', () => {
    expect(unitLabel({ ar: 'علبة', en: 'box' }, 40, 'ar')).toBe('علبة')
    expect(unitLabel({ ar: 'علبة', en: 'box' }, 40, 'en')).toBe('boxes')
    expect(unitLabel({ ar: 'عبوة', en: 'bottle' }, 1, 'en')).toBe('bottle')
    expect(unitLabel({ ar: 'عبوة', en: 'bottle' }, 2, 'en')).toBe('bottles')
  })
  it('main provider and product batch status', () => {
    expect(mainProviderId([{ providerId: 'a' }, { providerId: 'b' }, { providerId: 'b' }, {}])).toBe('b')
    expect(mainProviderId([{}])).toBeNull()
    expect(productBatchStatus({ id: 'x', status: 'in-stock' }, { firstId: 'x', today })).toBe('sellFirst')
    expect(productBatchStatus({ id: 'y', status: 'in-stock', receivedAt: '2026-12-01T10:00:00+03:00' }, { firstId: 'x', today })).toBe('new')
    expect(productBatchStatus({ id: 'z', status: 'in-stock', receivedAt: '2026-06-01' }, { firstId: 'x', today })).toBe('available')
    expect(productBatchStatus({ id: 'e', status: 'expired' }, { firstId: 'x', today })).toBe('expired')
  })
  it('CSV escapes and starts with a BOM', () => {
    expect(toCsv([['a', 'b,c'], ['"q"', null]])).toBe('﻿a,"b,c"\r\n"""q""",')
  })
})
