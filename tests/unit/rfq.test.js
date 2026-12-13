import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  statusKey, stepIndex, daysFrom, addMonths, estimate, filterMine, incomingGroup, canSupply, eligibleBatches,
  validateRfqForm, validateOffer, draftTitle,
} from '@/lib/domain/rfq'

const seed = (name) => JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../data/seed', `${name}.json`), 'utf8'))
const TODAY = '2026-12-10'
const rfqs = seed('rfqs')
const byId = Object.fromEntries(rfqs.map((r) => [r.id, r]))
const batches = seed('batches')
const products = Object.fromEntries(seed('products').map((p) => [p.id, p]))

const form = (over = {}) => ({
  lines: [{ productId: 'prd-gloves-m', qty: 100, targetPriceHalalas: 2000, minShelfLifeMonths: null }],
  branchId: 'br-nakheel', deliverBy: '2026-12-19', closesAt: '2026-12-12', paymentTerms: 'net-30', scope: 'market', invitedProviderIds: [],
  ...over,
})

describe('basics', () => {
  it('status keys and steps', () => {
    expect(statusKey('offers-in')).toBe('offersIn')
    expect(stepIndex('draft')).toBe(0)
    expect(stepIndex('awarded')).toBe(3)
  })
  it('date helpers', () => {
    expect(daysFrom(TODAY, '2026-12-13')).toBe(3)
    expect(addMonths('2026-12-10', 6)).toBe('2027-06-10')
  })
  it('estimate uses the line price, else the fallback', () => {
    expect(estimate([{ productId: 'a', qty: 2, targetPriceHalalas: 500 }, { productId: 'b', qty: 1, targetPriceHalalas: null }], { b: 300 })).toBeGreaterThanOrEqual(1300)
  })
  it('draft title: first product + count', () => {
    const t = draftTitle([{ productId: 'prd-gloves-m' }, { productId: 'prd-gauze' }], products)
    expect(t.ar).toMatch(/\+1$/)
  })
})

describe('lists', () => {
  it('My RFQs filters by status and keeps only mine', () => {
    const mine = rfqs.filter((r) => r.direction === 'mine')
    const rows = filterMine(mine, { status: 'offers-in', period: 'all', today: TODAY, productsById: products })
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.status === 'offers-in')).toBe(true)
  })
  it('incoming groups', () => {
    expect(incomingGroup(byId['RFQ-1448-061'])).toBe('awaiting')
    expect(incomingGroup(byId['RFQ-1448-054'])).toBe('submitted')
    expect(incomingGroup(byId['RFQ-1448-045'])).toBe('ended')
  })
})

describe('supply', () => {
  it('eligible batches respect min shelf life and are FEFO', () => {
    const line = { productId: 'prd-gloves-m', qty: 1, minShelfLifeMonths: 6 }
    const list = eligibleBatches(batches, line, { today: TODAY })
    const min = addMonths(TODAY, 6)
    expect(list.every((b) => !b.expiry || b.expiry.slice(0, 10) >= min)).toBe(true)
    for (let i = 1; i < list.length; i++) if (list[i].expiry && list[i - 1].expiry) expect(list[i].expiry >= list[i - 1].expiry).toBe(true)
  })
  it('canSupply counts the lines we can fill', () => {
    const c = canSupply(byId['RFQ-1448-061'], batches, { today: TODAY })
    expect(c.total).toBe(3)
    expect(c.have + c.missing.length).toBe(3)
  })
})

describe('validateRfqForm', () => {
  it('a full form is ok', () => {
    expect(validateRfqForm(form(), { today: TODAY }).ok).toBe(true)
  })
  it('needs lines, dates, and providers when selected', () => {
    const v = validateRfqForm(form({ lines: [], deliverBy: null, closesAt: '2026-12-01', scope: 'selected' }), { today: TODAY })
    expect(v.errors).toMatchObject({ lines: 'linesRequired', deliverBy: 'deliverByRequired', closesAt: 'closesInPast', invitedProviderIds: 'chooseProviders' })
  })
  it('closing must be before delivery; duplicates flagged', () => {
    const v = validateRfqForm(form({ closesAt: '2026-12-19', lines: [form().lines[0], form().lines[0]] }), { today: TODAY })
    expect(v.errors.closesAt).toBe('closesAfterDelivery')
    expect(v.lines[1].productId).toBe('duplicateProduct')
  })
  it('a draft may be incomplete', () => {
    expect(validateRfqForm(form({ deliverBy: null, closesAt: null }), { today: TODAY, mode: 'draft' }).ok).toBe(true)
  })
})

describe('validateOffer', () => {
  const r = byId['RFQ-1448-061']
  const line = r.lines[0]
  const b = eligibleBatches(batches, line, { today: TODAY })[0]
  const batchesById = Object.fromEntries(batches.map((x) => [x.id, x]))
  it('accepts a valid line', () => {
    const v = validateOffer(r, { lines: [{ productId: line.productId, qty: 1, priceHalalas: 2000, batchId: b.id }], deliveryDays: 2, validUntil: '2026-12-20' }, { today: TODAY, batchesById })
    expect(v.ok).toBe(true)
  })
  it('rejects empty offers, over-requested qty and past validity', () => {
    expect(validateOffer(r, { lines: [], deliveryDays: 2, validUntil: '2026-12-20' }, { today: TODAY, batchesById }).errors.lines).toBe('noLinesToOffer')
    const v = validateOffer(r, { lines: [{ productId: line.productId, qty: line.qty + 1, priceHalalas: 2000, batchId: b.id }], deliveryDays: 2, validUntil: '2026-12-01' }, { today: TODAY, batchesById })
    expect(v.lines[0].qty).toBe('qtyOverRequested')
    expect(v.errors.validUntil).toBe('validUntilPast')
  })
})

describe('open rules', () => {
  it('isRfqOpen: sent / offers-in with the window not past', async () => {
    const { isRfqOpen } = await import('@/lib/domain/rfq')
    expect(isRfqOpen({ status: 'sent', closesAt: '2026-12-10' }, TODAY)).toBe(true)
    expect(isRfqOpen({ status: 'offers-in', closesAt: '2026-12-09' }, TODAY)).toBe(false)
    expect(isRfqOpen({ status: 'draft', closesAt: '2026-12-20' }, TODAY)).toBe(false)
    expect(rfqs.filter((r) => r.direction === 'mine' && isRfqOpen(r, TODAY)).length).toBe(5)
  })
  it('isIncomingOpen: open, awaiting me, deadline not past; past ones group as ended', async () => {
    const { isIncomingOpen } = await import('@/lib/domain/rfq')
    const r = { direction: 'incoming', status: 'open', myStatus: 'awaiting', closesAt: '2026-12-09' }
    expect(isIncomingOpen(r, TODAY)).toBe(false)
    expect(incomingGroup(r, TODAY)).toBe('ended')
    expect(incomingGroup({ ...r, closesAt: '2026-12-11' }, TODAY)).toBe('awaiting')
    expect(rfqs.filter((x) => x.direction === 'incoming' && isIncomingOpen(x, TODAY)).length).toBe(3)
  })
})
