import { describe, it, expect } from 'vitest'
import { summarizeProducts, describeBatches, isLive } from '@/lib/domain/stock'

const today = '2026-12-10'
const p = (id, extra = {}) => ({ id, avgDaily30: 4, ...extra })
const b = (id, productId, extra = {}) => ({ id, productId, branchId: 'br-a', qtyOnHand: 100, qtyReserved: 0, costHalalas: 1000, expiry: '2027-06-01', receivedAt: '2026-01-01', status: 'in-stock', ...extra })

describe('summarizeProducts', () => {
  it('sums live batches, value at cost, free after reserved and listed', () => {
    const [r] = summarizeProducts({
      products: [p('x')], today,
      batches: [b('b1', 'x', { qtyReserved: 10 }), b('b2', 'x'), b('b3', 'x', { status: 'written-off' })],
      listings: [{ batchIds: ['b2'], qtyListed: 30, status: 'active' }],
    })
    expect(r.onHand).toBe(200); expect(r.reserved).toBe(10); expect(r.listed).toBe(30); expect(r.free).toBe(160)
    expect(r.valueHalalas).toBe(200000); expect(r.batchCount).toBe(2); expect(r.status).toBe('listed')
  })
  it('reorder when free cover is under lead + safety', () => {
    const [r] = summarizeProducts({ products: [p('x', { leadTimeDays: 14 })], batches: [b('b1', 'x', { qtyOnHand: 38 })], today, thresholds: { safetyStockDays: 7 } })
    expect(r.coverDays).toBe(9.5); expect(r.status).toBe('reorder')
  })
  it('near-expiry when the nearest batch is within 45 days, and nearest skips expired batches', () => {
    const [r] = summarizeProducts({
      products: [p('x', { avgDaily30: 1 })], today,
      batches: [b('old', 'x', { expiry: '2026-12-09' }), b('soon', 'x', { expiry: '2026-12-25' })],
    })
    expect(r.nearestExpiry).toBe('2026-12-25'); expect(r.daysToNearest).toBe(15); expect(r.expiredCount).toBe(1); expect(r.status).toBe('near-expiry')
  })
  it('branch scope and empty products', () => {
    const rows = summarizeProducts({ products: [p('x'), p('y')], batches: [b('b1', 'x', { branchId: 'br-b' })], today, branchId: 'br-a' })
    expect(rows.map((r) => r.status)).toEqual(['out', 'out'])
  })
  it('requires today', () => expect(() => summarizeProducts({})).toThrow())
})

describe('describeBatches', () => {
  it('marks a live batch past expiry as expired and adds free/listed qty', () => {
    const [x, y] = describeBatches({ today, batches: [b('b1', 'x', { expiry: '2026-12-01' }), b('b2', 'x', { qtyReserved: 20 })], listings: [{ batchIds: ['b2'], qtyListed: 50, status: 'paused' }] })
    expect(x.status).toBe('expired'); expect(x.daysToExpiry).toBe(-9)
    expect(y.listedQty).toBe(50); expect(y.freeQty).toBe(30)
  })
  it('isLive', () => expect(isLive({ status: 'sold-out', qtyOnHand: 5 })).toBe(false))
})
