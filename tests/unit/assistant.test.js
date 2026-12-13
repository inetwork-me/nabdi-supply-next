import { describe, it, expect } from 'vitest'
import { recommend, pickListPrice, nearExpiryDiscount, confidenceFrom, shouldAutoApprove } from '@/lib/domain/assistant'
import { sar } from '@/lib/money'

const today = '2026-12-10' // 1 Rajab 1448
const thresholds = {
  targetCoverDays: 30, leadTimeDays: 3, safetyStockDays: 7, nearExpiryWindowDays: 90,
  minMarginPct: 8, maxNearExpiryDiscountPct: 25, autoApprovePoUnderHalalas: sar(20000),
}
const batch = (id, productId, qtyOnHand, expiry, cost, price, extra = {}) => ({
  id, productId, branchId: 'br-nakheel', qtyOnHand, qtyReserved: 0, costHalalas: sar(cost), priceHalalas: sar(price),
  expiry, receivedAt: '2026-06-01', status: 'in-stock', ...extra,
})

const swabs = { id: 'prd-swabs', cartonSize: 20, minMarginPct: 15, avgDaily30: 6, avgDaily90: 5.4, trendPct: 11 }
const swabBatches = [
  batch('B-2611-0457', 'prd-swabs', 300, '2027-08-17', 12, 17.5), // not on a listing yet, so all 610 are free
  batch('B-2611-0290', 'prd-swabs', 250, '2027-04-29', 12, 17.5),
  batch('B-2612-0061', 'prd-swabs', 60, '2027-11-05', 12, 17.5, { branchId: 'br-olaya' }),
]
const swabMarket = { 'prd-swabs': { sold: 900, available: 300, medianHalalas: sar(18.2) } }

describe('assistant: the Figma math sheet (alcohol swabs)', () => {
  const recs = recommend({ products: [swabs], batches: swabBatches, market: swabMarket, thresholds, today })
  const list = recs.find((r) => r.type === 'list')

  it('produces exactly one list recommendation and nothing else', () => {
    expect(recs.map((r) => r.type)).toEqual(['list'])
  })
  it('610 − 180 − 42 = 388 surplus → list 380 (20-box cartons)', () => {
    expect(list.inputs).toMatchObject({ stock: 610, avgDaily30: 6, targetCoverDays: 30, safetyStockDays: 7, targetQty: 180, safetyQty: 42, surplus: 388, cartonSize: 20, marketDemand: 600 })
    expect(list.action.qty).toBe(380)
  })
  it('earliest-expiring batch first (FEFO): B-2611-0290 then B-2611-0457', () => {
    expect(list.batchId).toBe('B-2611-0290')
    expect(list.branchId).toBe('br-nakheel')
    expect(list.inputs.picks.map((p) => [p.batchId, p.qty])).toEqual([['B-2611-0290', 250], ['B-2611-0457', 130]])
  })
  it('cost 12.00, floor 13.80, ceiling 18.20, suggested 17.50', () => {
    expect(list.inputs).toMatchObject({ batchCostHalalas: 1200, floorHalalas: 1380, ceilingHalalas: 1820, priceHalalas: 1750 })
    expect(list.action.priceHalalas).toBe(sar(17.5))
  })
  it('profit +2,090 = 380 × 5.50, confidence High', () => {
    expect(list.effect.profitHalalas).toBe(sar(2090))
    expect(list.inputs.marginPerUnitHalalas).toBe(sar(5.5))
    expect(list.confidence).toBe('high')
  })
  it('why is keys + numbers only', () => {
    for (const w of list.why) {
      expect(typeof w.key).toBe('string')
      expect(w.params).toBeTypeOf('object')
    }
    expect(list.why.map((w) => w.key)).toEqual(expect.arrayContaining(['surplusFormula', 'marketDemand', 'fefoFirst', 'priceBand']))
    expect(list).toMatchObject({ status: 'open', createdAt: today, productId: 'prd-swabs' })
  })
  it('market demand caps the qty; carton rounding is down', () => {
    const r = recommend({ products: [swabs], batches: swabBatches, market: { 'prd-swabs': { sold: 459, available: 300, medianHalalas: sar(18.2) } }, thresholds, today })
    expect(r[0].action.qty).toBe(140) // demand 159 → 140
    expect(r[0].confidence).toBe('high') // 459 ≥ 2 × 140
  })
  it('no market demand → no listing', () => {
    expect(recommend({ products: [swabs], batches: swabBatches, market: { 'prd-swabs': { sold: 300, available: 300, medianHalalas: 1820 } }, thresholds, today })).toEqual([])
    expect(recommend({ products: [swabs], batches: swabBatches, thresholds, today })).toEqual([])
  })
  it('market below cost + margin: price is the median, loss shown, confidence low', () => {
    const r = recommend({ products: [swabs], batches: swabBatches, market: { 'prd-swabs': { sold: 900, available: 300, medianHalalas: sar(11) } }, thresholds, today })[0]
    expect(r.action.priceHalalas).toBe(sar(11))
    expect(r.effect.profitHalalas).toBe(380 * sar(-1))
    expect(r.confidence).toBe('low')
    expect(r.why.map((w) => w.key)).toContain('priceBelowFloor')
  })
  it('branch scope keeps only that branch\'s stock', () => {
    const r = recommend({ products: [swabs], batches: swabBatches, market: swabMarket, thresholds, today, branchId: 'br-olaya' })
    expect(r).toEqual([]) // 60 boxes in Al Olaya: no surplus
  })
})

describe('assistant: reserved and already-listed stock', () => {
  it('reserved units are not free: cover drops below lead + safety, so a reorder fires', () => {
    const syr = { id: 'prd-syr', cartonSize: 20, avgDaily30: 4, avgDaily90: 4 }
    const free = [batch('B-1', 'prd-syr', 60, '2027-06-18', 40, 48)]
    expect(recommend({ products: [syr], batches: free, thresholds, today })).toEqual([]) // 60 / 4 = 15 days ≥ 3 + 7
    const r = recommend({ products: [syr], batches: [{ ...free[0], qtyReserved: 30 }], thresholds, today })
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ type: 'reorder', inputs: { stock: 30, onHandQty: 60, reservedQty: 30, coverDays: 7.5, needQty: 130, qty: 140 } })
  })
  it('reserved units shrink the surplus and are never picked', () => {
    const b = swabBatches.map((x) => (x.id === 'B-2611-0290' ? { ...x, qtyReserved: 100 } : x))
    const list = recommend({ products: [swabs], batches: b, market: swabMarket, thresholds, today })[0]
    expect(list.inputs).toMatchObject({ stock: 510, surplus: 288, reservedQty: 100 })
    expect(list.inputs.picks.map((p) => [p.batchId, p.qty])).toEqual([['B-2611-0290', 150], ['B-2611-0457', 130]])
  })
  it('stock on an active listing is not listed again', () => {
    const listings = [{ batchIds: ['B-2611-0457', 'B-2611-0290'], qtyListed: 380, status: 'active' }]
    const r = recommend({ products: [swabs], batches: swabBatches, market: swabMarket, listings, thresholds, today })
    // 380 spread FEFO: 250 from 0290, 130 from 0457 → free 230 = 170 + 60; surplus 8 → under one carton
    expect(r).toEqual([])
  })
  it('a partial listing leaves the rest listable; paused listings hold stock, draft and ended do not', () => {
    const part = recommend({ products: [swabs], batches: swabBatches, market: swabMarket, listings: [{ batchIds: ['B-2611-0290'], qtyListed: 100, status: 'paused' }], thresholds, today })[0]
    expect(part.inputs).toMatchObject({ stock: 510, listedQty: 100, surplus: 288 })
    expect(part.action.qty).toBe(280)
    expect(part.inputs.picks.map((p) => [p.batchId, p.qty])).toEqual([['B-2611-0290', 150], ['B-2611-0457', 130]])
    for (const status of ['draft', 'ended']) {
      const r = recommend({ products: [swabs], batches: swabBatches, market: swabMarket, listings: [{ batchIds: ['B-2611-0290'], qtyListed: 250, status }], thresholds, today })
      expect(r[0].action.qty).toBe(380)
    }
  })
  it('listedQty map works the same way', () => {
    const r = recommend({ products: [swabs], batches: swabBatches, market: swabMarket, listedQty: { 'B-2611-0290': 250, 'B-2611-0457': 130 }, thresholds, today })
    expect(r).toEqual([])
  })
})

describe('assistant: one batch, one card', () => {
  it('a batch expiring today gives a single drop-price card, never also a list card', () => {
    const p = { id: 'prd-x', cartonSize: 10, avgDaily30: 2, avgDaily90: 2 }
    const r = recommend({ products: [p], batches: [batch('B-TODAY', 'prd-x', 500, today, 10, 20)], market: { 'prd-x': { sold: 1000, available: 0, medianHalalas: sar(20) } }, thresholds, today })
    expect(r.map((x) => [x.type, x.batchId])).toEqual([['drop-price', 'B-TODAY']])
  })
  it('sell-first and write-off batches are left out of the list allocation', () => {
    const p = { id: 'prd-x', cartonSize: 10, avgDaily30: 2, avgDaily90: 2 }
    const b = [
      batch('B-OLD', 'prd-x', 30, '2026-12-01', 10, 20),
      batch('B-SOON', 'prd-x', 50, '2027-02-28', 10, 20), // 80 days: sells in time, later batch exists → sell first
      batch('B-LATE', 'prd-x', 400, '2027-12-31', 10, 20),
    ]
    const r = recommend({ products: [p], batches: b, market: { 'prd-x': { sold: 1000, available: 0, medianHalalas: sar(20) } }, thresholds, today })
    expect(r.map((x) => x.type)).toEqual(['write-off', 'sell-first', 'list'])
    const list = r[2]
    expect(list.inputs.picks.map((x) => x.batchId)).toEqual(['B-LATE'])
    expect(list.action.qty).toBe(370) // free 450 − 60 − 14 = 376 → 370
  })
  it('a batch within dropPriceWithinDays is never listed, even with no card of its own', () => {
    const p = { id: 'prd-x', cartonSize: 10, avgDaily30: 2, avgDaily90: 2 }
    const b = [batch('B-SOON', 'prd-x', 400, '2026-12-30', 10, 20)]
    const r = recommend({ products: [p], batches: b, market: { 'prd-x': { sold: 1000, available: 0, medianHalalas: sar(20) } }, thresholds: { ...thresholds, nearExpiryWindowDays: 10 }, today })
    expect(r).toEqual([])
  })
})

describe('assistant: list cards per branch, selling branches only', () => {
  const twoBranches = [
    batch('B-OL-1', 'prd-swabs', 100, '2027-04-01', 12, 17.5, { branchId: 'br-olaya' }),
    ...swabBatches.slice(0, 2),
  ]
  it('picks in two branches give two cards, each rounded to the carton', () => {
    const r = recommend({ products: [swabs], batches: twoBranches, market: swabMarket, thresholds, today })
    expect(r.map((x) => [x.type, x.branchId, x.action.qty])).toEqual([['list', 'br-olaya', 100], ['list', 'br-nakheel', 320]])
    expect(r[0].inputs.picks.map((p) => p.batchId)).toEqual(['B-OL-1'])
    expect(r[1].inputs.picks.map((p) => [p.batchId, p.qty])).toEqual([['B-2611-0290', 250], ['B-2611-0457', 70]])
    expect(new Set(r.map((x) => x.id)).size).toBe(2)
    expect(r[1].inputs).toMatchObject({ stock: 650, totalListQty: 420, branchCards: 2, surplus: 428 })
  })
  it('a non-selling branch gives no list card; the stock comes from the selling branch', () => {
    const r = recommend({ products: [swabs], batches: twoBranches, market: swabMarket, thresholds, today, sellableBranchIds: ['br-nakheel'] })
    expect(r.map((x) => [x.type, x.branchId, x.action.qty])).toEqual([['list', 'br-nakheel', 420]])
    expect(recommend({ products: [swabs], batches: swabBatches, market: swabMarket, thresholds, today, branchId: 'br-nakheel', sellableBranchIds: ['br-olaya'] })).toEqual([])
    expect(recommend({ products: [swabs], batches: swabBatches, market: swabMarket, thresholds, today, sellableBranchIds: [] })).toEqual([])
  })
  it('a non-selling branch gets sell-first (use first) instead of drop-price; write-off still applies', () => {
    const gauze = { id: 'prd-gauze', cartonSize: 10, avgDaily30: 6, avgDaily90: 6.2 }
    const b = [
      batch('B-EXP', 'prd-gauze', 40, '2026-12-09', 19, 23, { branchId: 'br-malaz' }),
      batch('B-NEAR', 'prd-gauze', 180, '2026-12-25', 19, 23, { branchId: 'br-malaz' }),
    ]
    const r = recommend({ products: [gauze], batches: b, thresholds, today, sellableBranchIds: ['br-nakheel'] })
    expect(r.map((x) => [x.type, x.batchId ?? null])).toEqual([['write-off', 'B-EXP'], ['sell-first', 'B-NEAR']])
    expect(r[1]).toMatchObject({ confidence: 'low', inputs: { leftover: 90, branchSells: false } })
    expect(r[1].why.map((w) => w.key)).toContain('branchDoesNotSell')
  })
})

describe('assistant: reorder', () => {
  const syringes = { id: 'prd-syr', cartonSize: 20, leadTimeDays: 14, avgDaily30: 4, avgDaily90: 3.8 }
  const masks = { id: 'prd-msk', cartonSize: 50, leadTimeDays: 14, avgDaily30: 5, avgDaily90: 4.6 }
  const b = [batch('B-2612-0115', 'prd-syr', 38, '2027-06-18', 40, 48), batch('B-2612-0198', 'prd-msk', 64, '2027-08-27', 18, 22)]
  const recs = recommend({ products: [syringes, masks], batches: b, lastBuyPrice: { 'prd-syr': sar(18), 'prd-msk': sar(13) }, thresholds, today })

  it('syringes: 38 in stock, 4/day, lead 14 → (30+14+7)×4 − 38 = 166 → 180 (carton 20)', () => {
    const r = recs.find((x) => x.productId === 'prd-syr')
    expect(r.type).toBe('reorder')
    expect(r.inputs).toMatchObject({ coverDays: 9.5, needQty: 166, qty: 180, leadTimeDays: 14 })
    expect(r.action).toEqual({ qty: 180, priceHalalas: sar(18), costHalalas: sar(3240) })
    expect(r.effect.profitHalalas).toBe(18 * sar(30)) // 4.5 gap days × 4 = 18 units × (48 − 18)
    expect(r.confidence).toBe('high')
    expect(r.branchId).toBe('br-nakheel')
  })
  it('masks: 64, 5/day, lead 14 → 191 → 200 (carton 50)', () => {
    const r = recs.find((x) => x.productId === 'prd-msk')
    expect(r.inputs).toMatchObject({ needQty: 191, qty: 200, coverDays: 12.8 })
    expect(r.action.costHalalas).toBe(sar(2600))
    expect(r.confidence).toBe('high')
  })
  it('stock on order is subtracted; enough on order → no reorder', () => {
    const r = recommend({ products: [syringes], batches: b, onOrder: { 'prd-syr': 100 }, lastBuyPrice: { 'prd-syr': sar(18) }, thresholds, today })
    expect(r[0].action.qty).toBe(80) // 66 → 80
    expect(recommend({ products: [syringes], batches: b, onOrder: { 'prd-syr': 166 }, thresholds, today })).toEqual([])
  })
  it('falls back to the thresholds lead time; no price → medium, no cost', () => {
    const r = recommend({ products: [{ ...syringes, leadTimeDays: undefined }], batches: b, thresholds, today })
    expect(r[0].inputs.leadTimeDays).toBe(3)
    expect(r[0].inputs.qty).toBe(140) // 40 × 4 − 38 = 122 → 140
    expect(r[0].confidence).toBe('medium')
    expect(r[0].action.costHalalas).toBeUndefined()
    expect(r[0].effect.profitHalalas).toBe(0)
  })
  it('no sales → no reorder; out of stock with sales → reorder', () => {
    expect(recommend({ products: [{ id: 'x', avgDaily30: 0 }], batches: [], thresholds, today })).toEqual([])
    const r = recommend({ products: [{ id: 'x', avgDaily30: 2, avgDaily90: 2 }], batches: [], thresholds, today })
    expect(r[0]).toMatchObject({ type: 'reorder', branchId: null, action: { qty: 80 } })
  })
})

describe('assistant: near expiry and write-off (gauze, cannula)', () => {
  const gauze = { id: 'prd-gauze', cartonSize: 10, avgDaily30: 6, avgDaily90: 6.2 }
  const cannula = { id: 'prd-can', cartonSize: 10, avgDaily30: 3, avgDaily90: 2.8 }
  const b = [
    batch('B-2605-0117', 'prd-gauze', 40, '2026-12-09', 19, 23, { status: 'expired' }),
    batch('B-2609-0233', 'prd-gauze', 180, '2026-12-25', 19, 23),
    batch('B-2609-0251', 'prd-gauze', 60, '2027-01-30', 19, 23),
    batch('B-2607-0381', 'prd-can', 36, '2027-01-17', 60, 72, { branchId: 'br-olaya' }),
    batch('B-2611-0600', 'prd-can', 50, '2027-04-29', 60, 72, { branchId: 'br-olaya' }),
    batch('B-WO', 'prd-gauze', 5, '2026-01-01', 19, 23, { status: 'written-off' }),
  ]
  const recs = recommend({ products: [gauze, cannula], batches: b, thresholds, today })

  it('order: write-off, drop-price, sell-first', () => {
    expect(recs.map((r) => [r.type, r.batchId])).toEqual([
      ['write-off', 'B-2605-0117'], ['drop-price', 'B-2609-0233'], ['sell-first', 'B-2607-0381'],
    ])
  })
  it('expired gauze: write off 40 × 19.00 = −760', () => {
    const r = recs[0]
    expect(r.action).toEqual({ qty: 40, costHalalas: sar(760) })
    expect(r.effect.profitHalalas).toBe(sar(-760))
    expect(r.confidence).toBe('high')
    expect(r.why[0]).toEqual({ key: 'expired', params: { batchId: 'B-2605-0117', expiry: '2026-12-09', daysAgo: 1 } })
  })
  it('gauze B-2609-0233: 15 days at 6/day → 90 left → drop 20% to 18.40; if sold −108, if not −3,420', () => {
    const r = recs[1]
    expect(r.inputs).toMatchObject({ daysToExpiry: 15, sellableBeforeExpiry: 90, leftover: 90 })
    expect(r.action).toEqual({ qty: 180, priceHalalas: sar(18.4), discountPct: 20 })
    expect(r.effect).toEqual({ profitHalalas: sar(-108), lossIfUnsoldHalalas: sar(3420) })
    expect(r.confidence).toBe('medium')
    expect(r.why.find((w) => w.key === 'underCost').params.byHalalas).toBe(sar(0.6))
  })
  it('cannula B-2607-0381: sells out in time, newer batch exists → sell first, +432, high', () => {
    const r = recs[2]
    expect(r.action).toEqual({ qty: 36, priceHalalas: sar(72) })
    expect(r.effect).toEqual({ profitHalalas: sar(432) })
    expect(r.confidence).toBe('high')
    expect(r.branchId).toBe('br-olaya')
    expect(r.why.find((w) => w.key === 'newerBatch').params.batchId).toBe('B-2611-0600')
  })
  it('slow seller far from expiry → sell first with low confidence and the unsold loss', () => {
    const roll = { id: 'prd-roll', avgDaily30: 1, avgDaily90: 1 }
    const r = recommend({ products: [roll], batches: [batch('B-2608-0129', 'prd-roll', 90, '2027-01-31', 15, 24)], thresholds, today })
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ type: 'sell-first', confidence: 'low', inputs: { daysToExpiry: 52, leftover: 38 } })
    expect(r[0].effect).toEqual({ profitHalalas: 90 * sar(9), lossIfUnsoldHalalas: 38 * sar(15) })
  })
  it('discount is capped at maxNearExpiryDiscountPct', () => {
    const r = recommend({ products: [gauze], batches: b.slice(1, 2), thresholds: { ...thresholds, maxNearExpiryDiscountPct: 10 }, today })
    expect(r[0].action.discountPct).toBe(10)
  })
  it('a lone batch that sells in time gets no recommendation', () => {
    expect(recommend({ products: [cannula], batches: [b[3]], thresholds, today })).toEqual([])
  })
})

describe('assistant: helpers and edge cases', () => {
  it('pickListPrice', () => {
    expect(pickListPrice({ floor: 1380, ceiling: 1820 })).toBe(1750)
    expect(pickListPrice({ floor: 1380, ceiling: 1810, undercutPct: 0 })).toBe(1800) // nearest 0.50 is above the ceiling → step down
    expect(pickListPrice({ floor: 1700, ceiling: 1750 })).toBe(1700) // undercut lands below the floor → floor
    expect(pickListPrice({ floor: 1380, ceiling: 1100 })).toBe(1100)
    expect(pickListPrice({ floor: 1380, ceiling: null })).toBe(1380)
  })
  it('nearExpiryDiscount tiers', () => {
    expect(nearExpiryDiscount(90, 180)).toBe(20)
    expect(nearExpiryDiscount(30, 100)).toBe(15)
    expect(nearExpiryDiscount(5, 100)).toBe(10)
    expect(nearExpiryDiscount(90, 180, 12)).toBe(12)
  })
  it('confidenceFrom', () => {
    expect([3, 2, 1, 0].map(confidenceFrom)).toEqual(['high', 'medium', 'low', 'low'])
  })
  it('unstable trend lowers list confidence to medium', () => {
    const r = recommend({ products: [{ ...swabs, avgDaily90: 4 }], batches: swabBatches, market: swabMarket, thresholds, today })
    expect(r[0].confidence).toBe('medium')
  })
  it('empty inputs; today is required', () => {
    expect(recommend({ today })).toEqual([])
    expect(() => recommend({ products: [swabs] })).toThrow(/today/)
  })
  it('re-exports shouldAutoApprove', () => {
    expect(shouldAutoApprove({ total: sar(19999.99) }, thresholds)).toBe(true)
    expect(shouldAutoApprove({ total: sar(20000) }, thresholds)).toBe(false)
  })
})
