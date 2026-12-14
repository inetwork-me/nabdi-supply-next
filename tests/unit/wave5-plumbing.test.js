import { describe, it, expect, vi, beforeEach } from 'vitest'
import { promises as fs } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import * as R from '@/lib/domain/reports'
import { invoiceDisplayStatus, invoicesKpis, invoiceBalance, nextProviderInvoiceNo, nextBusinessDay, paymentStatus, termsDaysOf } from '@/lib/domain/invoices'
import { rollUp } from '@/lib/domain/pnl'

vi.mock('server-only', () => ({}))

const require = createRequire(import.meta.url)
const seed = (n) => require(`../../data/seed/${n}.json`)
const TODAY = '2026-12-10'

// ── reports: one ledger (decision 58) ────────────────────────────────────────

describe('reports tie to the batch P&L', () => {
  const d = { salesOrders: seed('salesOrders'), batches: seed('batches'), movements: seed('movements'), stockDocs: seed('stockDocs'), listings: seed('listings') }
  const w = R.windowOf('m6', TODAY)

  it('windows: last 6 closed Hijri months, and the 6 before', () => {
    expect(w).toMatchObject({ from: '2026-06-16', to: '2026-12-09', months: ['1448-01', '1448-02', '1448-03', '1448-04', '1448-05', '1448-06'] })
    expect(R.previousWindow(w).months).toEqual(['1447-07', '1447-08', '1447-09', '1447-10', '1447-11', '1447-12'])
    expect(R.windowOf('d30', TODAY)).toEqual({ from: '2026-11-11', to: TODAY })
    expect(R.windowOf('month', TODAY)).toMatchObject({ from: TODAY, to: TODAY })
  })

  it('stats = Σ product rows = Σ batch rows; the seed figures', () => {
    const ev = R.pnlEvents({ ...d, window: w })
    const rows = R.ledgerRows(ev, d.batches)
    const k = R.pnlKpis(rows, ev, d.batches)
    expect(k).toMatchObject({ sales: 4371943, cost: 3463120, gross: 908823, expiryLoss: 219000, expiredBatches: 4, fees: 0 })
    const products = R.productRows(rows)
    expect(products.reduce((s, r) => s + r.revenue, 0)).toBe(k.sales)
    expect(products.reduce((s, r) => s + r.gross, 0)).toBe(k.gross)
    for (const p of products) {
      const mine = rows.filter((r) => r.productId === p.productId)
      expect(rollUp(mine).revenue).toBe(p.revenue)
    }
    expect(k.net).toBe(k.gross - k.expiryLoss - k.otherLoss - k.fees)
    expect(R.expiryRows(ev, d.batches).filter((r) => r.kind === 'expired').reduce((s, r) => s + r.loss, 0)).toBe(k.expiryLoss)
    expect(R.dealSavings(ev, d.batches)).toEqual({ saved: 165600, qty: 90 })
  })

  it('periodStats (Dashboard) = the Reports ledger, month by month and branch by branch (decision 56)', () => {
    for (const r of seed('periodStats')) {
      expect(w.months).toContain(r.month)
      const [one] = R.periodStatsFromRecords({ ...d, months: [r.month], branchIds: [r.branchId], invoices: seed('invoices'), purchaseOrders: seed('purchaseOrders') })
      expect({ s: r.salesHalalas, c: r.cogsHalalas, e: r.expiryLossHalalas, p: r.purchasesHalalas }).toEqual({ s: one.salesHalalas, c: one.cogsHalalas, e: one.expiryLossHalalas, p: one.purchasesHalalas })
    }
  })

  it('ageing value = Σ live batches; donut shares sum to 100', () => {
    const rows = R.ageingRows(d.batches, d.movements, { today: TODAY })
    expect(R.ageingKpis(rows).value).toBe(R.ageBuckets(rows).reduce((s, b) => s + b.value, 0))
    expect(R.donutShares([3, 3, 3]).reduce((s, v) => s + v, 0)).toBe(100)
    expect(R.donutShares([0, 0])).toEqual([0, 0])
    expect(R.splitByWeight(10, [1, 1, 1])).toEqual([4, 3, 3])
  })
})

// ── invoices: derived status (decision 53) ───────────────────────────────────

describe('invoice display status and stats', () => {
  const inv = { id: 'I', kind: 'sales', total: 1000, dueAt: '2026-12-20', sentVia: { email: { at: 'x' } } }
  it('sales: due, partly paid, overdue, paid, not sent', () => {
    expect(invoiceDisplayStatus(inv, [], { today: TODAY })).toEqual({ key: 'due' })
    expect(invoiceDisplayStatus(inv, [{ invoiceId: 'I', amount: 400 }], { today: TODAY })).toEqual({ key: 'partlyPaid' })
    expect(invoiceDisplayStatus({ ...inv, dueAt: '2026-11-30' }, [], { today: TODAY })).toEqual({ key: 'overdue', days: 10 })
    expect(invoiceDisplayStatus(inv, [{ invoiceId: 'I', amount: 1000 }], { today: TODAY })).toEqual({ key: 'paid' })
    expect(invoiceDisplayStatus({ ...inv, sentVia: {} }, [], { today: TODAY })).toEqual({ key: 'notSent' })
  })
  it('purchase: a pending transfer shows transferring; due soon within 7 days', () => {
    const p = { ...inv, kind: 'purchase', dueAt: '2026-12-13' }
    expect(invoiceDisplayStatus(p, [], { today: TODAY })).toEqual({ key: 'dueSoon', days: 3 })
    expect(invoiceDisplayStatus(p, [{ invoiceId: 'I', amount: 1000, status: 'pending' }], { today: TODAY })).toEqual({ key: 'transferring' })
    expect(invoiceBalance(p, [{ invoiceId: 'I', amount: 1000, status: 'pending' }])).toMatchObject({ balance: 1000, pending: 1000 })
  })
  it('a transfer out counts as settled from the next business day (Fri/Sat skipped); terms from the order', () => {
    expect(nextBusinessDay('2026-12-10T12:00:00+03:00')).toBe('2026-12-13') // Thu → Sun
    expect(nextBusinessDay('2026-12-13')).toBe('2026-12-14')
    const t = { status: 'pending', at: '2026-12-10T12:00:00+03:00' }
    expect(paymentStatus(t, '2026-12-12')).toBe('pending')
    expect(paymentStatus(t, '2026-12-13')).toBe('settled')
    expect(paymentStatus({ status: 'pending' }, TODAY)).toBe('pending')
    expect(termsDaysOf('net-60')).toBe(60)
    expect(termsDaysOf('card', 30)).toBe(30)
  })
  it('the seed stats (map §2.0): owed 2,523.60 before backfill + INV-0319; overdue 518; collected 2,178.10', () => {
    const k = invoicesKpis(seed('invoices'), seed('payments'), { today: TODAY })
    expect(k).toMatchObject({ overdue: 51800, overdueCount: 1, oldestLateDays: 10, received: 217810, receivedCount: 3, nearestDueDays: 3 })
    expect(k.owedToYou).toBe(252360 + 379500)
  })
  it("provider invoice numbers continue the provider's series", () => {
    expect(nextProviderInvoiceNo([{ kind: 'purchase', counterpartyId: 'p', number: 'WH-INV-20931' }, { kind: 'purchase', counterpartyId: 'p', number: 'WH-INV-20544' }], 'p')).toBe('WH-INV-20932')
    expect(nextProviderInvoiceNo([], 'q', 'AB')).toBe('AB-INV-1001')
  })
})

// ── writes against a throw-away copy of the seed ─────────────────────────────

let store
let inv
let so
let prov

beforeEach(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-w5-'))
  await fs.cp(path.join(process.cwd(), 'data', 'seed'), path.join(dir, 'data', 'seed'), { recursive: true })
  vi.resetModules()
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
  inv = await import('@/lib/server/invoices-core')
  so = await import('@/lib/server/sales-orders-core')
  prov = await import('@/lib/server/providers-core')
})

const read = (c) => store.readCollection(c)
const find = async (c, id) => (await read(c)).find((x) => x.id === id)
const lock = (fn) => store.withStoreLock(fn)

describe('invoice writes', () => {
  it('delivering an SO issues its tax invoice once (INV-1448-0320)', async () => {
    const res = await lock(() => so.deliverSoLocked('SO-1448-067', { userId: 'u-reem' }))
    expect(res.so).toMatchObject({ status: 'delivered', invoiceId: 'INV-1448-0320' })
    const i = await find('invoices', 'INV-1448-0320')
    expect(i).toMatchObject({ kind: 'sales', counterpartyId: res.so.buyerProviderId, branchId: 'br-nakheel', status: 'issued' })
    expect(i.total).toBe(i.subtotal + i.vat)
    expect((await read('org')).nextInvoiceNo).toBe('0321')
    const again = await lock(() => inv.issueSalesInvoiceLocked('SO-1448-067'))
    expect(again.invoice.id).toBe('INV-1448-0320')
  })

  it('record payment: partial then full; too much refused; branch checked', async () => {
    await expect(lock(() => inv.recordPaymentLocked({ invoiceId: 'INV-1448-0318', amountHalalas: 90000, method: 'mada', userId: 'u-reem' }))).rejects.toMatchObject({ code: 'amountTooHigh' })
    await expect(lock(() => inv.recordPaymentLocked({ invoiceId: 'INV-1448-0318', amountHalalas: 100, method: 'mada', userId: 'u-majed' }))).rejects.toMatchObject({ code: 'notAllowed' })
    await expect(lock(() => inv.recordPaymentLocked({ invoiceId: 'INV-1448-0318', amountHalalas: 100, method: 'mada', date: '2026-12-11', userId: 'u-reem' }))).rejects.toMatchObject({ code: 'dateInFuture' })
    const a = await lock(() => inv.recordPaymentLocked({ invoiceId: 'INV-1448-0318', amountHalalas: 40000, method: 'bank-transfer', ref: 'TRX-1', userId: 'u-reem' }))
    expect(a.payment.id).toBe('PAY-1448-0144')
    expect(a.invoice.status).toBe('partly-paid')
    const b = await lock(() => inv.recordPaymentLocked({ invoiceId: 'INV-1448-0318', amountHalalas: 44640, method: 'mada', userId: 'u-reem' }))
    expect(b.invoice.status).toBe('paid')
    await expect(lock(() => inv.recordPaymentLocked({ invoiceId: 'INV-1448-0318', amountHalalas: 1, method: 'mada', userId: 'u-reem' }))).rejects.toMatchObject({ code: 'alreadyPaid' })
  })

  it('pay by transfer: pending until confirmed, then paid and credit back; mada settles at once', async () => {
    // WH-INV-20931 as if it had been issued on terms (it took the credit); seed invoices took none
    await lock(() => store.updateCollection('invoices', (rows) => rows.map((i) => (i.id === 'WH-INV-20931' ? { ...i, creditTakenHalalas: 845250 } : i))))
    const credit0 = (await read('org')).creditAvailableHalalas
    const p = await lock(() => inv.payPurchaseInvoiceLocked({ invoiceId: 'WH-INV-20931', amountHalalas: 845250, method: 'bank-transfer', userId: 'u-reem' }))
    expect(p.payment).toMatchObject({ status: 'pending', direction: 'out' })
    expect(p.payment.sentVia.whatsapp).toBeTruthy()
    expect(invoiceDisplayStatus(p.invoice, await read('payments'), { today: TODAY }).key).toBe('transferring')
    await expect(lock(() => inv.payPurchaseInvoiceLocked({ invoiceId: 'WH-INV-20931', amountHalalas: 100, method: 'mada', userId: 'u-reem' }))).rejects.toMatchObject({ code: 'paymentPending' })
    const c = await lock(() => inv.confirmPaymentOutLocked(p.payment.id, { userId: 'u-reem' }))
    expect(c.invoice.status).toBe('paid')
    expect((await read('org')).creditAvailableHalalas).toBe(credit0 + 845250)
    const m = await lock(() => inv.payPurchaseInvoiceLocked({ invoiceId: 'NV-77804', amountHalalas: 218500, method: 'mada', userId: 'u-reem' }))
    expect(m.payment.status).toBe('settled')
    expect(m.invoice.status).toBe('paid')
    // NV-77804 took no credit, so none comes back
    expect((await read('org')).creditAvailableHalalas).toBe(credit0 + 845250)
    expect((await find('invoices', 'WH-INV-20931')).creditTakenHalalas).toBe(0)
  })

  it('send: merges channels and counts reminders; a paid invoice gets no reminder', async () => {
    const s = await lock(() => inv.sendInvoiceLocked('INV-1448-0319', { channels: ['whatsapp', 'print'], userId: 'u-reem' }))
    expect(s.invoice.sentVia).toMatchObject({ whatsapp: { at: expect.any(String) }, printed: true, email: null })
    expect(s.invoice.status).toBe('sent')
    const r = await lock(() => inv.sendInvoiceLocked('INV-1448-0319', { channels: ['email'], reminder: true, userId: 'u-reem' }))
    expect(r.invoice).toMatchObject({ remindersSent: 1, sentVia: { whatsapp: { at: expect.any(String) }, email: { at: expect.any(String) } } })
    const paid = (await read('invoices')).find((i) => i.kind === 'sales' && i.status === 'paid')
    await expect(lock(() => inv.sendInvoiceLocked(paid.id, { channels: ['email'], reminder: true, userId: 'u-reem' }))).rejects.toMatchObject({ code: 'alreadyPaid' })
  })

  it('a received PO without an invoice gets the provider invoice for its good units', async () => {
    await lock(async () => {
      await store.updateCollection('invoices', (rows) => rows.filter((i) => i.id !== 'GMD-INV-48611'))
      await store.updateCollection('purchaseOrders', (rows) => rows.map((p) => (p.id === 'PO-1448-118' ? { ...p, invoiceId: null } : p)))
    })
    const credit0 = (await read('org')).creditAvailableHalalas
    const { invoice } = await lock(() => inv.recordPurchaseInvoiceLocked('PO-1448-118'))
    expect(invoice).toMatchObject({ id: 'GMD-INV-48611', kind: 'purchase', total: 1564000, counterpartyId: 'prv-gulf' })
    expect((await find('purchaseOrders', 'PO-1448-118')).invoiceId).toBe('GMD-INV-48611')
    expect((await read('org')).creditAvailableHalalas).toBe(credit0 - 1564000)
  })
})

describe('ratings and invites (decision 57)', () => {
  it('rate PO-116 once: running mean into the provider', async () => {
    const before = await find('providers', 'prv-al-waha')
    const r = await lock(() => prov.rateOrderLocked({ poId: 'PO-1448-116', scores: { onTime: 5, quality: 5, prices: 4, response: 5 }, userId: 'u-reem' }))
    expect(r.rating).toMatchObject({ overall: 4.8, providerId: 'prv-al-waha', public: true })
    expect(r.provider.ratingsCount).toBe(before.ratingsCount + 1)
    await expect(lock(() => prov.rateOrderLocked({ poId: 'PO-1448-116', scores: { onTime: 5, quality: 5, prices: 5, response: 5 }, userId: 'u-reem' }))).rejects.toMatchObject({ code: 'alreadyRated' })
    await expect(lock(() => prov.rateOrderLocked({ poId: 'PO-1448-125', scores: { onTime: 5, quality: 5, prices: 5, response: 5 }, userId: 'u-reem' }))).rejects.toMatchObject({ code: 'poNotDelivered' })
    await expect(lock(() => prov.rateOrderLocked({ poId: 'PO-1448-118', scores: { onTime: 6, quality: 5, prices: 5, response: 5 }, userId: 'u-reem' }))).rejects.toMatchObject({ code: 'scoresInvalid' })
  })

  it('invite by WhatsApp; the same mobile twice is refused; a known provider is refused', async () => {
    const r = await lock(() => prov.inviteProviderLocked({ name: 'مستوصف تجريبي', mobile: '0550009999', channels: ['whatsapp'], userId: 'u-reem' }))
    expect(r.invite).toMatchObject({ id: 'INVT-0001', mobile: '0550009999', status: 'sent', sentVia: { whatsapp: { at: expect.any(String) } } })
    await expect(lock(() => prov.inviteProviderLocked({ name: 'Again', mobile: '055 000 9999', channels: ['sms'], userId: 'u-reem' }))).rejects.toMatchObject({ code: 'alreadyInvited' })
    await expect(lock(() => prov.inviteProviderLocked({ name: 'Al Waha', email: 'sales@alwaha-supplies.example', channels: ['email'], userId: 'u-reem' }))).rejects.toMatchObject({ code: 'alreadyOnNabdi' })
    await expect(lock(() => prov.inviteProviderLocked({ name: 'X', mobile: '123', channels: ['sms'], userId: 'u-reem' }))).rejects.toMatchObject({ code: 'nameInvalid' })
  })
})

describe('review fixes', () => {
  it('CSV: text Excel would run gets an apostrophe; numbers and amounts do not', async () => {
    const { toCsv } = await import('@/lib/csv')
    const csv = toCsv(['a', 'b', 'c', 'd'], [['=HYPERLINK("x")', '-12.50', -3, '@me']])
    expect(csv.split('\r\n')[1]).toBe(`"'=HYPERLINK(""x"")",-12.50,-3,'@me`)
  })
  it('periodStats keep expiry and other write-offs apart (dashboard profit subtracts both)', () => {
    const rows = seed('periodStats')
    expect(rows.every((r) => typeof r.otherLossHalalas === 'number')).toBe(true)
    const w = R.windowOf('m6', TODAY)
    const ev = R.pnlEvents({ salesOrders: seed('salesOrders'), batches: seed('batches'), movements: seed('movements'), stockDocs: seed('stockDocs'), window: w })
    const months = new Set(w.months)
    const expiry = rows.filter((r) => months.has(r.month)).reduce((s, r) => s + r.expiryLossHalalas, 0)
    expect(expiry).toBe(R.lossesOf(ev, seed('batches')).expiry)
  })
})
