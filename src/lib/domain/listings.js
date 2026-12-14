/**
 * Market listings: pure rules shared by the Listings sheets (live checks), the server (authoritative checks),
 * Stock and the Smart assistant. Money in halalas. See docs/WAVE4_SCREEN_MAP.md §3.6 and DATA_MODEL decision 48.
 */
import { daysToExpiry, isExpired, sortFefo } from './fefo'

export const HOLDING = ['active', 'paused']
export const LISTING_STATUSES = ['draft', 'active', 'paused', 'ended']

/**
 * Price band for a listing on the picked batches.
 * - Normal listing: floor = round(max pick cost × (1 + minMarginPct/100)) (product override, else thresholds);
 *   ceiling = market median (warning only above it).
 * - Near-expiry deal (a picked batch expires within thresholds.nearExpiryWindowDays): floor = round(was-price ×
 *   (1 − maxNearExpiryDiscountPct/100)), the same cap the assistant uses (decision 48); ceiling = was-price
 *   (the batch list price; at or above it the listing is not a deal).
 * @returns {{floor:number, ceiling:number|null, isDealBand:boolean, wasPriceHalalas:number|null, costHalalas:number}}
 */
export function listingPriceBand({ product = {}, batches = [], medianHalalas = null, thresholds = {}, today }) {
  const picks = batches.filter(Boolean)
  const cost = picks.reduce((m, b) => Math.max(m, b.costHalalas ?? 0), 0)
  const window = thresholds.nearExpiryWindowDays ?? 90
  const isDealBand = picks.some((b) => b.expiry && today && daysToExpiry(b, today) <= window)
  if (isDealBand) {
    const was = picks.reduce((m, b) => Math.max(m, b.priceHalalas ?? 0), 0) || null
    const maxPct = thresholds.maxNearExpiryDiscountPct ?? 25
    return { floor: was ? Math.round(was * (1 - maxPct / 100)) : cost, ceiling: was, isDealBand, wasPriceHalalas: was, costHalalas: cost }
  }
  const margin = product.minMarginPct ?? thresholds.minMarginPct ?? 8
  return { floor: Math.round(cost * (1 + margin / 100)), ceiling: medianHalalas ?? null, isDealBand, wasPriceHalalas: null, costHalalas: cost }
}

/**
 * Check a listing price against its band. Errors block; warnings don't.
 * @returns {{error: null|'priceBelowFloor'|'dealTooDeep', warning: null|'priceAboveCeiling', isDeal:boolean, belowCost:boolean}}
 */
export function checkListingPrice(priceHalalas, band) {
  const out = { error: null, warning: null, isDeal: false, belowCost: false }
  if (band.isDealBand) {
    if (priceHalalas < band.floor) out.error = 'dealTooDeep'
    out.isDeal = band.wasPriceHalalas != null && priceHalalas < band.wasPriceHalalas
    out.belowCost = priceHalalas < band.costHalalas
  } else {
    if (priceHalalas < band.floor) out.error = 'priceBelowFloor'
    if (band.ceiling != null && priceHalalas > band.ceiling) out.warning = 'priceAboveCeiling'
  }
  return out
}

/** Batches that can be listed: not expired, not written off / sold out, with stock; FEFO order. */
export function listableBatches(batches = [], { today, productId, branchId } = {}) {
  return sortFefo(batches.filter((b) =>
    (!productId || b.productId === productId) && (!branchId || b.branchId === branchId) &&
    b.status !== 'written-off' && b.status !== 'sold-out' && (b.qtyOnHand ?? 0) > 0 && !(today && isExpired(b, today))))
}

/**
 * What the Listings pages show: the stored status, plus 'soldOut' for an ended listing ended by sales and
 * 'expiring' for an active deal whose batches expire within 14 days.
 */
export function listingDisplayStatus(listing, { today, batchesById = {} } = {}) {
  if (listing.status === 'ended' && listing.endReason === 'sold-out') return 'soldOut'
  if (listing.status === 'active' && listing.isDeal && today) {
    const days = (listing.batchIds ?? []).map((id) => batchesById[id]).filter((b) => b?.expiry).map((b) => daysToExpiry(b, today))
    if (days.length && Math.min(...days) <= 14) return 'expiring'
  }
  return listing.status
}

/**
 * The listing an SO line was bought from: lines[].listingId when present (Wave 4 orders), else the holding or ended
 * listing of the same product and branch whose batches include the line's batch (seed orders; a holding one first).
 * A line with neither is a direct order: no listing.
 */
export function listingForLine(line, so, listings = []) {
  if (line.listingId) return listings.find((l) => l.id === line.listingId) ?? null
  const same = listings.filter((l) => l.productId === line.productId && l.branchId === so.branchId && l.status !== 'draft')
  return (line.batchId && same.find((l) => HOLDING.includes(l.status) && (l.batchIds ?? []).includes(line.batchId))) ||
    (line.batchId && same.find((l) => (l.batchIds ?? []).includes(line.batchId))) || null
}

/** SO lines (with their order) that were bought from this listing. */
export function soLinesForListing(listing, sos = []) {
  const out = []
  for (const so of sos) for (const line of so.lines ?? []) {
    if (line.listingId ? line.listingId === listing.id : so.branchId === listing.branchId && line.productId === listing.productId && (!line.batchId || (listing.batchIds ?? []).includes(line.batchId))) {
      out.push({ so, line })
    }
  }
  return out
}
