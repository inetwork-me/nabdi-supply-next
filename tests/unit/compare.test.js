import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  netTotal, grossTotal, isFull, splitOffers, saving, pick, pickReasons, cheapestPerProduct, tagFor, orderFull, partialInfo,
  isAwarded, awardWindows, shortName, isOfferExpired, isAwardable, awardPlan, orderedProductIds,
} from '@/lib/domain/compare'

const seed = (name) => JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../data/seed', `${name}.json`), 'utf8'))
const rfqs = Object.fromEntries(seed('rfqs').map((r) => [r.id, r]))
const offers = seed('rfqOffers')
const providers = Object.fromEntries(seed('providers').map((p) => [p.id, p]))
const of = (id) => offers.filter((o) => o.rfqId === id)
const ratingOf = (id) => providers[id]?.rating ?? 0
const R58 = rfqs['RFQ-1448-058']
const O58 = of('RFQ-1448-058')
const byId = Object.fromEntries(offers.map((o) => [o.id, o]))

describe('offer totals', () => {
  it('Gulf offer on RFQ-058 matches the Figma card (14,860 net, 17,089 with VAT)', () => {
    expect(netTotal(byId['OFR-1448-0581'])).toBe(1_486_000)
    expect(grossTotal(byId['OFR-1448-0581'])).toBe(1_708_900)
  })
  it('splits full and partial offers', () => {
    const { full, partial } = splitOffers(R58, O58)
    expect(full.map((o) => o.id).sort()).toEqual(['OFR-1448-0581', 'OFR-1448-0582', 'OFR-1448-0583'])
    expect(partial.map((o) => o.id).sort()).toEqual(['OFR-1448-0584', 'OFR-1448-0585'])
    expect(isFull(R58, byId['OFR-1448-0584'])).toBe(false)
  })
})

describe('the pick', () => {
  it('picks the lowest full offer with VAT on RFQ-058 (Gulf)', () => {
    const p = pick(R58, O58, ratingOf)
    expect(p.id).toBe('OFR-1448-0581')
    expect(pickReasons(R58, O58, p)).toMatchObject({ cheapest: true, saving: 79_200 })
  })
  it('never picks a partial offer and returns null with no full offers', () => {
    expect(pick(R58, O58.filter((o) => !isFull(R58, o)), ratingOf)).toBeNull()
  })
  it('breaks a price tie on delivery days', () => {
    const r = { lines: [{ productId: 'a', qty: 1 }] }
    const a = { id: 'A', lines: [{ productId: 'a', qty: 1, priceHalalas: 100 }], deliveryDays: 5 }
    const b = { id: 'B', lines: [{ productId: 'a', qty: 1, priceHalalas: 100 }], deliveryDays: 2 }
    expect(pick(r, [a, b]).id).toBe('B')
  })
  it('orders full offers pick first, then by total', () => {
    const { full } = splitOffers(R58, O58)
    const ordered = orderFull(full, 'OFR-1448-0581')
    expect(ordered[0].id).toBe('OFR-1448-0581')
    for (let i = 2; i < ordered.length; i++) expect(grossTotal(ordered[i])).toBeGreaterThanOrEqual(grossTotal(ordered[i - 1]))
  })
})

describe('saving and tags', () => {
  it('saving is against the last price on the RFQ lines', () => {
    const s = saving(R58, byId['OFR-1448-0581'])
    expect(s.saving).toBe(79_200)
    expect(s.pct).toBeGreaterThan(0)
  })
  it('cheapest per product is strict (ties count for nobody)', () => {
    const r = { lines: [{ productId: 'a', qty: 1 }, { productId: 'b', qty: 1 }] }
    const x = { id: 'X', lines: [{ productId: 'a', qty: 1, priceHalalas: 10 }, { productId: 'b', qty: 1, priceHalalas: 5 }] }
    const y = { id: 'Y', lines: [{ productId: 'a', qty: 1, priceHalalas: 20 }, { productId: 'b', qty: 1, priceHalalas: 5 }] }
    expect(cheapestPerProduct(r, [x, y])).toEqual({ a: 'X' })
  })
  it('tags: awarded beats pick; cash on delivery shows when nothing else applies', () => {
    expect(tagFor({ id: 'X' }, { pickId: 'X', awardedOfferId: 'X', cheapest: {} })).toMatchObject({ kind: 'awarded' })
    expect(tagFor({ id: 'X' }, { pickId: 'X', cheapest: {} })).toMatchObject({ kind: 'pick' })
    expect(tagFor({ id: 'Z', paymentTerms: 'cod' }, { pickId: 'X', cheapest: {} })).toMatchObject({ kind: 'payOnDelivery' })
  })
  it('partial info lists the missing products', () => {
    const { full } = splitOffers(R58, O58)
    const info = partialInfo(R58, byId['OFR-1448-0584'], full)
    expect(info.missing.length).toBe(1)
  })
})

describe('awarded lists', () => {
  it('awarded = status awarded, or closed with an awarded offer', () => {
    expect(isAwarded({ status: 'awarded' })).toBe(true)
    expect(isAwarded({ status: 'closed', awardedOfferId: 'X' })).toBe(true)
    expect(isAwarded({ status: 'closed' })).toBe(false)
  })
  it('awardWindows splits the last 90 days from the 90 before', () => {
    const list = [
      { id: 'a', direction: 'mine', status: 'awarded', awardedAt: '2026-12-01' },
      { id: 'b', direction: 'mine', status: 'awarded', awardedAt: '2026-08-01' },
      { id: 'c', direction: 'mine', status: 'sent' },
    ]
    const { current, previous } = awardWindows(list, { today: '2026-12-10' })
    expect(current.map((r) => r.id)).toEqual(['a'])
    expect(previous.map((r) => r.id)).toEqual(['b'])
  })
  it('shortName drops the trailing pack note', () => {
    expect(shortName('Gloves (box of 100)')).toBe('Gloves')
  })
})

describe('expiry and partial awards', () => {
  const r = { lines: [{ productId: 'a', qty: 1 }, { productId: 'b', qty: 1 }, { productId: 'c', qty: 1 }] }
  const full = { id: 'F', status: 'received', lines: ['a', 'b', 'c'].map((p) => ({ productId: p, qty: 1, priceHalalas: 100 })) }
  const part = { id: 'P', status: 'received', lines: ['a', 'b'].map((p) => ({ productId: p, qty: 1, priceHalalas: 50 })) }
  it('an offer past validUntil is expired and not awardable; no validUntil never expires', () => {
    expect(isOfferExpired({ validUntil: '2026-12-09' }, '2026-12-10')).toBe(true)
    expect(isOfferExpired({ validUntil: '2026-12-10' }, '2026-12-10')).toBe(false)
    expect(isOfferExpired({}, '2026-12-10')).toBe(false)
    expect(isAwardable({ status: 'declined' }, '2026-12-10')).toBe(false)
  })
  it('pick leaves expired offers out', () => {
    const cheapExpired = { ...full, id: 'X', validUntil: '2026-12-01', lines: full.lines.map((l) => ({ ...l, priceHalalas: 1 })) }
    expect(pick(r, [cheapExpired, full], () => 0, { today: '2026-12-10' }).id).toBe('F')
    expect(pick(R58, O58.map((o) => (o.id === 'OFR-1448-0581' ? { ...o, validUntil: '2026-12-01' } : o)), ratingOf, { today: '2026-12-10' }).id).not.toBe('OFR-1448-0581')
  })
  it('a plain full award orders everything and completes', () => {
    expect(awardPlan(r, full)).toMatchObject({ productIds: ['a', 'b', 'c'], completes: true, partial: false })
  })
  it('a partial award orders only its lines and leaves the RFQ open', () => {
    expect(awardPlan(r, part)).toMatchObject({ productIds: ['a', 'b'], completes: false, partial: true })
  })
  it('after a partial award, the next award orders only what is left', () => {
    const r2 = { ...r, partialAwards: [{ offerId: 'P', productIds: ['a', 'b'] }] }
    expect([...orderedProductIds(r2)]).toEqual(['a', 'b'])
    expect(awardPlan(r2, full)).toMatchObject({ productIds: ['c'], completes: true, partial: true })
    expect(awardPlan(r2, part).lines).toHaveLength(0)
  })
})
