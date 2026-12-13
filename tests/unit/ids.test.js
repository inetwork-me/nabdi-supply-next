import { describe, it, expect } from 'vitest'
import { nextDocNo, isDocNo, ltr, docWidth } from '@/lib/domain/ids'

describe('ids.nextDocNo', () => {
  it('increments the highest number for the prefix and Hijri year', () => {
    expect(nextDocNo(['PO-1448-125', 'PO-1448-118', 'PO-1447-900', 'SO-1448-200'], 'PO', 1448)).toBe('PO-1448-126')
  })
  it('INV uses 4 digits by default', () => {
    expect(docWidth('INV')).toBe(4)
    expect(nextDocNo(['INV-1448-0318', 'INV-1448-0297'], 'INV', 1448)).toBe('INV-1448-0319')
  })
  it('PAY and OFR default to 4 digits; width is inferred from existing ids', () => {
    expect(nextDocNo(['PAY-1448-0141', 'PAY-1448-0139'], 'PAY', 1448)).toBe('PAY-1448-0142')
    expect(nextDocNo([], 'PAY', 1448)).toBe('PAY-1448-0001')
    expect(nextDocNo([], 'OFR', 1448)).toBe('OFR-1448-0001')
    expect(docWidth('PAY')).toBe(4)
    expect(docWidth('OFR')).toBe(4)
    expect(nextDocNo(['XYZ-1448-00041'], 'XYZ', 1448)).toBe('XYZ-1448-00042') // unknown prefix, width from data
    expect(nextDocNo(['PO-1448-0007', 'PO-1448-012'], 'PO', 1448)).toBe('PO-1448-0013') // widest seen wins
    expect(nextDocNo(['PAY-1447-00009'], 'PAY', 1448)).toBe('PAY-1448-0001') // other year: default width
  })
  it('starts at 1 for a new year or empty list', () => {
    expect(nextDocNo([], 'PO', 1449)).toBe('PO-1449-001')
    expect(nextDocNo(undefined, 'GRN', 1448)).toBe('GRN-1448-001')
    expect(nextDocNo(['PO-1448-125'], 'PO', 1449)).toBe('PO-1449-001')
  })
  it('explicit width, and never truncates past it', () => {
    expect(nextDocNo(['RFQ-1448-058'], 'RFQ', 1448, 5)).toBe('RFQ-1448-00059')
    expect(nextDocNo(['PO-1448-999'], 'PO', 1448)).toBe('PO-1448-1000')
  })
  it('ignores look-alikes', () => {
    expect(nextDocNo(['XPO-1448-500', 'PO-1448-12a', 'PO-1448-'], 'PO', 1448)).toBe('PO-1448-001')
  })
})

describe('ids.isDocNo', () => {
  it('accepts known prefixes with the right width', () => {
    for (const id of ['PO-1448-125', 'SO-1448-074', 'RFQ-1448-058', 'INV-1448-0318', 'GRN-1448-087', 'RET-1448-009', 'PAY-1448-0141', 'OFR-1448-0012']) expect(isDocNo(id)).toBe(true)
    expect(isDocNo('PO-1448-125', 'PO')).toBe(true)
    expect(isDocNo('PO-1448-125', 'SO')).toBe(false)
  })
  it('rejects batches, tickets, short sequences and junk', () => {
    for (const id of ['B-2611-0412', 'TCK-0142', 'INV-1448-318', 'PAY-1448-141', 'PO-148-125', 'po-1448-125', '', null, undefined, 'WH-INV-20931']) expect(isDocNo(id)).toBe(false)
  })
})

describe('ids.ltr', () => {
  it('wraps in LRI … PDI once', () => {
    expect(ltr('PO-1448-125')).toBe('\u2066PO-1448-125\u2069')
    expect(ltr(ltr('B-2611-0412'))).toBe('\u2066B-2611-0412\u2069')
    expect(ltr('')).toBe('')
    expect(ltr(null)).toBe('')
    expect(ltr(966552147730)).toBe('\u2066966552147730\u2069')
  })
})
