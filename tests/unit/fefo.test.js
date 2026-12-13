import { describe, it, expect } from 'vitest'
import { allocate, sortFefo, isExpired, daysToExpiry, availableQty } from '@/lib/domain/fefo'

const today = '2026-12-10'
const b = (id, expiry, qtyOnHand, extra = {}) => ({ id, productId: 'p', branchId: 'br-a', expiry, qtyOnHand, qtyReserved: 0, receivedAt: '2026-01-01', status: 'in-stock', ...extra })

describe('fefo.sortFefo', () => {
  it('orders by expiry, null expiry last, then receivedAt, then id', () => {
    const list = [
      b('B-4', null, 1),
      b('B-3', '2027-03-01', 1, { receivedAt: '2026-05-01' }),
      b('B-2', '2027-03-01', 1, { receivedAt: '2026-02-01' }),
      b('B-1', '2027-01-01', 1),
      b('B-0', '2027-03-01', 1, { receivedAt: '2026-02-01' }),
    ]
    expect(sortFefo(list).map((x) => x.id)).toEqual(['B-1', 'B-0', 'B-2', 'B-3', 'B-4'])
  })
  it('does not mutate the input and handles empty input', () => {
    const list = [b('B-2', '2027-02-01', 1), b('B-1', '2027-01-01', 1)]
    sortFefo(list)
    expect(list[0].id).toBe('B-2')
    expect(sortFefo([])).toEqual([])
    expect(sortFefo()).toEqual([])
  })
  it('null expiries tie-break on receivedAt', () => {
    const list = [b('X', null, 1, { receivedAt: '2026-06-01' }), b('Y', null, 1, { receivedAt: '2026-03-01' })]
    expect(sortFefo(list).map((x) => x.id)).toEqual(['Y', 'X'])
  })
})

describe('fefo helpers', () => {
  it('expired means expiry before today; the expiry day is still sellable', () => {
    expect(isExpired(b('a', '2026-12-09', 1), today)).toBe(true)
    expect(isExpired(b('a', '2026-12-10', 1), today)).toBe(false)
    expect(isExpired(b('a', null, 1), today)).toBe(false)
  })
  it('days to expiry', () => {
    expect(daysToExpiry(b('a', '2026-12-25', 1), today)).toBe(15)
    expect(daysToExpiry(b('a', '2026-12-09', 1), today)).toBe(-1)
    expect(daysToExpiry(b('a', null, 1), today)).toBeNull()
  })
  it('available = on hand − reserved, never negative', () => {
    expect(availableQty(b('a', null, 10, { qtyReserved: 4 }))).toBe(6)
    expect(availableQty(b('a', null, 3, { qtyReserved: 5 }))).toBe(0)
  })
})

describe('fefo.allocate', () => {
  const stock = [
    b('LATE', '2027-08-17', 300),
    b('EARLY', '2027-04-29', 250),
    b('OTHER-BR', '2027-01-01', 100, { branchId: 'br-b' }),
  ]
  it('takes the earliest expiry first and spills into the next batch', () => {
    expect(allocate(stock, 380, { today, branchId: 'br-a' })).toEqual({ picks: [{ batchId: 'EARLY', qty: 250 }, { batchId: 'LATE', qty: 130 }], shortfall: 0 })
  })
  it('without branchId uses every branch', () => {
    expect(allocate(stock, 120, { today }).picks).toEqual([{ batchId: 'OTHER-BR', qty: 100 }, { batchId: 'EARLY', qty: 20 }])
  })
  it('skips expired, written-off and fully reserved batches; respects partial reservations', () => {
    const list = [
      b('EXP', '2026-12-09', 50),
      b('WO', '2027-01-01', 50, { status: 'written-off' }),
      b('RES', '2027-01-02', 50, { qtyReserved: 50 }),
      b('PART', '2027-01-03', 50, { qtyReserved: 30 }),
      b('OK', '2027-02-01', 50),
    ]
    expect(allocate(list, 60, { today }).picks).toEqual([{ batchId: 'PART', qty: 20 }, { batchId: 'OK', qty: 40 }])
  })
  it('allowExpired includes expired batches (write-off / returns)', () => {
    const list = [b('EXP', '2026-12-09', 5), b('OK', '2027-02-01', 5)]
    expect(allocate(list, 6, { today, allowExpired: true }).picks).toEqual([{ batchId: 'EXP', qty: 5 }, { batchId: 'OK', qty: 1 }])
  })
  it('reports the shortfall when stock runs out', () => {
    expect(allocate([b('A', '2027-01-01', 10)], 25, { today })).toEqual({ picks: [{ batchId: 'A', qty: 10 }], shortfall: 15 })
  })
  it('null-expiry stock comes last', () => {
    expect(allocate([b('N', null, 10), b('E', '2030-01-01', 10)], 15, { today }).picks).toEqual([{ batchId: 'E', qty: 10 }, { batchId: 'N', qty: 5 }])
  })
  it('empty inputs and zero qty', () => {
    expect(allocate([], 10, { today })).toEqual({ picks: [], shortfall: 10 })
    expect(allocate(stock, 0, { today })).toEqual({ picks: [], shortfall: 0 })
    expect(allocate(stock, -5, { today })).toEqual({ picks: [], shortfall: 0 })
  })
  it('requires today', () => {
    expect(() => allocate(stock, 1, {})).toThrow(/today/)
  })
})
