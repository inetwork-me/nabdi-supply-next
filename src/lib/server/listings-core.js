import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { businessNow } from './procurement'
import { availableQty, isExpired } from '@/lib/domain/fefo'
import { isLive } from '@/lib/domain/stock'
import { HOLDING, listingPriceBand, checkListingPrice, listableBatches } from '@/lib/domain/listings'

/**
 * Shared listing writes (Listings module, Smart assistant, Sales orders, Stock). Lead-owned: modules call these, never
 * fork them. Functions ending in `Locked` run inside withStoreLock (all-or-nothing). Money in halalas.
 * Invariant (decision 6.36): Σ qtyListed of a batch's holding listings (active, paused) ≤ its on hand − reserved.
 */

const MAX_QTY = 1_000_000
const isQty = (q) => typeof q === 'number' && Number.isInteger(q) && q >= 1 && q <= MAX_QTY
const isMoney = (m) => typeof m === 'number' && Number.isInteger(m) && m > 0

export async function nextListingId() {
  const rows = await readCollection('listings')
  const max = rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, '')) || 0), 0)
  return `lst-${String(max + 1).padStart(3, '0')}`
}

/**
 * Free units of the given batches right now: on hand − reserved − held by other active/paused listings.
 * Live batches only. Returns { free, batches } (the live batches).
 */
export async function listingFreeQty({ batchIds, exceptListingId = null }) {
  const [batches, listings] = await Promise.all([readCollection('batches'), readCollection('listings')])
  const live = batches.filter((b) => batchIds.includes(b.id) && isLive(b))
  const held = listings
    .filter((l) => l.id !== exceptListingId && HOLDING.includes(l.status) && (l.batchIds ?? []).some((id) => batchIds.includes(id)))
    .reduce((s, l) => s + (l.qtyListed ?? 0), 0)
  return { free: Math.max(0, live.reduce((s, b) => s + availableQty(b), 0) - held), batches: live }
}

/** The price band for a listing on these batches (server side of domain/listings.listingPriceBand). */
export async function listingPriceBandFor({ productId, batchIds }) {
  const [products, batches, marketStats, settings] = await Promise.all([
    readCollection('products'), readCollection('batches'), readCollection('marketStats'), readCollection('settings'),
  ])
  const product = products.find((p) => p.id === productId)
  if (!product) throw new ActionError('productNotFound', 404)
  const picked = batches.filter((b) => batchIds.includes(b.id))
  const median = marketStats.find((m) => m.productId === productId)?.medianHalalas ?? null
  return listingPriceBand({ product, batches: picked, medianHalalas: median, thresholds: settings.thresholds ?? {}, today: settings.today })
}

/**
 * Publish an assistant card's draft listing (listings.recommendationId = rec.id) or create an active listing.
 * rec may be null (a listing made on the Listings page): then productId / branchId come from opts.
 * Returns the listing id. Checks qty against free stock (409 'qtyAboveFree').
 */
export async function publishListing(rec, {
  qty, priceHalalas, batchIds, deal = false, wasPriceHalalas = null, minPriceHalalas, at,
  productId = rec?.productId, branchId = rec?.branchId, minOrderQty, deliveryDays, createdBy = rec ? 'assistant' : 'user', createdByUserId = null,
}) {
  const listings = await readCollection('listings')
  const draft = rec ? listings.find((l) => l.recommendationId === rec.id && l.status === 'draft') : null
  const ids = draft?.batchIds?.length ? draft.batchIds : batchIds
  const { free } = await listingFreeQty({ batchIds: ids, exceptListingId: draft?.id })
  if (qty > free) throw new ActionError('qtyAboveFree', 409)
  if (draft) {
    await updateCollection('listings', (rows) => rows.map((l) => (l.id !== draft.id ? l : {
      ...l, status: 'active', startedAt: at, lastEventAt: at, qtyListed: qty, priceHalalas,
      ...(minOrderQty ? { minOrderQty } : {}),
      ...(deliveryDays ? { deliveryDays } : {}),
      ...(deal ? { isDeal: true, wasPriceHalalas: l.wasPriceHalalas ?? wasPriceHalalas } : {}),
    })))
    return draft.id
  }
  const id = await nextListingId()
  const row = {
    id, productId, batchIds: ids, branchId, qtyListed: qty, priceHalalas,
    minPriceHalalas: minPriceHalalas ?? priceHalalas, minOrderQty: minOrderQty ?? rec?.inputs?.cartonSize ?? 1, deliveryDays: deliveryDays ?? 2,
    isDeal: deal, wasPriceHalalas: deal ? wasPriceHalalas : null, channel: 'nabdi', status: 'active',
    pauseReason: null, endReason: null, startedAt: at, pausedAt: null, endedAt: null, lastEventAt: at,
    soldQty: 0, views: 0, views30: 0, views30Prev: 0, createdBy, createdByUserId, recommendationId: rec?.id ?? null,
  }
  await updateCollection('listings', (rows) => [...rows, row])
  return id
}

async function sellingBranch(branchId) {
  const org = await readCollection('org')
  const b = (org.branches ?? []).find((x) => x.id === branchId)
  if (!b) throw new ActionError('branchNotFound', 404)
  if (b.sell === false) throw new ActionError('branchDoesNotSell', 409)
}

/** Validate batches + price for a listing; returns { band, check }. */
async function validateListing({ productId, branchId, batchIds, qty, priceHalalas, exceptListingId = null }) {
  if (!Array.isArray(batchIds) || batchIds.length === 0 || batchIds.some((x) => typeof x !== 'string')) throw new ActionError('invalidBody')
  if (!isQty(qty)) throw new ActionError('qtyInvalid')
  if (!isMoney(priceHalalas)) throw new ActionError('priceInvalid')
  await sellingBranch(branchId)
  const [batches, settings] = await Promise.all([readCollection('batches'), readCollection('settings')])
  const ok = listableBatches(batches, { today: settings.today, productId, branchId }).map((b) => b.id)
  if (batchIds.some((id) => !ok.includes(id))) throw new ActionError('batchNotListable', 409)
  const { free } = await listingFreeQty({ batchIds, exceptListingId })
  if (qty > free) throw new ActionError('qtyAboveFree', 409)
  const band = await listingPriceBandFor({ productId, batchIds })
  const check = checkListingPrice(priceHalalas, band)
  if (check.error) throw new ActionError(check.error, 409)
  return { band, check }
}

/**
 * Create a listing from the Listings page. publish → active (through publishListing; a linked open assistant card is
 * marked accepted), else a draft. Returns { listing }.
 */
export async function createListingLocked({ productId, branchId, batchIds, qty, priceHalalas, minOrderQty = 1, deliveryDays = 2, publish = true, recommendationId = null, userId }) {
  const { at } = await businessNow()
  if (!isQty(minOrderQty) || !isQty(deliveryDays)) throw new ActionError('invalidBody')
  const { band, check } = await validateListing({ productId, branchId, batchIds, qty, priceHalalas })
  let id
  if (publish) {
    id = await publishListing(null, {
      qty, priceHalalas, batchIds, deal: check.isDeal, wasPriceHalalas: band.wasPriceHalalas, minPriceHalalas: band.floor, at,
      productId, branchId, minOrderQty, deliveryDays, createdBy: 'user', createdByUserId: userId ?? null,
    })
    if (recommendationId) {
      await updateCollection('listings', (rows) => rows.map((l) => (l.id === id ? { ...l, recommendationId } : l)))
      await updateCollection('recommendations', (rows) => rows.map((r) => (r.id === recommendationId && r.status === 'open'
        ? { ...r, status: 'accepted', decidedAt: at, decidedBy: userId, outcome: { ...(r.outcome ?? {}), listingId: id } } : r)))
    }
  } else {
    id = await nextListingId()
    await updateCollection('listings', (rows) => [...rows, {
      id, productId, batchIds, branchId, qtyListed: qty, priceHalalas, minPriceHalalas: band.floor, minOrderQty, deliveryDays,
      isDeal: check.isDeal, wasPriceHalalas: check.isDeal ? band.wasPriceHalalas : null, channel: 'nabdi', status: 'draft',
      pauseReason: null, endReason: null, startedAt: null, pausedAt: null, endedAt: null, lastEventAt: at,
      soldQty: 0, views: 0, views30: 0, views30Prev: 0, createdBy: 'user', createdByUserId: userId ?? null, recommendationId,
    }])
  }
  const listing = (await readCollection('listings')).find((l) => l.id === id)
  return { listing }
}

/** Edit a listing (draft, active or paused). qty 0 ends it ('removed'). Re-derives isDeal / wasPrice / floor. */
export async function updateListingLocked(id, patch = {}, { userId } = {}) {
  const { at } = await businessNow()
  const listings = await readCollection('listings')
  const cur = listings.find((l) => l.id === id)
  if (!cur) throw new ActionError('listingNotFound', 404)
  if (cur.status === 'ended') throw new ActionError('listingEnded', 409)
  if (patch.qty === 0) return setListingStatusLocked(id, 'ended', { reason: 'removed', userId })
  const next = {
    qty: patch.qty ?? cur.qtyListed, priceHalalas: patch.priceHalalas ?? cur.priceHalalas, batchIds: patch.batchIds ?? cur.batchIds,
    minOrderQty: patch.minOrderQty ?? cur.minOrderQty, deliveryDays: patch.deliveryDays ?? cur.deliveryDays,
  }
  if (!isQty(next.minOrderQty) || !isQty(next.deliveryDays)) throw new ActionError('invalidBody')
  const { band, check } = await validateListing({ productId: cur.productId, branchId: cur.branchId, ...next, exceptListingId: id })
  let listing
  await updateCollection('listings', (rows) => rows.map((l) => {
    if (l.id !== id) return l
    listing = {
      ...l, qtyListed: next.qty, priceHalalas: next.priceHalalas, batchIds: next.batchIds, minOrderQty: next.minOrderQty,
      deliveryDays: next.deliveryDays, minPriceHalalas: band.floor, isDeal: check.isDeal,
      wasPriceHalalas: check.isDeal ? band.wasPriceHalalas : null, lastEventAt: at, editedBy: userId ?? null,
    }
    return listing
  }))
  return { listing }
}

/**
 * Move a listing: draft → active (publish; closes its open assistant card), active ⇄ paused, any → ended.
 * reason: pause 'user' | 'below-safety-stock'; end 'removed' | 'sold-out' | 'expired'. Resume re-checks free qty
 * (409 'qtyAboveFree') and, for a below-safety-stock pause, that the stock is back above safety (409 'belowSafety').
 */
export async function setListingStatusLocked(id, status, { reason = null, userId } = {}) {
  const { at, today, thresholds } = await businessNow()
  const listings = await readCollection('listings')
  const cur = listings.find((l) => l.id === id)
  if (!cur) throw new ActionError('listingNotFound', 404)
  const allowed = { draft: ['active', 'ended'], active: ['paused', 'ended'], paused: ['active', 'ended'], ended: [] }
  if (!(allowed[cur.status] ?? []).includes(status)) throw new ActionError('listingTransition', 409)
  if (status === 'active') {
    const { free } = await listingFreeQty({ batchIds: cur.batchIds, exceptListingId: id })
    if (cur.qtyListed > free) throw new ActionError('qtyAboveFree', 409)
    if (cur.status === 'paused' && cur.pauseReason === 'below-safety-stock' && (await belowSafety(cur, { today, thresholds }))) throw new ActionError('belowSafety', 409)
  }
  let listing
  await updateCollection('listings', (rows) => rows.map((l) => {
    if (l.id !== id) return l
    listing = { ...l, status, lastEventAt: at }
    if (status === 'active') Object.assign(listing, { pauseReason: null, pausedAt: null, startedAt: l.startedAt ?? at })
    if (status === 'paused') Object.assign(listing, { pauseReason: reason ?? 'user', pausedAt: at })
    if (status === 'ended') Object.assign(listing, { endReason: reason ?? 'removed', endedAt: at, qtyAtEnd: (l.qtyListed ?? 0) + (l.soldQty ?? 0) })
    return listing
  }))
  if (cur.status === 'draft' && status === 'active' && cur.recommendationId) {
    await updateCollection('recommendations', (rows) => rows.map((r) => (r.id === cur.recommendationId && r.status === 'open'
      ? { ...r, status: 'accepted', decidedAt: at, decidedBy: userId ?? null, outcome: { ...(r.outcome ?? {}), listingId: id } } : r)))
  }
  return { listing }
}

/**
 * True when the product's stock in the listing's branch (on hand − reserved, live batches) is below its safety stock
 * (avgDaily30 × safetyStockDays). Listed units still count as stock: a deliberate listing doesn't pause itself.
 */
async function belowSafety(listing, { thresholds }) {
  const [products, batches] = await Promise.all([readCollection('products'), readCollection('batches')])
  const p = products.find((x) => x.id === listing.productId)
  const safety = Math.ceil((p?.avgDaily30 ?? 0) * (thresholds.safetyStockDays ?? 7))
  const stock = batches.filter((b) => b.productId === listing.productId && b.branchId === listing.branchId && isLive(b)).reduce((s, b) => s + availableQty(b), 0)
  return stock < safety
}

/**
 * Keep a product's listings in a branch true to stock after any write that can shrink free stock (SO accept / ship,
 * write-off, return hold, receiving):
 *  1. a holding listing whose batches are all gone ends ('expired' if any batch expired, else 'sold-out');
 *  2. holds above what the batches have left are trimmed, newest listing first (decision 6.36 invariant);
 *  3. active non-deal listings are auto-paused ('below-safety-stock') when the unlisted free stock is below safety.
 * Returns { changed: listingIds }.
 */
export async function reconcileListingsLocked({ productId, branchId }) {
  const { at, today, thresholds } = await businessNow()
  const [batches, listings] = await Promise.all([readCollection('batches'), readCollection('listings')])
  const pool = batches.filter((b) => b.productId === productId && b.branchId === branchId)
  const byId = new Map(pool.map((b) => [b.id, b]))
  const mine = listings.filter((l) => l.productId === productId && l.branchId === branchId && HOLDING.includes(l.status))
  const patch = new Map()

  for (const l of mine) {
    const bs = (l.batchIds ?? []).map((id) => byId.get(id)).filter(Boolean)
    const live = bs.filter((b) => isLive(b) && !isExpired(b, today))
    if (live.length === 0) patch.set(l.id, { status: 'ended', endReason: bs.some((b) => isExpired(b, today)) ? 'expired' : 'sold-out', endedAt: at, lastEventAt: at, qtyAtEnd: (l.qtyListed ?? 0) + (l.soldQty ?? 0) })
  }
  // Trim: give each listing what is left, oldest first; newer listings lose units first.
  const order = mine.filter((l) => !patch.has(l.id)).sort((a, b) => String(a.startedAt ?? a.lastEventAt).localeCompare(String(b.startedAt ?? b.lastEventAt)))
  const room = new Map(pool.map((b) => [b.id, isLive(b) && !isExpired(b, today) ? availableQty(b) : 0]))
  for (const l of order) {
    let left = l.qtyListed ?? 0
    let got = 0
    for (const id of l.batchIds ?? []) {
      const take = Math.min(left, room.get(id) ?? 0)
      room.set(id, (room.get(id) ?? 0) - take)
      left -= take
      got += take
    }
    if (got < (l.qtyListed ?? 0)) patch.set(l.id, got === 0 ? { status: 'ended', endReason: 'sold-out', endedAt: at, lastEventAt: at, qtyListed: 0, qtyAtEnd: (l.qtyListed ?? 0) + (l.soldQty ?? 0) } : { qtyListed: got, lastEventAt: at })
  }
  if (patch.size) await updateCollection('listings', (rows) => rows.map((l) => (patch.has(l.id) ? { ...l, ...patch.get(l.id) } : l)))

  const after = await readCollection('listings')
  for (const l of after.filter((x) => x.productId === productId && x.branchId === branchId && x.status === 'active' && !x.isDeal)) {
    if (await belowSafety(l, { thresholds })) {
      patch.set(l.id, { ...(patch.get(l.id) ?? {}), status: 'paused', pauseReason: 'below-safety-stock', pausedAt: at })
      await updateCollection('listings', (rows) => rows.map((x) => (x.id === l.id ? { ...x, status: 'paused', pauseReason: 'below-safety-stock', pausedAt: at, lastEventAt: at } : x)))
    }
  }
  return { changed: [...patch.keys()] }
}
