import { describe, it, expect } from 'vitest'
import {
  acceptanceRate, analysisRow, applyEdit, assistantStats, editBounds, filterHistory, filterOpen, normalizeReason,
  paginate, sortOpen, typeGroup, validateEdit,
} from '@/lib/domain/assistant-view'
import recs from '../../data/seed/recommendations.json'
import products from '../../data/seed/products.json'

const today = '2026-12-10'
const byId = (id) => recs.find((r) => r.id === id)
const productsById = Object.fromEntries(products.map((p) => [p.id, p]))

describe('open recommendations', () => {
  it('counts the seed: 18 open, List 6 · Reorder 4 · Near expiry 8', () => {
    const { counts, total } = filterOpen(recs, {}, productsById)
    expect(total).toBe(18)
    expect(counts).toEqual({ all: 18, list: 6, reorder: 4, nearExpiry: 8 })
  })
  it('pill counts reflect the other filters; the pill narrows items', () => {
    const r = filterOpen(recs, { branch: 'br-olaya', type: 'reorder' }, productsById)
    expect(r.items.every((x) => x.type === 'reorder' && x.branchId === 'br-olaya')).toBe(true)
    expect(r.counts.all).toBe(filterOpen(recs, { branch: 'br-olaya' }, productsById).total)
  })
  it('search matches product names, codes and batch ids', () => {
    expect(filterOpen(recs, { q: 'B-2611-0290' }, productsById).items.map((r) => r.id)).toContain('rec-065')
    expect(filterOpen(recs, { q: 'alcohol swabs' }, productsById).items.map((r) => r.id)).toContain('rec-065')
    expect(filterOpen(recs, { q: 'NS-SYR-05' }, productsById).items.map((r) => r.id)).toEqual(['rec-066'])
  })
  it('types take turns, list first (Figma order starts swabs, then a reorder)', () => {
    const order = sortOpen(recs.filter((r) => r.status === 'open'))
    expect(order[0].id).toBe('rec-065')
    expect(order.slice(0, 4).map((r) => r.type)).toEqual(['list', 'reorder', 'sell-first', 'drop-price'])
    expect(order.at(-1).type).toBe('write-off')
  })
  it('groups near-expiry types', () => {
    expect(['sell-first', 'drop-price', 'write-off'].map(typeGroup)).toEqual(['nearExpiry', 'nearExpiry', 'nearExpiry'])
  })
})

describe('stats', () => {
  it('open, new today and expected profit from open cards', () => {
    const s = assistantStats(recs, { today, nearExpiry: { valueHalalas: 100, batches: 2 } })
    expect(s.open).toBe(18)
    expect(s.newToday).toBe(6)
    const pos = recs.filter((r) => r.status === 'open').reduce((a, r) => a + Math.max(0, r.effect.profitHalalas), 0)
    expect(s.expectedProfitHalalas).toBe(pos)
    expect(s.avoidableLossHalalas).toBe(100)
  })
  it('acceptance = accepted + edited over decided in the window', () => {
    const rows = [
      { status: 'accepted', decidedAt: '2026-12-09T10:00:00+03:00' },
      { status: 'edited', decidedAt: '2026-12-01T10:00:00+03:00' },
      { status: 'dismissed', decidedAt: '2026-12-02T10:00:00+03:00' },
      { status: 'expired', decidedAt: '2026-12-03T10:00:00+03:00' },
      { status: 'accepted', decidedAt: '2026-09-01T10:00:00+03:00' },
    ]
    expect(acceptanceRate(rows, today)).toBe(50)
  })
})

describe('edit bounds', () => {
  const list = byId('rec-065')
  it('list: qty ≤ surplus (388), price ≥ floor (13.80)', () => {
    expect(editBounds(list).qty.max).toBe(388)
    expect(validateEdit(list, { qty: 389 })).toBe('qtyAboveMax')
    expect(validateEdit(list, { qty: 0 })).toBe('qtyInvalid')
    expect(validateEdit(list, { priceHalalas: 1379 })).toBe('priceBelowFloor')
    expect(validateEdit(list, { qty: 300, priceHalalas: 1800 })).toBeNull()
  })
  it('list: Figma edit 300 @ 18.00 → +1,800 and 310 left', () => {
    expect(applyEdit(list, { qty: 300, priceHalalas: 1800 })).toMatchObject({ profitHalalas: 180000, leftInStock: 310 })
  })
  it('drop-price: discount inside 1..25, new price from the batch price', () => {
    const drop = byId('rec-068')
    expect(validateEdit(drop, { discountPct: 30 })).toBe('discountInvalid')
    expect(applyEdit(drop, { discountPct: 20 }).priceHalalas).toBe(1840)
    expect(applyEdit(drop, { discountPct: 10 })).toMatchObject({ priceHalalas: 2070, profitHalalas: 180 * (2070 - 1900) })
  })
  it('reorder: qty only; cost = qty × last buy price', () => {
    const r = byId('rec-066')
    expect(validateEdit(r, { priceHalalas: 100 })).toBe('fieldNotEditable')
    expect(applyEdit(r, { qty: 100 }).costHalalas).toBe(180000)
  })
  it('write-off: qty ≤ what is left', () => {
    const w = byId('rec-073')
    expect(validateEdit(w, { qty: 41 })).toBe('qtyAboveMax')
    expect(applyEdit(w, { qty: 10 }).profitHalalas).toBe(-19000)
  })
  it('dismiss reasons: key or free text, never empty', () => {
    expect(normalizeReason('otherPlan')).toBe('otherPlan')
    expect(normalizeReason('  ')).toBeNull()
    expect(normalizeReason('x'.repeat(201))).toBeNull()
  })
})

describe('analysis and history', () => {
  it('status precedence: near expiry beats short beats surplus', () => {
    const s = (extra) => ({ product: { id: 'p', avgDaily30: 2, leadTimeDays: 3 }, free: 200, onHand: 200, coverDays: 100, daysToNearest: 200, ...extra })
    expect(analysisRow(s({}), []).status).toBe('surplus')
    expect(analysisRow(s({ coverDays: 5 }), []).status).toBe('short')
    expect(analysisRow(s({ coverDays: 5, daysToNearest: 20 }), []).status).toBe('nearExpiry')
    expect(analysisRow(s({ free: 60, coverDays: 30 }), []).status).toBe('balanced')
  })
  it('history: last 30 days by default, newest first; 64 in the seed', () => {
    const rows = filterHistory(recs, {}, { today, productsById })
    expect(rows.length).toBe(64)
    expect(rows[0].decidedAt >= rows[1].decidedAt).toBe(true)
    expect(filterHistory(recs, { outcome: 'dismissed', period: 'all' }, { today }).every((r) => r.status === 'dismissed')).toBe(true)
  })
  it('paginate clamps the page', () => {
    expect(paginate([1, 2, 3], 9, 2)).toMatchObject({ page: 2, pageCount: 2, rows: [3], from: 3, to: 3, total: 3 })
  })
})
