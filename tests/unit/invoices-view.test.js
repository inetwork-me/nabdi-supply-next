import { describe, it, expect } from 'vitest'
import { createTranslator } from 'use-intl'
import {
  amountError, defaultChannels, defaultRecordInvoice, filterInvoiceRows, filterPaymentRows, lineSummary, paymentDisplay,
  parseAmount, recordDateError, sentLines, termsDays, daysLeft, periodKey, methodKey,
} from '@/lib/domain/invoices-view'
import { invoiceDisplayStatus, invoicesKpis } from '@/lib/domain/invoices'
import { windowOf } from '@/lib/domain/reports'
import invoices from '../../data/seed/invoices.json'
import payments from '../../data/seed/payments.json'
import ar from '../../messages/ar/invoices.json'
import en from '../../messages/en/invoices.json'

const TODAY = '2026-12-10'

describe('invoices-view', () => {
  it('parses amounts into halalas', () => {
    expect(parseAmount('846.40')).toBe(84640)
    expect(parseAmount('1,234.5')).toBe(123450)
    expect(parseAmount('12')).toBe(1200)
    expect(parseAmount('0')).toBeNull()
    expect(parseAmount('1.234')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
    expect(parseAmount('')).toBeNull()
  })

  it('checks amount and date rules', () => {
    expect(amountError(null, 100)).toBe('amountInvalid')
    expect(amountError(101, 100)).toBe('amountTooHigh')
    expect(amountError(100, 100)).toBeNull()
    expect(recordDateError('2026-12-11', { today: TODAY, issuedAt: '2026-12-09T16:10:00+03:00' })).toBe('dateInFuture')
    expect(recordDateError('2026-12-08', { today: TODAY, issuedAt: '2026-12-09T16:10:00+03:00' })).toBe('dateBeforeInvoice')
    expect(recordDateError('2026-12-09', { today: TODAY, issuedAt: '2026-12-09T16:10:00+03:00' })).toBeNull()
  })

  it('defaults the Record dialog to the oldest overdue, else the nearest due', () => {
    const opts = [
      { id: 'A', dueAt: '2027-01-07', balance: 1 },
      { id: 'B', dueAt: '2026-11-30', balance: 1 },
      { id: 'C', dueAt: '2026-11-20', balance: 0 },
    ]
    expect(defaultRecordInvoice(opts, TODAY)).toBe('B')
    expect(defaultRecordInvoice(opts.filter((o) => o.id !== 'B'), TODAY)).toBe('A')
    expect(defaultRecordInvoice([], TODAY)).toBeNull()
  })

  it('reads terms, line summary, channels and sent lines', () => {
    expect(termsDays('net-30')).toBe(30)
    expect(termsDays('cash')).toBeNull()
    expect(lineSummary({ lines: [{ productId: 'p', qty: 4 }, { productId: 'q', qty: 1 }] })).toEqual({ productId: 'p', qty: 4, more: 1 })
    expect(defaultChannels(null, { whatsapp: '1', email: 'e' })).toEqual({ whatsapp: true, sms: false, email: true, print: false })
    expect(defaultChannels({ sms: { at: 'x' } }, { whatsapp: '1', sms: '2', email: 'e' })).toEqual({ whatsapp: false, sms: true, email: false, print: false })
    const inv318 = invoices.find((i) => i.id === 'INV-1448-0318')
    expect(sentLines(inv318.sentVia).map((l) => l.state)).toEqual(['sent', 'opened', 'notSent'])
    expect(sentLines({ printed: true }).at(-1)).toEqual({ key: 'print', state: 'printed', at: null })
    expect(daysLeft('2027-01-07', TODAY)).toBe(28)
    expect(periodKey('d90')).toBe('d90')
    expect(periodKey('all')).toBe('all_proposed')
    expect(methodKey('cash')).toBe('cash_proposed')
  })

  it('filters and sorts rows', () => {
    const rows = [
      { id: 'INV-1', number: 'INV-1', partyName: { ar: 'الشفاء', en: 'Shifa' }, branchId: 'a', issuedAt: '2026-12-01T10:00:00+03:00', display: { key: 'due' } },
      { id: 'INV-2', number: 'INV-2', partyName: { ar: 'النخبة', en: 'Nukhba' }, branchId: 'b', issuedAt: '2026-06-01T10:00:00+03:00', display: { key: 'paid' } },
    ]
    const w = windowOf('d90', TODAY)
    expect(filterInvoiceRows(rows, { window: w }).map((r) => r.id)).toEqual(['INV-1'])
    expect(filterInvoiceRows(rows, {}).map((r) => r.id)).toEqual(['INV-1', 'INV-2'])
    expect(filterInvoiceRows(rows, { q: 'nukh' }).map((r) => r.id)).toEqual(['INV-2'])
    expect(filterInvoiceRows(rows, { branch: 'a', status: 'paid' })).toEqual([])
    const pays = [{ id: 'PAY-1', direction: 'in', at: '2026-12-01T10:00:00+03:00' }, { id: 'PAY-2', direction: 'out', status: 'pending', at: '2026-12-02T10:00:00+03:00' }]
    expect(filterPaymentRows(pays, { status: 'out' }).map((p) => p.id)).toEqual(['PAY-2'])
    expect(paymentDisplay(pays[1])).toEqual({ key: 'transferring', tone: 'info' })
    expect(paymentDisplay({ direction: 'out' })).toEqual({ key: 'out', tone: 'secondary' })
  })
})

describe('invoices stats from the seed', () => {
  const k = invoicesKpis(invoices, payments, { today: TODAY })
  it('owed, overdue, you owe, collected', () => {
    expect(k.owedToYou).toBe(631860)
    expect(k.owedCount).toBe(4)
    expect(k.overdue).toBe(51800)
    expect(k.oldestLateDays).toBe(10)
    expect(k.youOwe).toBe(845250 + 218500 + 773030 + 1564000)
    expect(k.nearestDueDays).toBe(3)
    expect(k.received).toBe(217810)
    expect(k.receivedCount).toBe(3)
  })
  it('INV-1448-0297 is 10 days overdue', () => {
    expect(invoiceDisplayStatus(invoices.find((i) => i.id === 'INV-1448-0297'), payments, { today: TODAY })).toEqual({ key: 'overdue', days: 10 })
  })
})

describe('invoices messages', () => {
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]))
  it('AR and EN have the same keys', () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort())
  })
  it('format the designed copy', () => {
    const ta = createTranslator({ locale: 'ar', messages: { invoices: ar }, namespace: 'invoices' })
    const te = createTranslator({ locale: 'en', messages: { invoices: en }, namespace: 'invoices' })
    expect(ta('kpi.owedCount', { count: 2 })).toBe('فاتورتين ما انسدّت')
    expect(ta('kpi.overdueCount', { count: 1, days: 10 })).toBe('فاتورة وحدة متأخرة 10 أيام')
    expect(ta('kpi.nearestDue', { days: 3 })).toBe('أقربها تستحق بعد 3 أيام')
    expect(ta('status.overdue', { days: 10 })).toBe('متأخرة 10 أيام')
    expect(te('kpi.collectedCount', { count: 3 })).toBe('From 3 payments received')
    expect(te('table.summaryInvoices', { from: 1, to: 4, total: 38 })).toBe('Showing 1 to 4 of 38 invoices')
    const all = [...keys(ar).map((k) => ta(k, { count: 2, days: 3, total: 3, from: 1, to: 2 })), ...keys(en).map((k) => te(k, { count: 2, days: 3, total: 3, from: 1, to: 2 }))]
    expect(all.some((s) => /(^|\s)تم(\s|$)/.test(s))).toBe(false)
  })
})
