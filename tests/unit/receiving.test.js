import { describe, it, expect } from 'vitest'
import {
  lineOutcome, receiveTotals, validateReceive, returnLinesFromReceive, newBatchPrice, durationMinutes, awaitingStatus,
  arrivalCaption, sortAwaiting, linesSummary, awaitingKpis, periodFrom, receivingTimeKpi, receiptValue, receiptsKpis,
  discrepancies30, returnValue, returnsKpis, returnableQty, shortName,
} from '@/lib/domain/receiving'

const today = '2026-12-10'

// PO-1448-125: gloves L 250 @ 22.80, masks 300 @ 3.90, caps 120 @ 4.00 = 7,350.00 + 1,102.50 = 8,452.50.
const po125 = [
  { productId: 'prd-gloves-l', ordered: 250, priceHalalas: 2280, batchId: 'B-2612-0318', expiry: '2028-01-26' },
  { productId: 'prd-masks', ordered: 300, priceHalalas: 390, batchId: 'B-2611-0907', expiry: '2027-10-15' },
  { productId: 'prd-caps', ordered: 120, priceHalalas: 400, batchId: 'B-2610-0221', expiry: '2028-07-03' },
]

describe('lineOutcome', () => {
  it('splits the ordered qty into good, damaged and short', () => {
    expect(lineOutcome({ ordered: 300, received: 300 })).toEqual({ ordered: 300, received: 300, good: 300, damaged: 0, short: 0 })
    expect(lineOutcome({ ordered: 300, received: 280, condition: 'damaged' })).toMatchObject({ good: 280, damaged: 20, short: 0 })
    expect(lineOutcome({ ordered: 300, received: 280, condition: 'wrong' })).toMatchObject({ damaged: 20, short: 0 })
    expect(lineOutcome({ ordered: 120, received: 100, condition: 'good' })).toMatchObject({ good: 100, damaged: 0, short: 20 })
    expect(lineOutcome({ ordered: 120, received: 100, condition: 'short' })).toMatchObject({ short: 20 })
  })
  it('clamps received to 0…ordered', () => {
    expect(lineOutcome({ ordered: 10, received: 15 }).good).toBe(10)
    expect(lineOutcome({ ordered: 10, received: -3 })).toMatchObject({ good: 0, short: 10 })
    expect(lineOutcome({ ordered: 10, received: Number.NaN })).toMatchObject({ good: 0, short: 10 })
  })
})

describe('receiveTotals', () => {
  it('full PO-1448-125: matched, payable = the PO total', () => {
    const t = receiveTotals(po125.map((l) => ({ ...l, received: l.ordered })))
    expect(t).toMatchObject({ ordered: 670, good: 670, damaged: 0, short: 0, batchCount: 3, net: 735000, vat: 110250, payable: 845250, status: 'matched' })
  })
  it('Figma case: 20 damaged masks → 7,272.00 + 1,090.80 = 8,362.80', () => {
    const lines = po125.map((l) => ({ ...l, received: l.productId === 'prd-masks' ? 280 : l.ordered, condition: l.productId === 'prd-masks' ? 'damaged' : 'good' }))
    expect(receiveTotals(lines)).toMatchObject({ good: 650, damaged: 20, short: 0, net: 727200, vat: 109080, payable: 836280, status: 'discrepancy' })
  })
  it('damaged + short: payable follows the good qty only', () => {
    const lines = [
      { ...po125[0], received: 250 },
      { ...po125[1], received: 280, condition: 'damaged' },
      { ...po125[2], received: 100, condition: 'good' },
    ]
    const t = receiveTotals(lines)
    // 250×22.80 + 280×3.90 + 100×4.00 = 5,700 + 1,092 + 400 = 7,192.00 → +1,078.80 = 8,270.80
    expect(t).toMatchObject({ good: 630, damaged: 20, short: 20, net: 719200, vat: 107880, payable: 827080, status: 'discrepancy' })
  })
  it('counts distinct batches with good qty, case-insensitive', () => {
    expect(receiveTotals([{ ordered: 1, received: 1, batchId: 'b-2612-0001' }, { ordered: 1, received: 1, batchId: 'B-2612-0001' }, { ordered: 1, received: 0, batchId: 'B-2612-0002' }]).batchCount).toBe(1)
  })
})

describe('validateReceive', () => {
  const ok = po125.map((l) => ({ ...l, received: l.ordered }))
  it('accepts the seeded PO', () => {
    expect(validateReceive({ lines: ok, receivedOn: today, today })).toEqual([])
  })
  it('flags qty, batch, expiry and date problems', () => {
    const codes = (lines, receivedOn = today) => validateReceive({ lines, receivedOn, today }).map((e) => `${e.index}:${e.code}`)
    expect(codes([{ ...ok[0], received: 251 }])).toEqual(['0:qtyOverOrdered_proposed'])
    expect(codes([{ ...ok[0], received: 2.5 }])).toEqual(['0:qtyInvalid'])
    expect(codes([{ ...ok[0], batchId: '' }])).toEqual(['0:batchRequired'])
    expect(codes([{ ...ok[0], batchId: 'X-1' }])).toEqual(['0:batchNoInvalid'])
    expect(codes([ok[0], { ...ok[1], batchId: 'B-2612-0318' }])).toEqual(['1:batchOtherProduct'])
    expect(codes([{ ...ok[0], expiry: null }])).toEqual(['0:expiryRequired'])
    expect(codes([{ ...ok[0], expiry: null, noExpiry: true }])).toEqual([])
    expect(codes([{ ...ok[0], expiry: today }])).toEqual(['0:expiryInvalid'])
    expect(codes(ok.map((l) => ({ ...l, received: 0 })))).toEqual(['-1:nothingReceived'])
    expect(codes(ok, '2026-12-11')).toEqual(['-1:receivedOnFuture'])
  })
  it('a zero line needs no batch or expiry', () => {
    expect(validateReceive({ lines: [ok[0], { ...ok[1], received: 0, batchId: '', expiry: null }], receivedOn: today, today })).toEqual([])
  })
})

describe('returnLinesFromReceive', () => {
  it('one line per damaged / short product with its reason', () => {
    const lines = [
      { productId: 'a', ordered: 10, received: 10, batchId: 'B-2612-0001' },
      { productId: 'b', ordered: 300, received: 280, condition: 'damaged', batchId: 'b-2611-0907' },
      { productId: 'c', ordered: 120, received: 100, batchId: 'B-2610-0221' },
      { productId: 'd', ordered: 5, received: 0, condition: 'wrong', batchId: '' },
    ]
    expect(returnLinesFromReceive(lines)).toEqual([
      { productId: 'b', batchId: 'B-2611-0907', qty: 20, reasonKey: 'damaged' },
      { productId: 'c', batchId: 'B-2610-0221', qty: 20, reasonKey: 'short' },
      { productId: 'd', batchId: null, qty: 5, reasonKey: 'wrong-item' },
    ])
  })
})

describe('small helpers', () => {
  it('new batch price: latest live price, else cost + margin', () => {
    expect(newBatchPrice({ costHalalas: 400, latestPriceHalalas: 520 })).toBe(520)
    expect(newBatchPrice({ costHalalas: 400, minMarginPct: 15 })).toBe(460)
    expect(newBatchPrice({ costHalalas: 400 })).toBe(432)
  })
  it('duration from arrival to confirmation', () => {
    expect(durationMinutes('2026-12-10T10:20:00+03:00', '2026-12-10T10:45:00+03:00')).toBe(25)
    expect(durationMinutes(null, '2026-12-10T10:45:00+03:00')).toBeNull()
    expect(durationMinutes('2026-12-10T11:20:00+03:00', '2026-12-10T10:45:00+03:00')).toBeNull()
  })
  it('short names for captions', () => {
    expect(shortName('كمامات جراحية 3 طبقات (50)')).toBe('كمامات جراحية')
    expect(shortName('Surgical masks 3-ply (50)')).toBe('Surgical masks')
    expect(shortName('Thermometer')).toBe('Thermometer')
  })
  it('periods', () => {
    expect(periodFrom(today, '30')).toBe('2026-11-11')
    expect(periodFrom(today, '90')).toBe('2026-09-12')
    expect(periodFrom(today, 'year')).toBe('2026-01-01')
    expect(periodFrom(today, 'any')).toBeNull()
  })
})

describe('awaiting receipt', () => {
  const pos = [
    { id: 'PO-1448-119', status: 'accepted', expectedAt: '2026-12-14', lines: [{ productId: 'x', qty: 10, priceHalalas: 100 }] },
    { id: 'PO-1448-121', status: 'preparing', expectedAt: '2026-12-11', lines: [{ productId: 'x', qty: 10, priceHalalas: 100 }] },
    { id: 'PO-1448-123', status: 'shipped', expectedAt: today, expectedBy: '2026-12-10T16:00:00+03:00', lines: [{ productId: 'x', qty: 10, priceHalalas: 100 }] },
    { id: 'PO-1448-125', status: 'shipped', expectedAt: today, arrivedAt: '2026-12-10T10:20:00+03:00', lines: [{ productId: 'x', qty: 10, priceHalalas: 100 }] },
  ]
  it('row status, sort (arrived first, then expected date) and arrival captions', () => {
    expect(pos.map(awaitingStatus)).toEqual(['accepted', 'preparing', 'shipped', 'arrived'])
    expect(sortAwaiting(pos).map((p) => p.id)).toEqual(['PO-1448-125', 'PO-1448-123', 'PO-1448-121', 'PO-1448-119'])
    expect(sortAwaiting(pos).map((p) => arrivalCaption(p, today).kind)).toEqual(['arrived', 'todayBefore', 'tomorrow', 'inDays'])
    expect(arrivalCaption(pos[0], today)).toEqual({ kind: 'inDays', days: 4 })
    expect(arrivalCaption({ expectedAt: '2026-12-08' }, today)).toEqual({ kind: 'late', days: 2 })
  })
  it('KPIs', () => {
    expect(awaitingKpis(pos, today)).toEqual({ count: 4, today: 2, valueHalalas: 4 * 1150 })
  })
  it('lines summary: one shared unit, or none', () => {
    const products = { a: { unit: { ar: 'علبة', en: 'box' } }, b: { unit: { ar: 'عبوة', en: 'bag' } } }
    expect(linesSummary([{ productId: 'a', qty: 2 }, { productId: 'a', qty: 3 }], products)).toEqual({ count: 2, qty: 5, unit: products.a.unit })
    expect(linesSummary([{ productId: 'a', qty: 2 }, { productId: 'b', qty: 3 }], products).unit).toBeNull()
  })
})

describe('receipt and return KPIs', () => {
  const receipts = [
    { id: 'GRN-1', status: 'matched', receivedAt: '2026-12-07T12:00:00+03:00', durationMin: 20, lines: [{ batchId: 'B1', qtyReceived: 5, productId: 'p' }] },
    { id: 'GRN-2', status: 'discrepancy', receivedAt: '2026-12-04T12:00:00+03:00', durationMin: 40, lines: [{ batchId: 'B2', qtyReceived: 5, productId: 'p' }] },
    { id: 'GRN-3', status: 'matched', receivedAt: '2026-08-01T12:00:00+03:00', durationMin: 10, lines: [{ batchId: 'B3', qtyReceived: 5, productId: 'p' }] },
  ]
  it('receiving time: 90 days vs the 90 before', () => {
    expect(receivingTimeKpi(receipts, today)).toEqual({ minutes: 30, delta: 20 })
    expect(receivingTimeKpi([], today)).toEqual({ minutes: null, delta: null })
  })
  it('receipt value: stored payable, else received × PO price + VAT', () => {
    expect(receiptValue({ payableHalalas: 123, lines: [] })).toBe(123)
    const po = { lines: [{ productId: 'p', priceHalalas: 390 }] }
    expect(receiptValue({ lines: [{ productId: 'p', qtyReceived: 20 }] }, po)).toBe(8970)
  })
  it('receipts KPIs and discrepancies in 30 days', () => {
    const k = receiptsKpis(receipts, today, () => 1000)
    expect(k).toMatchObject({ count: 2, countDelta: 1, matched: 1, matchedPct: 50, matchedDelta: -50, batches: 2, batchesDelta: 1, valueHalalas: 2000, valueDeltaPct: 100 })
    expect(discrepancies30(receipts, today)).toBe(1)
  })
  it('returns: value, KPIs and what is still returnable', () => {
    const po = { lines: [{ productId: 'p', priceHalalas: 390 }] }
    expect(returnValue({ lines: [{ productId: 'p', qty: 20 }] }, po)).toBe(8970)
    expect(returnValue({ lines: [{ productId: 'q', batchId: 'B', qty: 2 }] }, po, { B: { costHalalas: 100 } })).toBe(230)
    const rets = [
      { id: 'R1', grnId: 'G', status: 'awaiting-provider', createdAt: '2026-12-04T10:00:00+03:00', resolvedAt: null, lines: [{ batchId: 'B', qty: 3 }] },
      { id: 'R2', grnId: 'G', status: 'credited', createdAt: '2026-11-18T10:00:00+03:00', resolvedAt: '2026-11-21T10:00:00+03:00', lines: [{ batchId: 'B', qty: 2 }] },
      { id: 'R3', grnId: 'G', status: 'rejected', createdAt: '2026-11-12T10:00:00+03:00', resolvedAt: '2026-11-15T10:00:00+03:00', lines: [{ batchId: 'B', qty: 4 }] },
      { id: 'R4', grnId: 'G', status: 'awaiting-provider', fromReceipt: true, createdAt: today, lines: [{ batchId: 'B', qty: 20 }] },
    ]
    expect(returnsKpis(rets, today, () => 100)).toEqual({ open: 2, valueHalalas: 400, valueCount: 4, creditedHalalas: 100, creditedCount: 1, avgDays: 3, avgDelta: null })
    expect(returnableQty({ grnId: 'G', batchId: 'B', qtyReceived: 10, returns: rets })).toBe(5)
    expect(returnableQty({ grnId: 'G', batchId: 'B', qtyReceived: 10, returns: rets, free: 2 })).toBe(2)
    expect(returnableQty({ grnId: 'X', batchId: 'B', qtyReceived: 10, returns: rets })).toBe(10)
  })
})
