import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  SO_TABS, TAB_STORED, buyerHistory, businessAt, declineReasonOf, detailLines, detailTotals, filterRows, invoiceState, productsSummary,
  riyadhDay, soActions, soKpis, soTotals, soViewStatus, sortRows, statusMessageKey, tabOf, timeline,
} from '@/lib/domain/sales-orders-view'

const seed = (name) => JSON.parse(readFileSync(new URL(`../../data/seed/${name}.json`, import.meta.url), 'utf8'))
const sos = seed('salesOrders')
const batches = seed('batches')
const listings = seed('listings')
const products = seed('products')
const settings = seed('settings')
const today = settings.today
const at = businessAt(settings)
const so = (id) => sos.find((s) => s.id === id)
const productsById = Object.fromEntries(products.map((p) => [p.id, p]))
const batchesById = Object.fromEntries(batches.map((b) => [b.id, b]))

describe('tabs and status', () => {
  it('tab routes and storage statuses', () => {
    expect(SO_TABS.map((t) => t.href)).toEqual(['/sales-orders', '/sales-orders/in-progress', '/sales-orders/completed'])
    expect(tabOf('preparing')).toBe('inProgress')
    expect(tabOf('cancelled')).toBe('completed')
    expect(TAB_STORED.new).toEqual(['new'])
  })

  it('business now = settings.today + settings.now (Riyadh)', () => {
    expect(at).toBe('2026-12-10T10:40:00+03:00')
    expect(riyadhDay('2026-12-09T23:30:00+03:00')).toBe('2026-12-09')
  })

  it('new orders: reply window (≤ 2 h → replyLeft, rounded up; past → replyLate; else awaiting)', () => {
    expect(soViewStatus(so('SO-1448-072'), { today, at })).toEqual({ key: 'replyLeft', hours: 2 })
    expect(soViewStatus(so('SO-1448-074'), { today, at })).toEqual({ key: 'awaiting' })
    expect(soViewStatus(so('SO-1448-074'), { today, at: '2026-12-10T13:41:00+03:00' })).toEqual({ key: 'replyLate' })
    expect(soViewStatus(so('SO-1448-074'), { today, at: '2026-12-10T12:50:00+03:00' })).toEqual({ key: 'replyLeft', hours: 1 })
  })

  it('open orders: ready / preparing (accepted too) / shipped / late after the due date', () => {
    expect(soViewStatus(so('SO-1448-070'), { today, at }).key).toBe('ready')
    expect(soViewStatus(so('SO-1448-069'), { today, at }).key).toBe('preparing')
    expect(soViewStatus(so('SO-1448-063'), { today, at }).key).toBe('preparing')
    expect(soViewStatus(so('SO-1448-068'), { today, at }).key).toBe('shipped')
    expect(soViewStatus(so('SO-1448-068'), { today: '2026-12-11', at }).key).toBe('late')
    expect(soViewStatus(so('SO-1448-058'), { today, at }).key).toBe('declined')
    expect(statusMessageKey('cancelled')).toBe('cancelled_proposed')
  })

  it('status-driven actions', () => {
    expect(soActions(so('SO-1448-074'))).toMatchObject({ accept: true, decline: true, cancel: false, ship: false })
    expect(soActions(so('SO-1448-070'))).toMatchObject({ ship: true, print: true, cancel: true, markReady: false })
    expect(soActions(so('SO-1448-069'))).toMatchObject({ markReady: true, ship: false, cancel: true })
    expect(soActions(so('SO-1448-068'))).toMatchObject({ deliver: true, print: true, cancel: false })
  })
})

describe('lists', () => {
  const rowOf = (s) => ({
    ...s, buyerName: { ar: s.buyerProviderId, en: s.buyerProviderId }, display: soViewStatus(s, { today, at }),
    endAt: s.deliveredAt ?? s.declinedAt ?? s.cancelledAt ?? null,
  })
  it('sorts New by replyBy, In progress ready → preparing by due → shipped by shippedAt', () => {
    expect(sortRows('new', sos.filter((s) => s.status === 'new').map(rowOf)).map((r) => r.id)).toEqual(['SO-1448-072', 'SO-1448-074'])
    const prog = sortRows('inProgress', sos.filter((s) => TAB_STORED.inProgress.includes(s.status)).map(rowOf)).map((r) => r.id)
    expect(prog).toEqual(['SO-1448-070', 'SO-1448-069', 'SO-1448-063', 'SO-1448-068', 'SO-1448-067'])
  })
  it('completed: newest end date first; 41 rows (39 delivered + 2 declined)', () => {
    const rows = sortRows('completed', sos.filter((s) => TAB_STORED.completed.includes(s.status)).map(rowOf))
    expect(rows).toHaveLength(41)
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].endAt >= rows[i].endAt).toBe(true)
  })
  it('filters by search, branch, status and period', () => {
    const rows = sos.map(rowOf)
    expect(filterRows(rows, { q: 'so-1448-074' }).map((r) => r.id)).toEqual(['SO-1448-074'])
    expect(filterRows(rows, { q: 'al-shifa' }).every((r) => r.buyerProviderId === 'prv-al-shifa')).toBe(true)
    expect(filterRows(rows, { branch: 'br-olaya' }).every((r) => r.branchId === 'br-olaya')).toBe(true)
    expect(filterRows(rows, { status: 'replyLeft' }).map((r) => r.id)).toEqual(['SO-1448-072'])
    const done = rows.filter((r) => TAB_STORED.completed.includes(r.status))
    const last30 = filterRows(done, { period: '30', today, tab: 'completed' })
    expect(last30.length).toBeLessThan(done.length)
    expect(last30.every((r) => riyadhDay(r.endAt) >= '2026-11-10')).toBe(true)
  })
  it('products cell and totals (prices with VAT unless pricesIncludeVat)', () => {
    expect(productsSummary(so('SO-1448-074'), productsById)).toMatchObject({ count: 2, qty: 90, unit: { en: 'box' } })
    expect(soTotals(so('SO-1448-074'))).toEqual({ net: 160200, vat: 24030, total: 184230 })
    const gross = sos.find((s) => s.pricesIncludeVat)
    const t = soTotals(gross)
    expect(t.total).toBe(gross.lines.reduce((s, l) => s + Math.round(l.qty * l.priceHalalas), 0))
    expect(t.net + t.vat).toBe(t.total)
  })
  it('KPIs: 2 new (1 urgent), 5 in progress (1 ready), target = reply hours', () => {
    const k = soKpis(sos, { batchesById, today, at, replyHours: 4 })
    expect(k).toMatchObject({ newCount: 2, urgent: 1, inProgress: 5, ready: 1, targetHours: 4 })
    expect(k.avgAcceptHours).toBeGreaterThan(0)
    expect(typeof k.sales.net).toBe('number')
  })
})

describe('detail', () => {
  it('a new order shows its plan: the line batch first (B-2611-0457, as in Figma), then FEFO', () => {
    const lines = detailLines(so('SO-1448-074'), { batches, listings, today })
    expect(lines[0].picks.map((p) => p.batchId)).toEqual(['B-2611-0457'])
    expect(lines[0].order).toBe('available')
    expect(lines.every((l) => l.shortfall === 0)).toBe(true)
    const t = detailTotals(so('SO-1448-074'), lines)
    expect(t).toMatchObject({ net: 160200, vat: 24030, total: 184230, cost: 129000, profit: 31200 })
  })
  it('an accepted order shows its stored picks; a shortfall marks the line short', () => {
    expect(detailLines(so('SO-1448-070'), { batches, listings, today })[0].picks).toEqual([
      expect.objectContaining({ batchId: 'B-2608-0129', qty: 24 }),
    ])
    const big = { ...so('SO-1448-074'), lines: [{ productId: 'prd-swabs', qty: 99999, priceHalalas: 1750 }] }
    expect(detailLines(big, { batches, listings, today })[0]).toMatchObject({ order: 'short' })
  })
  it('buyer history, decline reason, invoice state and the timeline', () => {
    const h = buyerHistory(so('SO-1448-074'), sos)
    expect(h.count).toBeGreaterThan(0)
    expect(h.last).toBeTruthy()
    expect(declineReasonOf(so('SO-1448-058'))).toEqual({ label: { ar: 'الكمية ما تكفي', en: 'Not enough stock' } })
    expect(declineReasonOf({ declineReason: { key: 'other', text: 'x' } })).toEqual({ text: 'x' })
    expect(declineReasonOf({ declineReason: { key: 'outOfArea' } })).toEqual({ key: 'outOfArea' })
    const i318 = { id: 'INV-1448-0318', kind: 'sales', total: 1000, dueAt: '2027-01-07', sentVia: { email: { at: '2026-12-09' } } }
    const opts = { today: '2026-12-10' }
    expect(invoiceState(so('SO-1448-071'), [i318], opts)).toBe('sent')
    expect(invoiceState(so('SO-1448-071'), [{ ...i318, sentVia: {} }], opts)).toBe('issued')
    expect(invoiceState(so('SO-1448-071'), [i318], { ...opts, payments: [{ invoiceId: i318.id, amount: 400 }] })).toBe('partlyPaid')
    expect(invoiceState(so('SO-1448-071'), [i318], { ...opts, payments: [{ invoiceId: i318.id, amount: 1000 }] })).toBe('paid')
    expect(invoiceState(so('SO-1448-071'), [{ ...i318, dueAt: '2026-12-01' }], opts)).toBe('overdue')
    expect(invoiceState(so('SO-1448-074'), [])).toBe('pending')
    expect(timeline(so('SO-1448-068')).map((e) => e.kind)).toEqual(['received', 'accepted', 'shipped'])
    expect(timeline(so('SO-1448-068'))[2].tracking).toBe('SHP-88190')
  })
})
