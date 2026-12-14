/**
 * My listings: pure view helpers (module-owned). The shared rules (price band, statuses, SO line matching) live in
 * domain/listings.js (lead); this file only shapes them for the Listings pages and sheets. Money in halalas.
 * See docs/WAVE4_SCREEN_MAP.md §3.
 */
import { availableQty, daysToExpiry, isExpired, sortFefo } from './fefo'
import { listedByBatch } from './assistant'
import { isLive } from './stock'
import { HOLDING, checkListingPrice, soLinesForListing } from './listings'
import { addDays } from '@/lib/dates'

export const PAGE_SIZE = 6

/** Tabs are routes (map §3). */
export const TABS = [
  { key: 'active', href: '/listings' },
  { key: 'pausedDrafts', href: '/listings/paused' },
  { key: 'ended', href: '/listings/ended' },
]

/** Stored statuses per tab. */
export const TAB_STORED = { active: ['active'], pausedDrafts: ['draft', 'paused'], ended: ['ended'] }

/** Display statuses per tab (the Status filter's options). */
export const TAB_STATUSES = {
  active: ['new', 'deal', 'almostSoldOut', 'active'],
  pausedDrafts: ['draft', 'paused', 'autoPaused'],
  ended: ['soldOut', 'expired', 'removed'],
}

/** Badge variant per display status (Badge Soft; map §3.0). Gold (offer) only for the near-expiry deal. */
export const BADGE_TONE = {
  new: 'primary', deal: 'offer', almostSoldOut: 'warning', active: 'success',
  draft: 'secondary', paused: 'outline', autoPaused: 'warning',
  soldOut: 'success', expired: 'destructive', removed: 'outline',
}

export const PERIODS = ['all', '30', '90']
export const DELIVERY_OPTIONS = [1, 2, 3, 5]
/** SO statuses whose lines count as sold (units have left the listing). */
export const SOLD_SO = ['accepted', 'preparing', 'shipped', 'delivered']
/** SO statuses that are still open (Pause dialog «طلبات مفتوحة»). */
export const OPEN_SO = ['new', 'accepted', 'preparing']

const day = (iso) => (iso ? String(iso).slice(0, 10) : null)

/**
 * Listing display status (map §3.0 table; first match wins):
 * active → new (started today) · deal · almostSoldOut (≤ 20% of what was put on offer left) · active;
 * draft; paused → autoPaused (below safety stock) · paused; ended → soldOut · expired · removed.
 */
export function listingBadge(l, { today } = {}) {
  if (l.status === 'active') {
    if (today && day(l.startedAt) === today) return 'new'
    if (l.isDeal) return 'deal'
    const total = listingTotal(l)
    if (total > 0 && (l.qtyListed ?? 0) <= total * 0.2) return 'almostSoldOut'
    return 'active'
  }
  if (l.status === 'draft') return 'draft'
  if (l.status === 'paused') return l.pauseReason === 'below-safety-stock' ? 'autoPaused' : 'paused'
  if (l.endReason === 'sold-out') return 'soldOut'
  if (l.endReason === 'expired') return 'expired'
  return 'removed'
}

/**
 * What was put on offer: held now + sold. Ended seed rows keep their original qtyListed (not the 0 they hold), while
 * a listing that ends through sales holds 0, so for ended listings it's the larger of the two.
 */
export const listingTotal = (l) => (l.status === 'ended' ? (l.qtyAtEnd ?? Math.max(l.qtyListed ?? 0, l.soldQty ?? 0)) : (l.qtyListed ?? 0) + (l.soldQty ?? 0))

/** When a listing ended (stored endedAt, else its last event). */
export const endedAt = (l) => l.endedAt ?? l.lastEventAt ?? null

/** Row order per tab: active by startedAt ↓ for the ones listed today (a fresh publish is on top), then lastEventAt ↓; paused & drafts: assistant drafts, other drafts, then paused (pausedAt ↓); ended by end date ↓. */
export function sortListings(tab, rows, { today } = {}) {
  const desc = (a, b) => String(b ?? '').localeCompare(String(a ?? ''))
  const out = [...rows]
  if (tab === 'active') {
    const fresh = (l) => (today && day(l.startedAt) === today ? 1 : 0)
    return out.sort((a, b) => fresh(b) - fresh(a) || (fresh(a) ? desc(a.startedAt, b.startedAt) : 0) || desc(a.lastEventAt, b.lastEventAt) || desc(a.id, b.id))
  }
  if (tab === 'ended') return out.sort((a, b) => desc(endedAt(a), endedAt(b)) || desc(a.id, b.id))
  const rank = (l) => (l.status === 'draft' ? (l.createdBy === 'assistant' ? 0 : 1) : 2)
  return out.sort((a, b) => rank(a) - rank(b) || desc(a.status === 'paused' ? a.pausedAt : a.lastEventAt, b.status === 'paused' ? b.pausedAt : b.lastEventAt) || a.id.localeCompare(b.id))
}

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim()

/**
 * Filter rows (already shaped by the server: name {ar,en}, code, aliases, batchIds, branchId, badge, eventAt).
 * period: 'all' | '30' | '90' — rows whose last event (or end) falls in the last N days.
 */
export function filterListings(rows, { q = '', branch = 'all', status = 'all', period = 'all', today } = {}) {
  const needle = norm(q)
  const from = period !== 'all' && today ? addDays(today, -Number(period)) : null
  return rows.filter((r) => {
    if (branch !== 'all' && r.branchId !== branch) return false
    if (status !== 'all' && r.badge !== status) return false
    if (from && (day(r.eventAt) ?? '') < from) return false
    if (!needle) return true
    const hay = [r.name?.ar, r.name?.en, r.code, ...(r.aliases ?? []), ...(r.batchIds ?? []), r.id].map(norm)
    return hay.some((h) => h.includes(needle))
  })
}

/**
 * Free to list on these batches, the same rule as server listingFreeQty (decision 48): Σ (on hand − reserved) of the
 * live picked batches − Σ qtyListed of the other holding listings that share any of them.
 */
export function freeToList({ batches = [], listings = [], batchIds = [], exceptListingId = null }) {
  const ids = new Set(batchIds)
  const live = batches.filter((b) => ids.has(b.id) && isLive(b))
  const held = listings
    .filter((l) => l.id !== exceptListingId && HOLDING.includes(l.status) && (l.batchIds ?? []).some((id) => ids.has(id)))
    .reduce((s, l) => s + (l.qtyListed ?? 0), 0)
  return Math.max(0, live.reduce((s, b) => s + availableQty(b), 0) - held)
}

/** Units of this listing per batch (its FEFO share), as if it held stock (drafts too). Map batchId → qty. */
export function listingShares(listing, batches = []) {
  const mine = batches.filter((b) => (listing.batchIds ?? []).includes(b.id))
  return listedByBatch(mine, [{ ...listing, status: 'active' }])
}

/**
 * Cost of `qty` units taken FEFO from the picked batches (each batch up to `room(b)`; the rest at the last batch's
 * cost). Returns { cost, unit } (unit = weighted cost per box, rounded).
 */
export function fefoCost(batches = [], qty, room = (b) => availableQty(b)) {
  let left = Math.max(0, qty)
  let cost = 0
  const sorted = sortFefo(batches)
  for (const b of sorted) {
    if (left <= 0) break
    const take = Math.min(left, room(b))
    cost += take * (b.costHalalas ?? 0)
    left -= take
  }
  if (left > 0 && sorted.length) cost += left * (sorted.at(-1).costHalalas ?? 0)
  return { cost, unit: qty > 0 ? Math.round(cost / qty) : (sorted[0]?.costHalalas ?? 0) }
}

/**
 * SO lines bought from this listing (domain soLinesForListing), limited to orders placed while the listing was on
 * the market (createdAt between startedAt and its end), newest first.
 */
export function salesForListing(listing, sos = []) {
  const from = listing.startedAt ?? null
  const to = listing.status === 'ended' ? endedAt(listing) : null
  return soLinesForListing(listing, sos)
    .filter(({ so, line }) => line.listingId || ((!from || String(so.createdAt) >= String(from)) && (!to || String(so.createdAt) <= String(to))))
    .sort((a, b) => String(b.so.acceptedAt ?? b.so.createdAt).localeCompare(String(a.so.acceptedAt ?? a.so.createdAt)) || b.so.id.localeCompare(a.so.id))
}

/** The picks of a sold line: lines[].picks, else the line's batch. */
const picksOf = (line) => (Array.isArray(line.picks) && line.picks.length ? line.picks : line.batchId ? [{ batchId: line.batchId, qty: line.qty }] : [])

/**
 * The listing's result so far (map §3.4 Result card + stat 4). The stored soldQty is the truth (decision 20): sold
 * lines (accepted → delivered) are taken oldest first up to it, valued at their price and their picks' batch cost;
 * whatever soldQty has beyond the lines (seed listings without orders) is valued at the listing price and the first
 * batch's cost. byBatch = units sold per batch on the same basis. `insteadOf` = the cost of everything put on offer.
 */
export function listingResult({ listing, sales = [], batchesById = {} }) {
  const sold = sales.filter(({ so }) => SOLD_SO.includes(so.status))
    .sort((a, b) => String(a.so.acceptedAt ?? a.so.createdAt).localeCompare(String(b.so.acceptedAt ?? b.so.createdAt)))
  const bs = sortFefo((listing.batchIds ?? []).map((id) => batchesById[id]).filter(Boolean))
  const firstCost = bs[0]?.costHalalas ?? 0
  const target = listing.soldQty ?? 0
  const byBatch = new Map()
  let qty = 0
  let revenue = 0
  let cost = 0
  for (const { line } of sold) {
    let take = Math.min(line.qty, target - qty)
    if (take <= 0) break
    qty += take
    revenue += Math.round(take * line.priceHalalas)
    for (const p of picksOf(line)) {
      const n = Math.min(p.qty, take)
      if (n <= 0) break
      take -= n
      cost += n * (batchesById[p.batchId]?.costHalalas ?? 0)
      byBatch.set(p.batchId, (byBatch.get(p.batchId) ?? 0) + n)
    }
  }
  const rest = Math.max(0, target - qty)
  if (rest) {
    qty += rest
    revenue += rest * (listing.priceHalalas ?? 0)
    cost += rest * firstCost
    if (bs[0]) byBatch.set(bs[0].id, (byBatch.get(bs[0].id) ?? 0) + rest)
  }
  const total = listingTotal(listing)
  const unitCost = bs.length ? Math.max(...bs.map((b) => b.costHalalas ?? 0)) : firstCost
  return {
    qty, revenue, cost, net: revenue - cost, byBatch,
    avgPrice: qty ? Math.round(revenue / qty) : (listing.priceHalalas ?? 0),
    avgCost: qty ? Math.round(cost / qty) : firstCost,
    insteadOf: total * unitCost,
    total,
    marginPct: revenue ? Math.round(((revenue - cost) / revenue) * 1000) / 10 : null,
  }
}

/** SO badge on the listing's Latest sales card (the Sales orders display status, short form). */
export function soStatusKey(so, today) {
  const open = !['delivered', 'declined', 'cancelled'].includes(so.status)
  if (open && so.status !== 'new' && so.dueAt && today && so.dueAt < today) return 'late'
  if (so.status === 'new') return 'awaiting'
  if (so.status === 'accepted') return 'preparing'
  if (so.status === 'preparing') return so.readyAt ? 'ready' : 'preparing'
  return so.status
}

export const SO_TONE = {
  awaiting: 'warning', preparing: 'secondary', ready: 'primary', shipped: 'info', delivered: 'success',
  declined: 'outline', cancelled: 'outline', late: 'destructive',
}

/** Stats row (same on all tabs): listed value + active count, views over 30 days and the delta (decision 51). */
export function listingStats(listings = []) {
  const active = listings.filter((l) => l.status === 'active')
  const holding = listings.filter((l) => HOLDING.includes(l.status))
  const views30 = holding.reduce((s, l) => s + (l.views30 ?? 0), 0)
  const views30Prev = holding.reduce((s, l) => s + (l.views30Prev ?? 0), 0)
  return {
    listedValueHalalas: active.reduce((s, l) => s + (l.qtyListed ?? 0) * (l.priceHalalas ?? 0), 0),
    activeCount: active.length,
    views30, viewsDelta: views30 - views30Prev,
  }
}

/**
 * Default quantity for the New sheet: the open card's qty, else the surplus free − (target + safety) cover, never
 * above free; null when there's no surplus (the user types it).
 */
export function defaultListQty({ free, avgDaily30 = 0, thresholds = {}, recQty = null }) {
  if (recQty) return Math.min(recQty, free)
  const keep = Math.ceil(avgDaily30 * ((thresholds.targetCoverDays ?? 30) + (thresholds.safetyStockDays ?? 7)))
  const surplus = free - keep
  return surplus > 0 ? surplus : null
}

/**
 * Live checks of the sheet (map §3.6). Blocking errors per field + soft warnings.
 * input: { qty, priceHalalas, minOrderQty, free, band, safetyQty, stockQty }
 *   stockQty = the product's stock in the branch (on hand − reserved); safetyQty = avgDaily30 × safetyStockDays.
 * @returns {{errors:{qty?, price?, minOrder?}, warnings:{qty?, price?}, isDeal:boolean, belowCost:boolean}}
 */
export function checkListingForm({ qty, priceHalalas, minOrderQty, free, band, safetyQty = 0, stockQty = 0 }) {
  const errors = {}
  const warnings = {}
  if (!Number.isInteger(qty) || qty < 1) errors.qty = 'qtyRequired'
  else if (qty > free) errors.qty = 'qtyAboveFree'
  else if (safetyQty > 0 && stockQty - qty < safetyQty) warnings.qty = 'belowSafety'
  let isDeal = false
  let belowCost = false
  if (!Number.isInteger(priceHalalas) || priceHalalas <= 0) errors.price = 'priceRequired'
  else if (band) {
    const c = checkListingPrice(priceHalalas, band)
    if (c.error) errors.price = c.error
    if (c.warning) warnings.price = c.warning
    isDeal = c.isDeal
    belowCost = c.belowCost
  }
  if (Number.isInteger(minOrderQty) && Number.isInteger(qty) && qty >= 1 && minOrderQty > qty) errors.minOrder = 'minOrderAboveQty'
  if (!Number.isInteger(minOrderQty) || minOrderQty < 1) errors.minOrder = errors.minOrder ?? 'qtyRequired'
  return { errors, warnings, isDeal, belowCost }
}

/** «بعد 45 يوم»: whole days to a batch's expiry (0 on the day); null without expiry. */
export const daysLeft = (batch, today) => (batch?.expiry && today ? daysToExpiry(batch, today) : null)

/** A batch that can still go on the market (live, not expired). */
export const canList = (b, today) => isLive(b) && !(today && isExpired(b, today))

/** Discount % of a deal (rounded), from the was-price. */
export const dealPct = (price, was) => (was && price < was ? Math.round(((was - price) / was) * 100) : 0)
