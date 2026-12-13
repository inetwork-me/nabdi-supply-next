import { describe, it, expect } from 'vitest'
import { vat, totals, formatMoney, formatAmount, sar, linesTotal } from '@/lib/money'

describe('money', () => {
  it('VAT 15% in halalas', () => {
    expect(vat(sar(8705))).toBe(sar(1305.75))
    expect(totals(sar(8030)).total).toBe(sar(9234.5))
    expect(totals(sar(736)).vat).toBe(sar(110.4))
  })
  it('line totals', () => {
    expect(linesTotal([{ qty: 250, unit: sar(22) }, { qty: 280, unit: sar(14.5) }, { qty: 120, unit: sar(9) }])).toBe(sar(10640))
  })
  it('formats EN and AR', () => {
    expect(formatMoney(sar(1234.5), 'en')).toBe('SAR 1,234.50')
    expect(formatMoney(sar(1234.5), 'ar')).toBe('1,234.50 ر.س')
    expect(formatMoney(sar(17089), 'en', { decimals: false })).toBe('SAR 17,089')
    expect(formatAmount(sar(4350), { decimals: 'auto' })).toBe('4,350')
  })
  it('VAT rounds symmetrically', () => {
    expect(vat(1250)).toBe(188)
    expect(vat(-1250)).toBe(-188)
  })
  it('negatives keep the minus in front', () => {
    expect(formatMoney(-sar(3450), 'en')).toBe('\u2212SAR 3,450.00')
    expect(formatMoney(-sar(54), 'ar')).toBe('\u2066\u221254.00\u2069 ر.س')
    expect(formatMoney(-sar(760), 'ar', { currency: false })).toBe('\u2066\u2212760.00\u2069')
    expect(formatMoney(sar(2090), 'en', { sign: 'always' })).toBe('+SAR 2,090.00')
  })
})
