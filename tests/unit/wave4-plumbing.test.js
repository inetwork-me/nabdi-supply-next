import { describe, it, expect, vi, beforeEach } from 'vitest'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { listingPriceBand, checkListingPrice } from '@/lib/domain/listings'
import { planSoPicks, picksOf, nextShipmentNo, replyWindow } from '@/lib/domain/sales-orders'

vi.mock('server-only', () => ({}))

// ── pure rules ──────────────────────────────────────────────────────────────

describe('listing price band', () => {
  const today = '2026-12-10'
  it('normal listing: floor = max cost × (1 + margin), ceiling = market median (warning only)', () => {
    const band = listingPriceBand({ product: { minMarginPct: 15 }, batches: [{ costHalalas: 1200, expiry: '2028-01-01', priceHalalas: 1800 }], medianHalalas: 1820, thresholds: { minMarginPct: 8 }, today })
    expect(band).toMatchObject({ floor: 1380, ceiling: 1820, isDealBand: false })
    expect(checkListingPrice(1370, band).error).toBe('priceBelowFloor')
    expect(checkListingPrice(1900, band)).toMatchObject({ error: null, warning: 'priceAboveCeiling' })
  })
  it('near-expiry deal: floor = was-price × (1 − 25%), below cost allowed', () => {
    const band = listingPriceBand({ batches: [{ costHalalas: 1900, expiry: '2027-01-20', priceHalalas: 2300 }], thresholds: { nearExpiryWindowDays: 90, maxNearExpiryDiscountPct: 25 }, today })
    expect(band).toMatchObject({ floor: 1725, ceiling: 2300, isDealBand: true, wasPriceHalalas: 2300 })
    expect(checkListingPrice(1700, band).error).toBe('dealTooDeep')
    expect(checkListingPrice(1800, band)).toMatchObject({ error: null, isDeal: true, belowCost: true })
    expect(checkListingPrice(2300, band).isDeal).toBe(false)
  })
})

describe('SO picks', () => {
  const today = '2026-12-10'
  const so = { id: 'SO-X', branchId: 'b1', lines: [{ productId: 'p', qty: 30 }, { productId: 'p', qty: 15 }] }
  const batches = [
    { id: 'B-late', productId: 'p', branchId: 'b1', qtyOnHand: 50, qtyReserved: 0, expiry: '2027-12-01', receivedAt: '2026-01-01', status: 'in-stock' },
    { id: 'B-soon', productId: 'p', branchId: 'b1', qtyOnHand: 20, qtyReserved: 0, expiry: '2027-03-01', receivedAt: '2026-02-01', status: 'in-stock' },
  ]
  it('FEFO, and two lines of one product never take the same units', () => {
    const plan = planSoPicks(so, { batches, listings: [], today })
    expect(plan.lines[0].picks).toEqual([{ batchId: 'B-soon', qty: 20 }, { batchId: 'B-late', qty: 10 }])
    expect(plan.lines[1].picks).toEqual([{ batchId: 'B-late', qty: 15 }])
    expect(plan.shortfall).toBe(0)
  })
  it("other listings' holds are off limits; the line's own listing hold is not", () => {
    const other = { id: 'L-other', status: 'active', productId: 'p', branchId: 'b1', batchIds: ['B-late'], qtyListed: 40 }
    const plan = planSoPicks({ ...so, lines: [{ productId: 'p', qty: 30 }] }, { batches, listings: [other], today })
    expect(plan.shortfall).toBe(0) // 20 soon + 10 late (50 − 40 held)
    const tight = planSoPicks({ ...so, lines: [{ productId: 'p', qty: 31 }] }, { batches, listings: [other], today })
    expect(tight.shortfall).toBe(1)
    const own = planSoPicks({ ...so, lines: [{ productId: 'p', qty: 31, listingId: 'L-other' }] }, { batches, listings: [other], today })
    expect(own.shortfall).toBe(0)
  })
  it('seed lines without picks use their batch', () => {
    expect(picksOf({ batchId: 'B-1', qty: 4 })).toEqual([{ batchId: 'B-1', qty: 4 }])
    expect(picksOf({ picks: [{ batchId: 'B-2', qty: 3 }], batchId: 'B-2', qty: 3 })).toEqual([{ batchId: 'B-2', qty: 3 }])
  })
  it('next shipment number and the reply window', () => {
    expect(nextShipmentNo([{ shipping: { trackingNo: 'SHP-88195' } }, { shipping: { trackingNo: 'ARAMEX 1' } }])).toBe('SHP-88196')
    const w = replyWindow({ status: 'new', createdAt: '2026-12-10T08:00:00+03:00' }, { at: '2026-12-10T10:40:00+03:00', replyHours: 4 })
    expect(w).toMatchObject({ minutesLeft: 80, late: false })
    expect(replyWindow({ status: 'accepted', createdAt: '2026-12-10T08:00:00+03:00' }, { at: '2026-12-10T10:40:00+03:00' }).replyBy).toBeNull()
  })
})

// ── shared writes against a throw-away copy of the seed ─────────────────────

const SEED = path.join(process.cwd(), 'data', 'seed')
let store
let so
let lst
let mkt
let po

beforeEach(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-w4-'))
  await fs.cp(SEED, path.join(dir, 'data', 'seed'), { recursive: true })
  vi.resetModules()
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
  so = await import('@/lib/server/sales-orders-core')
  lst = await import('@/lib/server/listings-core')
  mkt = await import('@/lib/server/market-core')
  po = await import('@/lib/server/procurement')
})

const read = (c) => store.readCollection(c)
const find = async (c, id) => (await read(c)).find((x) => x.id === id)
const lock = (fn) => store.withStoreLock(fn)

describe('sales orders: accept → ship, and cancel', () => {
  it('accept reserves FEFO picks with reserve movements and takes the units off the listing', async () => {
    const before = await read('batches')
    const res = await lock(() => so.acceptSoLocked('SO-1448-074', { userId: 'u-reem' }))
    expect(res.so.status).toBe('accepted')
    expect(res.so.lines.every((l) => l.picks.length > 0)).toBe(true)
    const reserved = (await read('movements')).filter((m) => m.ref?.id === 'SO-1448-074' && m.type === 'reserve')
    expect(reserved.reduce((s, m) => s + m.qty, 0)).toBe(90)
    const after = await read('batches')
    const delta = after.reduce((s, b) => s + (b.qtyReserved ?? 0), 0) - before.reduce((s, b) => s + (b.qtyReserved ?? 0), 0)
    expect(delta).toBe(90)
    expect(res.so.notices.at(-1).sentVia.whatsapp).toBeTruthy()
    await expect(lock(() => so.acceptSoLocked('SO-1448-074', { userId: 'u-reem' }))).rejects.toMatchObject({ code: 'soTransition' })
  })

  it('ship takes the picks out (sale movements) and stores the shipment; deliver closes it', async () => {
    await lock(() => so.acceptSoLocked('SO-1448-074', { userId: 'u-reem' }))
    const org = await read('org')
    const res = await lock(() => so.shipSoLocked('SO-1448-074', { trackingNo: 'SHP-88300', method: 'own-driver', driverId: org.drivers[0].id, shippedOn: '2026-12-10', expectedAt: '2026-12-11', cartons: 2, channels: ['whatsapp', 'sms'], userId: 'u-reem' }))
    expect(res.so).toMatchObject({ status: 'shipped', shipping: { trackingNo: 'SHP-88300', driverId: org.drivers[0].id } })
    expect(res.so.sentVia).toMatchObject({ whatsapp: { at: expect.any(String) }, sms: { at: expect.any(String) }, email: null })
    const sales = (await read('movements')).filter((m) => m.ref?.id === 'SO-1448-074' && m.type === 'sale')
    expect(sales.reduce((s, m) => s + m.qty, 0)).toBe(-90)
    const done = await lock(() => so.deliverSoLocked('SO-1448-074', { userId: 'u-reem' }))
    expect(done.so.status).toBe('delivered')
  })

  it('cancel releases the reservation; a failed ship leaves nothing behind (rollback)', async () => {
    const before = await read('batches')
    await lock(() => so.acceptSoLocked('SO-1448-074', { userId: 'u-reem' }))
    await expect(lock(() => so.shipSoLocked('SO-1448-074', { trackingNo: 'X', method: 'own-driver', driverId: 'nobody', shippedOn: '2026-12-10', expectedAt: '2026-12-11', userId: 'u-reem' }))).rejects.toMatchObject({ code: 'driverNotFound' })
    expect((await find('salesOrders', 'SO-1448-074')).status).toBe('accepted')
    await lock(() => so.cancelSoLocked('SO-1448-074', { userId: 'u-reem', reason: 'buyer asked' }))
    const after = await read('batches')
    expect(after.reduce((s, b) => s + (b.qtyReserved ?? 0), 0)).toBe(before.reduce((s, b) => s + (b.qtyReserved ?? 0), 0))
    expect((await find('salesOrders', 'SO-1448-074')).status).toBe('cancelled')
  })

  it('a seed order already preparing ships from its stored batch', async () => {
    const b0 = await find('batches', 'B-2608-0129')
    await lock(() => so.shipSoLocked('SO-1448-070', { trackingNo: 'SHP-88301', method: 'pickup', shippedOn: '2026-12-10', expectedAt: '2026-12-10', userId: 'u-reem' }))
    const b1 = await find('batches', 'B-2608-0129')
    expect(b1.qtyOnHand).toBe(b0.qtyOnHand - 24)
    expect(b1.qtyReserved).toBe(b0.qtyReserved - 24)
  })
})

describe('listings', () => {
  it('pause, resume and end; a draft publishes and closes its assistant card', async () => {
    const p = await lock(() => lst.setListingStatusLocked('lst-015', 'paused', { userId: 'u-reem' }))
    expect(p.listing).toMatchObject({ status: 'paused', pauseReason: 'user' })
    const r = await lock(() => lst.setListingStatusLocked('lst-015', 'active', { userId: 'u-reem' }))
    expect(r.listing.status).toBe('active')
    const e = await lock(() => lst.setListingStatusLocked('lst-015', 'ended', { userId: 'u-reem' }))
    expect(e.listing).toMatchObject({ status: 'ended', endReason: 'removed' })
    await expect(lock(() => lst.setListingStatusLocked('lst-015', 'active', { userId: 'u-reem' }))).rejects.toMatchObject({ code: 'listingTransition' })
    const d = await lock(() => lst.setListingStatusLocked('lst-001', 'active', { userId: 'u-reem' }))
    expect(d.listing.status).toBe('active')
    expect((await find('recommendations', 'rec-065')).status).toBe('accepted')
  })

  it('edit re-checks the band and free stock', async () => {
    await expect(lock(() => lst.updateListingLocked('lst-015', { qty: 1_000_000 }, { userId: 'u-reem' }))).rejects.toMatchObject({ code: 'qtyAboveFree' })
    // lst-015's gloves batch is inside the near-expiry window, so the deal band applies.
    await expect(lock(() => lst.updateListingLocked('lst-015', { priceHalalas: 1 }, { userId: 'u-reem' }))).rejects.toMatchObject({ code: 'dealTooDeep' })
    const ok = await lock(() => lst.updateListingLocked('lst-015', { qty: 150 }, { userId: 'u-reem' }))
    expect(ok.listing.qtyListed).toBe(150)
  })
})

describe('marketplace checkout', () => {
  it('one PO per provider (bigger first), waiting for the finance manager; offers go down; cart empties', async () => {
    const offersBefore = await read('marketOffers')
    const cart = await mkt.getCart('u-reem')
    const res = await lock(() => mkt.checkoutLocked({ branchId: 'br-nakheel', deliverBy: '2026-12-14', paymentMethod: 'terms-30', note: null, userId: 'u-reem' }))
    expect(res.poIds).toHaveLength(2)
    expect(res.statuses).toEqual(['pending-approval', 'pending-approval'])
    const first = await find('purchaseOrders', res.poIds[0])
    expect(first).toMatchObject({ source: 'market', providerId: 'prv-gulf', createdBy: 'u-reem' })
    expect(first.approvals).toEqual([expect.objectContaining({ userId: 'u-fahad-q', step: 2, reason: 'ownOrder' })])
    const offersAfter = await read('marketOffers')
    for (const l of cart.lines) {
      expect(offersAfter.find((o) => o.id === l.offerId).available).toBe(offersBefore.find((o) => o.id === l.offerId).available - l.qty)
    }
    expect((await mkt.getCart('u-reem')).lines).toEqual([])
    await expect(lock(() => mkt.checkoutLocked({ branchId: 'br-nakheel', deliverBy: '2026-12-14', paymentMethod: 'terms-30', userId: 'u-reem' }))).rejects.toMatchObject({ code: 'cartEmpty' })
  })

  it('too-early date, other users, and cancelling a market PO gives the offer back', async () => {
    await expect(lock(() => mkt.checkoutLocked({ branchId: 'br-nakheel', deliverBy: '2026-12-10', paymentMethod: 'terms-30', userId: 'u-reem' }))).rejects.toMatchObject({ code: 'deliverByTooEarly' })
    // the store's cart is shared (v1.2): another buyer sees and edits the same lines
    expect((await mkt.getCart('u-sara')).lines.length).toBe((await mkt.getCart('u-reem')).lines.length)
    await lock(() => mkt.setCartLineLocked({ offerId: 'off-gl-m-gulf', qty: 60, userId: 'u-sara' }))
    expect((await mkt.getCart('u-reem')).lines.find((l) => l.offerId === 'off-gl-m-gulf').qty).toBe(60)
    const before = (await find('marketOffers', 'off-gl-m-gulf')).available
    const res = await lock(() => mkt.checkoutLocked({ branchId: 'br-nakheel', deliverBy: '2026-12-14', paymentMethod: 'bank', userId: 'u-reem' }))
    const gulf = res.poIds[0]
    await lock(() => po.advancePoLocked(gulf, 'reject', { userId: 'u-fahad-q' }))
    await lock(() => po.advancePoLocked(gulf, 'cancel', { userId: 'u-reem' }))
    expect((await find('marketOffers', 'off-gl-m-gulf')).available).toBe(before)
  })

  it('cart lines clamp to the offer minimum and availability', async () => {
    const r = await lock(() => mkt.setCartLineLocked({ offerId: 'off-gl-m-gulf', qty: 5, userId: 'u-reem' }))
    expect(r.clamped).toBe(true)
    expect(r.cart.lines.find((l) => l.offerId === 'off-gl-m-gulf').qty).toBe(50)
    const gone = await lock(() => mkt.setCartLineLocked({ offerId: 'off-gl-m-gulf', qty: 0, userId: 'u-reem' }))
    expect(gone.cart.lines.some((l) => l.offerId === 'off-gl-m-gulf')).toBe(false)
  })
})

// ── review fixes (decisions 49, 52) ─────────────────────────────────────────

describe('review fixes', () => {
  it("a line bought from a listing takes that listing's batches first, even when another batch expires sooner", () => {
    const batches = [
      { id: 'B-late', productId: 'p', branchId: 'b1', qtyOnHand: 50, qtyReserved: 0, expiry: '2027-12-01', receivedAt: '2026-01-01', status: 'in-stock' },
      { id: 'B-soon', productId: 'p', branchId: 'b1', qtyOnHand: 20, qtyReserved: 0, expiry: '2027-03-01', receivedAt: '2026-02-01', status: 'in-stock' },
    ]
    const listing = { id: 'L1', status: 'active', productId: 'p', branchId: 'b1', batchIds: ['B-late'], qtyListed: 30 }
    const plan = planSoPicks({ branchId: 'b1', lines: [{ productId: 'p', qty: 55, listingId: 'L1' }] }, { batches, listings: [listing], today: '2026-12-10' })
    expect(plan.lines[0].picks).toEqual([{ batchId: 'B-late', qty: 50 }, { batchId: 'B-soon', qty: 5 }])
    const byBatch = planSoPicks({ branchId: 'b1', lines: [{ productId: 'p', qty: 10, batchId: 'B-late' }] }, { batches, listings: [], today: '2026-12-10' })
    expect(byBatch.lines[0].picks).toEqual([{ batchId: 'B-late', qty: 10 }])
  })

  it('writes check the branch: a user of another branch gets notAllowed', async () => {
    await expect(lock(() => so.acceptSoLocked('SO-1448-074', { userId: 'u-majed' }))).rejects.toMatchObject({ code: 'notAllowed' })
    await expect(lock(() => lst.setListingStatusLocked('lst-001', 'active', { userId: 'u-majed' }))).rejects.toMatchObject({ code: 'notAllowed' })
    await expect(lock(() => mkt.setCartDetailsLocked({ deliveryBranchId: 'br-olaya', userId: 'u-sara' }))).rejects.toMatchObject({ code: 'notAllowed' })
    const ok = await lock(() => so.acceptSoLocked('SO-1448-074', { userId: 'u-sara' }))
    expect(ok.so.status).toBe('accepted')
  })

  it('a draft can be deleted (and nothing else after); min order above qty is refused', async () => {
    const d = await lock(() => lst.setListingStatusLocked('lst-002', 'deleted', { userId: 'u-reem' }))
    expect(d.listing).toMatchObject({ status: 'deleted', deletedBy: 'u-reem' })
    await expect(lock(() => lst.setListingStatusLocked('lst-002', 'active', { userId: 'u-reem' }))).rejects.toMatchObject({ code: 'listingTransition' })
    await expect(lock(() => lst.setListingStatusLocked('lst-015', 'deleted', { userId: 'u-reem' }))).rejects.toMatchObject({ code: 'listingTransition' })
    await expect(lock(() => lst.updateListingLocked('lst-015', { qty: 10, minOrderQty: 20 }, { userId: 'u-reem' }))).rejects.toMatchObject({ code: 'minAboveQty' })
  })

  it('an edit drops batches that sold out since, instead of failing', async () => {
    const cur = await find('listings', 'lst-001')
    const [gone, kept] = cur.batchIds
    await lock(() => store.updateCollection('batches', (rows) => rows.map((b) => (b.id === gone ? { ...b, qtyOnHand: 0, qtyReserved: 0, status: 'sold-out' } : b))))
    const free = await lst.listingFreeQty({ batchIds: [kept], exceptListingId: 'lst-001' })
    const res = await lock(() => lst.updateListingLocked('lst-001', { qty: Math.min(cur.qtyListed, free.free) }, { userId: 'u-reem' }))
    expect(res.listing.batchIds).toEqual([kept])
  })

  it('a shipment number used on another order is refused', async () => {
    const used = (await read('salesOrders')).find((x) => x.shipping?.trackingNo)?.shipping.trackingNo
    expect(used).toBeTruthy()
    await expect(lock(() => so.shipSoLocked('SO-1448-070', { trackingNo: ` ${used.toLowerCase()} `, method: 'pickup', shippedOn: '2026-12-10', expectedAt: '2026-12-10', userId: 'u-reem' }))).rejects.toMatchObject({ code: 'trackingTaken' })
    expect((await find('salesOrders', 'SO-1448-070')).status).toBe('preparing')
  })

  it("the sidebar's new-orders badge counts the branch in view", async () => {
    const { shellCounts } = await import('@/lib/domain/counts')
    const rows = { salesOrders: [{ status: 'new', branchId: 'a' }, { status: 'new', branchId: 'b' }, { status: 'accepted', branchId: 'a' }] }
    const readCollection = async (n) => rows[n] ?? []
    expect((await shellCounts({ readCollection, branchId: 'a' }))['sales-orders']).toBe(1)
    expect((await shellCounts({ readCollection }))['sales-orders']).toBe(2)
  })
})
