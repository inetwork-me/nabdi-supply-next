import { describe, it, expect } from 'vitest'
import { batchPnl, rollUp, marginPct } from '@/lib/domain/pnl'
import { sar } from '@/lib/money'

const batches = [
  { id: 'B-SW', productId: 'swabs', costHalalas: sar(12) },
  { id: 'B-GZ', productId: 'gauze', costHalalas: sar(19) },
  { id: 'B-GZ2', productId: 'gauze', costHalalas: sar(19) },
]

describe('pnl.batchPnl', () => {
  it('(sale price − batch cost) × qty − fees, SO-1448-074', () => {
    const rows = batchPnl({
      batches,
      sales: [
        { batchId: 'B-SW', productId: 'swabs', qty: 60, priceHalalas: sar(17.5), feesHalalas: 0, at: '2026-12-10' },
        { batchId: 'B-GZ', productId: 'gauze', qty: 30, priceHalalas: sar(18.4), feesHalalas: 0, at: '2026-12-10' },
      ],
    })
    const sw = rows.find((r) => r.batchId === 'B-SW')
    const gz = rows.find((r) => r.batchId === 'B-GZ')
    expect(sw).toMatchObject({ qty: 60, revenue: sar(1050), cost: sar(720), profit: sar(330) })
    expect(gz).toMatchObject({ revenue: sar(552), cost: sar(570), profit: sar(-18) })
    // order total cost 1,290 and profit +312 as in Figma
    const all = rollUp(rows, 'overall')
    expect(all.cost).toBe(sar(1290))
    expect(all.profit).toBe(sar(312))
    expect(all.revenue).toBe(sar(1602))
  })
  it('fees reduce profit and can make it negative', () => {
    const [r] = batchPnl({ batches, sales: [{ batchId: 'B-SW', qty: 10, priceHalalas: sar(13), feesHalalas: sar(15) }] })
    expect(r.profit).toBe(sar(-5))
    expect(r.marginPct).toBe(-3.8)
    expect(r.productId).toBe('swabs')
  })
  it('write-offs count as a loss of qty × cost', () => {
    const [r] = batchPnl({ batches, writeOffs: [{ batchId: 'B-GZ', qty: 40, at: '2026-12-10' }] })
    expect(r).toMatchObject({ qty: 0, revenue: 0, writeOffQty: 40, writeOffLoss: sar(760), profit: sar(-760), marginPct: null })
  })
  it('rounds once per line (fractional prices)', () => {
    const b = [{ id: 'X', productId: 'x', costHalalas: 333 }]
    const [r] = batchPnl({ batches: b, sales: [{ batchId: 'X', qty: 3, priceHalalas: 333.4 }, { batchId: 'X', qty: 3, priceHalalas: 333.4 }] })
    expect(r.revenue).toBe(2000) // 1000.2 → 1000 per line, not round(2000.4)
    expect(Number.isInteger(r.cost)).toBe(true)
  })
  it('VAT-inclusive prices: revenue is net per line', () => {
    const [r] = batchPnl({ batches, sales: [{ batchId: 'B-SW', qty: 40, priceHalalas: sar(12.95), pricesIncludeVat: true }] })
    expect(r.revenue).toBe(sar(450.43)) // not 518.00
    expect(r.cost).toBe(sar(480))
    expect(r.profit).toBe(sar(-29.57))
    const [opt] = batchPnl({ batches, pricesIncludeVat: true, sales: [{ batchId: 'B-SW', qty: 40, priceHalalas: sar(12.95) }] })
    expect(opt.revenue).toBe(sar(450.43))
    const [mixed] = batchPnl({ batches, pricesIncludeVat: true, sales: [{ batchId: 'B-SW', qty: 40, priceHalalas: sar(12.95), pricesIncludeVat: false }] })
    expect(mixed.revenue).toBe(sar(518))
  })
  it('empty inputs', () => {
    expect(batchPnl({})).toEqual([])
    expect(batchPnl()).toEqual([])
    expect(rollUp([], 'overall')).toMatchObject({ revenue: 0, profit: 0, marginPct: null })
    expect(rollUp([], 'product')).toEqual([])
  })
  it('throws for an unknown batch', () => {
    expect(() => batchPnl({ batches, sales: [{ batchId: 'NOPE', qty: 1, priceHalalas: 1 }] })).toThrow(/NOPE/)
  })
})

describe('pnl.rollUp', () => {
  const sales = [
    { batchId: 'B-GZ', qty: 10, priceHalalas: sar(23), at: '2026-11-20' },
    { batchId: 'B-GZ2', qty: 10, priceHalalas: sar(23), at: '2026-12-05' },
    { batchId: 'B-SW', qty: 20, priceHalalas: sar(17.5), at: '2026-12-05' },
  ]
  it('per product sums batches and recomputes margin', () => {
    const rows = rollUp(batchPnl({ batches, sales }), 'product')
    const gz = rows.find((r) => r.productId === 'gauze')
    expect(gz).toMatchObject({ qty: 20, revenue: sar(460), cost: sar(380), profit: sar(80), marginPct: 17.4 })
    expect(rows).toHaveLength(2)
  })
  it('per period: rows split by periodOf(at) in batchPnl, or keyed by periodOf(row) in rollUp', () => {
    const month = (at) => String(at).slice(0, 7)
    const rows = batchPnl({ batches, sales, periodOf: month, writeOffs: [{ batchId: 'B-GZ', qty: 1, at: '2026-12-09' }] })
    const byPeriod = rollUp(rows, 'period')
    expect(byPeriod.map((r) => r.period)).toEqual(['2026-11', '2026-12'])
    expect(byPeriod[0].profit).toBe(sar(40))
    expect(byPeriod[1].profit).toBe(sar(40 + 110 - 19))
    const custom = rollUp(rows, 'period', { periodOf: (r) => (r.productId === 'gauze' ? 'G' : 'S') })
    expect(custom.map((r) => r.period)).toEqual(['G', 'S'])
  })
  it('overall and unknown grouping', () => {
    expect(rollUp(batchPnl({ batches, sales }), 'overall').profit).toBe(sar(80 + 110))
    expect(() => rollUp([], 'branch')).toThrow()
  })
  it('marginPct helper', () => {
    expect(marginPct(sar(2090), sar(6650))).toBe(31.4)
    expect(marginPct(5, 0)).toBeNull()
  })
})
