import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  approvalState, displayStatus, poStage, productsSummary, tabOf, filterRows, periodStart, inProgressKpis, approvalKpis,
  completedKpis, outcome, reopenRfq, rfqToReopen, historyEvents, lineStatus, lateDays, whatsappHref, byIdDesc, TAB_STATUSES, STATUS_TONE,
} from '@/lib/domain/purchase-orders'
import { applyApproval } from '@/lib/domain/po-status'
import { sar } from '@/lib/money'

const seed = (name) => JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../data/seed', `${name}.json`), 'utf8'))
const pos = seed('purchaseOrders')
const byId = Object.fromEntries(pos.map((p) => [p.id, p]))
const products = Object.fromEntries(seed('products').map((p) => [p.id, p]))
const TODAY = '2026-12-10'
const REEM = { userId: 'u-reem', limitHalalas: sar(20000), secondApproverId: 'u-fahad-q' }
const FAHAD = { userId: 'u-fahad-q', limitHalalas: null, secondApproverId: 'u-fahad-q' }

describe('display status and approvals', () => {
  it('PO-124 is over Reem\'s limit, waiting for her first approval', () => {
    const s = approvalState(byId['PO-1448-124'], REEM)
    expect(s).toMatchObject({ mine: true, step: 1, overLimit: true, awaitingSecond: false })
    expect(displayStatus(byId['PO-1448-124'], REEM)).toBe('overLimit')
  })
  it('PO-122 is within the limit; PO-127 is a draft', () => {
    expect(displayStatus(byId['PO-1448-122'], REEM)).toBe('pendingApproval')
    expect(approvalState(byId['PO-1448-122'], REEM).overLimit).toBe(false)
    expect(displayStatus(byId['PO-1448-127'], REEM)).toBe('draft')
  })
  it('after the first approval PO-124 waits for finance; Fahad sees it as his to approve', () => {
    const po = byId['PO-1448-124']
    const r = applyApproval(po, 'u-reem', { limitHalalas: sar(20000), secondApproverId: 'u-fahad-q', at: 'x' })
    const next = { ...po, approvals: r.approvals, status: r.status }
    expect(next.status).toBe('pending-approval')
    expect(displayStatus(next, REEM)).toBe('awaitingFinance')
    expect(approvalState(next, REEM).mine).toBe(false)
    expect(approvalState(next, FAHAD)).toMatchObject({ mine: true, step: 2, overLimit: false, awaitingSecond: true })
    expect(displayStatus(next, FAHAD)).toBe('pendingApproval')
  })
  it('delivered with a discrepancy GRN is received short', () => {
    expect(displayStatus(byId['PO-1448-116'], { ...REEM, receipts: [{ status: 'discrepancy' }] })).toBe('deliveredShort')
    expect(displayStatus(byId['PO-1448-118'], { ...REEM, receipts: [{ status: 'matched' }] })).toBe('delivered')
    expect(displayStatus(byId['PO-1448-125'], REEM)).toBe('shipped')
  })
  it('every display status has a tone and belongs to one tab', () => {
    const all = Object.values(TAB_STATUSES).flat()
    expect(new Set(all).size).toBe(all.length)
    for (const s of all) expect(STATUS_TONE[s]).toBeTruthy()
    expect(tabOf('pending-approval')).toBe('approval')
    expect(tabOf('shipped')).toBe('inProgress')
    expect(tabOf('cancelled')).toBe('completed')
  })
})

describe('stepper stage', () => {
  it('maps STEPS to the 5 Figma stages', () => {
    expect(poStage('draft')).toBe(0)
    expect(poStage('pending-approval')).toBe(0)
    expect(poStage('approved')).toBe(1)
    expect(poStage('accepted')).toBe(2)
    expect(poStage('preparing')).toBe(2)
    expect(poStage('shipped')).toBe(3)
    expect(poStage('delivered')).toBe(5)
    expect(poStage('closed')).toBe(5)
    expect(poStage('cancelled')).toBe(-1)
  })
})

describe('cells', () => {
  it('products summary: count, qty and shared unit', () => {
    const s = productsSummary(byId['PO-1448-125'], products)
    expect(s).toMatchObject({ count: 3, qty: 670, single: null })
    expect(s.unit?.en).toBe('box')
    const one = productsSummary(byId['PO-1448-127'], products)
    expect(one.single).toMatchObject({ qty: 200 })
    expect(one.single.name.ar).toBe('قفازات نيتريل M')
  })
  it('late days and outcome', () => {
    expect(lateDays(byId['PO-1448-116'])).toBe(1)
    expect(lateDays(byId['PO-1448-125'])).toBe(null)
    expect(outcome(byId['PO-1448-110'])).toMatchObject({ kind: 'cancelled' })
    expect(outcome(byId['PO-1448-112'], { invoice: { status: 'paid' } })).toEqual({ kind: 'invoicePaid' })
    expect(outcome(byId['PO-1448-116'], { receipts: [{ lines: [{ issue: { ar: 'x', en: 'x' } }] }] })).toMatchObject({ kind: 'issue' })
    expect(outcome(byId['PO-1448-118'])).toMatchObject({ kind: 'receipt' })
  })
  it('line status', () => {
    const po = byId['PO-1448-116']
    const masks = po.lines.find((l) => l.productId === 'prd-masks')
    // GRN-1448-089: 300 ordered, 280 good, 20 damaged → 20 damaged, 0 short (qtyReceived already excludes damaged).
    expect(lineStatus(po, masks, [{ productId: 'prd-masks', qtyOrdered: 300, qtyReceived: 280, qtyDamaged: 20 }])).toEqual({ key: 'issues', damaged: 20, short: 0 })
    expect(lineStatus(po, masks, [{ productId: 'prd-masks', qtyReceived: 270, qtyDamaged: 20 }])).toEqual({ key: 'issues', damaged: 20, short: 10 })
    expect(lineStatus(po, masks, [{ productId: 'prd-masks', qtyReceived: 290, qtyDamaged: 0, qtyShort: 10 }])).toEqual({ key: 'issues', damaged: 0, short: 10 })
    expect(lineStatus(po, masks, [{ productId: 'prd-masks', qtyReceived: 300, qtyDamaged: 0 }])).toEqual({ key: 'received' })
    expect(lineStatus(byId['PO-1448-125'], byId['PO-1448-125'].lines[0])).toEqual({ key: 'shipped' })
    expect(lineStatus(byId['PO-1448-124'], byId['PO-1448-124'].lines[0])).toEqual({ key: 'notShipped' })
  })
  it('WhatsApp link from a Saudi mobile', () => {
    expect(whatsappHref('055 000 1201')).toBe('https://wa.me/966550001201')
    expect(whatsappHref('')).toBe(null)
  })
})

describe('history', () => {
  it('PO-125: newest first, approval by a named user', () => {
    const h = historyEvents(byId['PO-1448-125'])
    expect(h.map((e) => e.kind)).toEqual(['shipped', 'preparing', 'accepted', 'approvedBy', 'created'])
    expect(h[3].userId).toBe('u-fahad-q')
    expect(h[4]).toMatchObject({ source: 'market', userId: 'u-reem' })
  })
  it('PO-124: waiting entry on top, submit kept (5 minutes after creation)', () => {
    expect(historyEvents(byId['PO-1448-124']).map((e) => e.kind)).toEqual(['awaiting', 'submitted', 'created'])
  })
  it('PO-122: a submit at the creation time folds into created', () => {
    expect(historyEvents(byId['PO-1448-122']).map((e) => e.kind)).toEqual(['awaiting', 'created'])
  })
  it('first approval and send back', () => {
    const po = {
      ...byId['PO-1448-124'],
      history: [...byId['PO-1448-124'].history, { status: 'pending-approval', at: 'a', byUserId: 'u-reem' }, { status: 'draft', at: 'b', byUserId: 'u-fahad-q' }],
      status: 'draft',
    }
    expect(historyEvents(po).map((e) => e.kind)).toEqual(['sentBack', 'firstApproval', 'submitted', 'created'])
  })
})

describe('filters and KPIs (seed)', () => {
  const rows = pos.map((p) => ({ id: p.id, branchId: p.branchId, display: p.status, createdAt: p.createdAt, endAt: null, rfqId: p.rfqId, provider: { ar: '', en: '' } }))
  it('period start', () => {
    expect(periodStart(TODAY, '30')).toBe('2026-11-10')
    expect(periodStart(TODAY, '90')).toBe('2026-09-11')
    expect(periodStart(TODAY, 'year') < TODAY).toBe(true)
  })
  it('search by id and RFQ id; branch filter', () => {
    expect(filterRows(rows, { q: 'PO-1448-125', today: TODAY }).map((r) => r.id)).toEqual(['PO-1448-125'])
    expect(filterRows(rows, { q: 'RFQ-1448-048', today: TODAY }).map((r) => r.id)).toEqual(['PO-1448-124'])
    expect(filterRows(rows, { branch: 'br-olaya', today: TODAY }).every((r) => r.branchId === 'br-olaya')).toBe(true)
  })
  it('newest first', () => {
    expect([{ id: 'PO-1448-099' }, { id: 'PO-1448-125' }].sort(byIdDesc)[0].id).toBe('PO-1448-125')
  })
  it('in progress: 5 orders, 2 on the way, 2 arriving today at Al Nakheel', () => {
    const k = inProgressKpis(pos, { today: TODAY })
    expect(k).toMatchObject({ count: 5, shipped: 2, arriving: 2, arrivingBranchIds: ['br-nakheel'] })
    expect(k.onTimePct).toBeGreaterThan(0)
  })
  it('awaiting approval: 3 rows, one over Reem\'s limit, oldest PO-122 (2 days), 34,730', () => {
    const k = approvalKpis(pos, { today: TODAY, ...REEM })
    expect(k).toMatchObject({ count: 3, overLimit: 1, limitHalalas: sar(20000), oldest: { id: 'PO-1448-122', days: 2 } })
    expect(k.valueHalalas).toBe(sar(4968) + sar(26450) + sar(3312))
  })
  it('completed: counts inside 90 days, received short counted as a note', () => {
    const receiptsByPo = {}
    for (const r of seed('receipts')) (receiptsByPo[r.poId] ??= []).push(r)
    const k = completedKpis(pos, { today: TODAY, receiptsByPo })
    expect(k.count).toBeGreaterThan(0)
    expect(k.received).toBeLessThanOrEqual(k.count)
    expect(k.withNotes).toBeGreaterThanOrEqual(1)
  })
})

describe('cancel a draft PO reopens its RFQ', () => {
  const rfqs = [
    { id: 'RFQ-1', direction: 'mine', status: 'awarded', poId: 'PO-1', awardedOfferId: 'o1', awardedAt: 'x', awardedBy: 'u-reem' },
    { id: 'RFQ-2', direction: 'mine', status: 'offers-in', poId: null },
  ]
  const offers = [
    { id: 'o1', rfqId: 'RFQ-1', status: 'awarded' }, { id: 'o2', rfqId: 'RFQ-1', status: 'declined' }, { id: 'o3', rfqId: 'RFQ-2', status: 'received' },
  ]
  it('finds only the RFQ whose award made the PO', () => {
    expect(rfqToReopen(rfqs, 'PO-1')?.id).toBe('RFQ-1')
    expect(rfqToReopen(rfqs, 'PO-9')).toBe(null)
  })
  it('clears the award and puts the offers back to received', () => {
    const r = reopenRfq(rfqs[0], offers)
    expect(r.rfq).toMatchObject({ id: 'RFQ-1', status: 'offers-in', poId: null, awardedOfferId: null, awardedAt: null, awardedBy: null })
    expect(r.offers.map((o) => o.status)).toEqual(['received', 'received', 'received'])
    expect(r.offers[2]).toBe(offers[2])
  })
})
