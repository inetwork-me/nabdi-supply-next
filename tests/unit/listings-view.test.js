import { describe, expect, it } from 'vitest'
import {
  checkListingForm, dealPct, defaultListQty, fefoCost, filterListings, freeToList, listingBadge, listingResult, listingShares,
  listingStats, listingTotal, salesForListing, soStatusKey, sortListings,
} from '@/lib/domain/listings-view'
import { listingPriceBand } from '@/lib/domain/listings'

const today = '2026-12-10'
const b = (id, o = {}) => ({ id, productId: 'p', branchId: 'br', qtyOnHand: 100, qtyReserved: 0, costHalalas: 1200, priceHalalas: 1750, expiry: '2027-08-17', status: 'in-stock', ...o })

describe('listingBadge (map §3.0, first match wins)', () => {
  it('active: new today, then deal, almost sold out, active', () => {
    expect(listingBadge({ status: 'active', startedAt: '2026-12-10T08:00:00+03:00', isDeal: true }, { today })).toBe('new')
    expect(listingBadge({ status: 'active', startedAt: '2026-12-01T08:00:00+03:00', isDeal: true }, { today })).toBe('deal')
    expect(listingBadge({ status: 'active', startedAt: '2026-12-01', qtyListed: 20, soldQty: 80 }, { today })).toBe('almostSoldOut')
    expect(listingBadge({ status: 'active', startedAt: '2026-12-01', qtyListed: 21, soldQty: 79 }, { today })).toBe('active')
  })
  it('draft, paused / auto-paused, ended reasons', () => {
    expect(listingBadge({ status: 'draft' })).toBe('draft')
    expect(listingBadge({ status: 'paused', pauseReason: 'user' })).toBe('paused')
    expect(listingBadge({ status: 'paused', pauseReason: 'below-safety-stock' })).toBe('autoPaused')
    expect(listingBadge({ status: 'ended', endReason: 'sold-out' })).toBe('soldOut')
    expect(listingBadge({ status: 'ended', endReason: 'expired' })).toBe('expired')
    expect(listingBadge({ status: 'ended', endReason: 'removed' })).toBe('removed')
  })
})

describe('sortListings', () => {
  it('paused & drafts: assistant drafts, user drafts, then paused by pausedAt desc', () => {
    const rows = [
      { id: 'a', status: 'paused', pausedAt: '2026-12-01' },
      { id: 'b', status: 'draft', createdBy: 'user', lastEventAt: '2026-12-09' },
      { id: 'c', status: 'paused', pausedAt: '2026-12-08' },
      { id: 'd', status: 'draft', createdBy: 'assistant', lastEventAt: '2026-12-01' },
    ]
    expect(sortListings('pausedDrafts', rows).map((r) => r.id)).toEqual(['d', 'b', 'c', 'a'])
  })
  it('active by last event desc (a fresh publish is on top); ended by end date desc', () => {
    expect(sortListings('active', [{ id: 'x', lastEventAt: '2026-12-01' }, { id: 'y', lastEventAt: '2026-12-10' }]).map((r) => r.id)).toEqual(['y', 'x'])
    expect(sortListings('ended', [{ id: 'x', endedAt: '2026-10-01' }, { id: 'y', lastEventAt: '2026-11-01' }]).map((r) => r.id)).toEqual(['y', 'x'])
  })
})

describe('filterListings', () => {
  const rows = [
    { id: 'lst-1', name: { ar: 'مسحات كحولية', en: 'Alcohol swabs' }, code: 'NS-ALC-200', aliases: ['AS-100'], batchIds: ['B-2611-0457'], branchId: 'br-a', badge: 'new', eventAt: '2026-12-10' },
    { id: 'lst-2', name: { ar: 'شاش معقم', en: 'Sterile gauze' }, code: 'NS-GZE', aliases: [], batchIds: ['B-2609-0233'], branchId: 'br-b', badge: 'deal', eventAt: '2026-08-01' },
  ]
  it('searches name, code, alias and batch; filters branch, status and period', () => {
    expect(filterListings(rows, { q: 'swabs' }).map((r) => r.id)).toEqual(['lst-1'])
    expect(filterListings(rows, { q: 'as-100' }).map((r) => r.id)).toEqual(['lst-1'])
    expect(filterListings(rows, { q: '0233' }).map((r) => r.id)).toEqual(['lst-2'])
    expect(filterListings(rows, { q: 'شاش' }).map((r) => r.id)).toEqual(['lst-2'])
    expect(filterListings(rows, { branch: 'br-b' }).map((r) => r.id)).toEqual(['lst-2'])
    expect(filterListings(rows, { status: 'new' }).map((r) => r.id)).toEqual(['lst-1'])
    expect(filterListings(rows, { period: '30', today }).map((r) => r.id)).toEqual(['lst-1'])
  })
})

describe('freeToList (same rule as listingFreeQty)', () => {
  const batches = [b('B1', { qtyOnHand: 300, qtyReserved: 20 }), b('B2', { qtyOnHand: 310 }), b('B3', { status: 'written-off' })]
  it('on hand − reserved − held by other active/paused listings; drafts and the edited listing hold nothing', () => {
    const listings = [
      { id: 'l1', status: 'active', batchIds: ['B1'], qtyListed: 80 },
      { id: 'l2', status: 'draft', batchIds: ['B1'], qtyListed: 500 },
      { id: 'l3', status: 'paused', batchIds: ['B2'], qtyListed: 10 },
    ]
    expect(freeToList({ batches, listings, batchIds: ['B1'] })).toBe(200)
    expect(freeToList({ batches, listings, batchIds: ['B1'], exceptListingId: 'l1' })).toBe(280)
    expect(freeToList({ batches, listings, batchIds: ['B1', 'B2', 'B3'] })).toBe(280 + 310 - 90)
  })
})

describe('listingShares / fefoCost', () => {
  it('spreads a listing FEFO over its batches', () => {
    const bs = [b('B2', { expiry: '2027-08-01', qtyOnHand: 300 }), b('B1', { expiry: '2027-04-01', qtyOnHand: 250 })]
    const m = listingShares({ batchIds: ['B1', 'B2'], qtyListed: 380, status: 'draft' }, bs)
    expect(m.get('B1')).toBe(250)
    expect(m.get('B2')).toBe(130)
  })
  it('costs FEFO picks and gives the weighted unit cost', () => {
    const bs = [b('B1', { expiry: '2027-01-01', qtyOnHand: 10, costHalalas: 1000 }), b('B2', { expiry: '2027-05-01', qtyOnHand: 100, costHalalas: 2000 })]
    expect(fefoCost(bs, 20)).toEqual({ cost: 10 * 1000 + 10 * 2000, unit: 1500 })
  })
})

describe('listingResult', () => {
  const batchesById = { B1: b('B1', { costHalalas: 1900 }) }
  const so = (id, status, qty, price, at) => ({ so: { id, status, acceptedAt: at, createdAt: at }, line: { qty, priceHalalas: price, batchId: 'B1' } })
  it('takes sold lines oldest first up to the stored soldQty; new/declined lines do not count', () => {
    const r = listingResult({
      listing: { batchIds: ['B1'], soldQty: 90, qtyListed: 90, priceHalalas: 1840 },
      batchesById,
      sales: [so('S3', 'delivered', 40, 1840, '2026-12-03'), so('S1', 'delivered', 50, 1840, '2026-12-01'), so('S2', 'new', 30, 1840, '2026-12-02'), so('S4', 'accepted', 40, 1840, '2026-12-04')],
    })
    expect(r.qty).toBe(90)
    expect(r.revenue).toBe(90 * 1840)
    expect(r.cost).toBe(90 * 1900)
    expect(r.net).toBe(-5400)
    expect(r.insteadOf).toBe(180 * 1900)
    expect(r.byBatch.get('B1')).toBe(90)
  })
  it('values soldQty beyond the lines at the listing price and first batch cost', () => {
    const r = listingResult({ listing: { batchIds: ['B1'], soldQty: 10, qtyListed: 0, priceHalalas: 2000 }, batchesById, sales: [] })
    expect(r).toMatchObject({ qty: 10, revenue: 20000, cost: 19000, net: 1000, marginPct: 5 })
  })
})

describe('salesForListing', () => {
  it('keeps orders placed while the listing was on the market, newest first', () => {
    const listing = { id: 'l', productId: 'p', branchId: 'br', batchIds: ['B1'], status: 'ended', startedAt: '2026-11-01', endedAt: '2026-11-30' }
    const mk = (id, createdAt) => ({ id, branchId: 'br', createdAt, lines: [{ productId: 'p', batchId: 'B1', qty: 1, priceHalalas: 1 }] })
    const out = salesForListing(listing, [mk('a', '2026-10-01'), mk('b', '2026-11-05'), mk('c', '2026-11-20'), mk('d', '2026-12-05')])
    expect(out.map((x) => x.so.id)).toEqual(['c', 'b'])
  })
})

describe('checkListingForm (live checks, map §3.6)', () => {
  const normal = listingPriceBand({ product: { minMarginPct: 15 }, batches: [b('B1')], medianHalalas: 1820, thresholds: { minMarginPct: 8, nearExpiryWindowDays: 90 }, today })
  const deal = listingPriceBand({ batches: [b('G', { costHalalas: 1900, priceHalalas: 2300, expiry: '2027-01-15' })], medianHalalas: 2300, thresholds: { nearExpiryWindowDays: 90, maxNearExpiryDiscountPct: 25 }, today })
  it('normal: floor = cost × (1 + margin) blocks, the median only warns', () => {
    expect(normal.floor).toBe(1380)
    expect(checkListingForm({ qty: 10, priceHalalas: 1370, minOrderQty: 1, free: 100, band: normal }).errors.price).toBe('priceBelowFloor')
    const c = checkListingForm({ qty: 10, priceHalalas: 1900, minOrderQty: 1, free: 100, band: normal })
    expect(c.errors).toEqual({})
    expect(c.warnings.price).toBe('priceAboveCeiling')
  })
  it('deal: floor = was-price × 75% (decision 48: 17.25); below cost is allowed and flagged', () => {
    expect(deal.floor).toBe(1725)
    expect(checkListingForm({ qty: 10, priceHalalas: 1700, minOrderQty: 1, free: 100, band: deal }).errors.price).toBe('dealTooDeep')
    const c = checkListingForm({ qty: 10, priceHalalas: 1840, minOrderQty: 1, free: 100, band: deal })
    expect(c).toMatchObject({ errors: {}, isDeal: true, belowCost: true })
  })
  it('qty: required, ≤ free, warns below safety stock; min order ≤ qty', () => {
    expect(checkListingForm({ qty: null, priceHalalas: 1500, minOrderQty: 1, free: 5, band: normal }).errors.qty).toBe('qtyRequired')
    expect(checkListingForm({ qty: 6, priceHalalas: 1500, minOrderQty: 1, free: 5, band: normal }).errors.qty).toBe('qtyAboveFree')
    expect(checkListingForm({ qty: 5, priceHalalas: 1500, minOrderQty: 1, free: 5, band: normal, safetyQty: 42, stockQty: 40 }).warnings.qty).toBe('belowSafety')
    expect(checkListingForm({ qty: 5, priceHalalas: 1500, minOrderQty: 6, free: 5, band: normal }).errors.minOrder).toBe('minOrderAboveQty')
    expect(checkListingForm({ qty: 5, priceHalalas: null, minOrderQty: 1, free: 5, band: normal }).errors.price).toBe('priceRequired')
  })
})

describe('small helpers', () => {
  it('defaultListQty: the card qty (capped at free), else the surplus, else nothing', () => {
    expect(defaultListQty({ free: 300, recQty: 380 })).toBe(300)
    expect(defaultListQty({ free: 610, avgDaily30: 6, thresholds: { targetCoverDays: 30, safetyStockDays: 7 } })).toBe(388)
    expect(defaultListQty({ free: 100, avgDaily30: 6, thresholds: { targetCoverDays: 30, safetyStockDays: 7 } })).toBeNull()
  })
  it('soStatusKey: awaiting / preparing / ready / late', () => {
    expect(soStatusKey({ status: 'new' }, today)).toBe('awaiting')
    expect(soStatusKey({ status: 'accepted' }, today)).toBe('preparing')
    expect(soStatusKey({ status: 'preparing', readyAt: 'x' }, today)).toBe('ready')
    expect(soStatusKey({ status: 'shipped', dueAt: '2026-12-01' }, today)).toBe('late')
    expect(soStatusKey({ status: 'delivered', dueAt: '2026-12-01' }, today)).toBe('delivered')
  })
  it('listingStats: listed value of active, views over 30 days of holding listings', () => {
    const k = listingStats([
      { status: 'active', qtyListed: 10, priceHalalas: 100, views30: 5, views30Prev: 2 },
      { status: 'paused', qtyListed: 10, priceHalalas: 100, views30: 3, views30Prev: 4 },
      { status: 'ended', qtyListed: 0, priceHalalas: 100, views30: 9, views30Prev: 0 },
    ])
    expect(k).toEqual({ listedValueHalalas: 1000, activeCount: 1, views30: 8, viewsDelta: 2 })
  })
  it('dealPct', () => {
    expect(dealPct(1840, 2300)).toBe(20)
    expect(dealPct(2300, 2300)).toBe(0)
  })
})

describe('listingTotal', () => {
  it('held + sold; ended: the larger of the stored qty and sold', () => {
    expect(listingTotal({ status: 'active', qtyListed: 200, soldQty: 120 })).toBe(320)
    expect(listingTotal({ status: 'ended', qtyListed: 120, soldQty: 120 })).toBe(120)
    expect(listingTotal({ status: 'ended', qtyListed: 0, soldQty: 80 })).toBe(80)
  })
})

describe('sortListings · active', () => {
  it('listed today goes first even when older rows have later events', () => {
    const rows = [{ id: 'old', startedAt: '2026-12-01', lastEventAt: '2026-12-10T12:00:00+03:00' }, { id: 'new', startedAt: '2026-12-10T10:40:00+03:00', lastEventAt: '2026-12-10T10:40:00+03:00' }]
    expect(sortListings('active', rows, { today: '2026-12-10' }).map((r) => r.id)).toEqual(['new', 'old'])
  })
})
