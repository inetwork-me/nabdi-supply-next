import 'server-only'
import { readCollection } from './store'
import { getSession } from './session'
import { availableQty, sortFefo } from '@/lib/domain/fefo'
import { isLive } from '@/lib/domain/stock'
import { HOLDING, listingPriceBand } from '@/lib/domain/listings'
import { salesSummary } from '@/lib/domain/sales-orders'
import {
  OPEN_SO, SOLD_SO, TAB_STATUSES, TAB_STORED, canList, daysLeft, endedAt, filterListings, listingBadge, listingResult,
  listingShares, listingStats, listingTotal, salesForListing, sortListings, soStatusKey,
} from '@/lib/domain/listings-view'

/**
 * My listings reads (WAVE4_SCREEN_MAP §3). Plain, serialisable data for the client views; copy and formatting happen
 * in the components. Data wins over Figma numbers.
 */

const byId = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]))
const day = (iso) => (iso ? String(iso).slice(0, 10) : null)

async function base() {
  const [session, listings, products, batches, sos, marketStats, marketOffers, providers, recs] = await Promise.all([
    getSession(),
    readCollection('listings'),
    readCollection('products'),
    readCollection('batches'),
    readCollection('salesOrders'),
    readCollection('marketStats'),
    readCollection('marketOffers'),
    readCollection('providers'),
    readCollection('recommendations'),
  ])
  const { user, settings, org } = session
  const today = settings.today
  const thresholds = settings.thresholds ?? {}
  const allowed = (id) => !user || user.branchIds === 'all' || !Array.isArray(user.branchIds) || user.branchIds.includes(id)
  // Selling branches only (br-malaz has sell:false and the module off).
  const branches = (org.branches ?? []).filter((b) => b.sell !== false && allowed(b.id)).map((b) => ({ id: b.id, name: b.name, shortName: b.shortName ?? b.name }))
  const branchIds = branches.map((b) => b.id)
  return {
    session, today, thresholds, branches, branchIds,
    // A deleted draft shows nowhere (decision 52).
    listings: listings.filter((l) => l.status !== 'deleted' && branchIds.includes(l.branchId)),
    allListings: listings.filter((l) => l.status !== 'deleted'),
    products, productsById: byId(products), batches, batchesById: byId(batches), sos, providersById: byId(providers),
    marketStats, marketOffers, recs,
  }
}

/** One list row (every tab uses the same shape). */
function rowOf(l, b) {
  const { today, productsById, batchesById, sos, thresholds } = b
  const p = productsById[l.productId] ?? {}
  const bs = sortFefo((l.batchIds ?? []).map((id) => batchesById[id]).filter(Boolean))
  const sales = l.status === 'draft' ? [] : salesForListing(l, sos)
  const last = sales.find(({ so }) => SOLD_SO.includes(so.status))
  // Pause dialog facts: what is left, the first batch with units, open orders.
  const shares = listingShares(l, bs)
  const withLeft = bs.filter((x) => (shares.get(x.id) ?? 0) > 0)
  const first = withLeft[0] ?? bs[0] ?? null
  const firstDays = daysLeft(first, today)
  // Relist (ended): the product's first listable batch in the branch, when anything is free.
  const relist = l.status === 'ended'
    ? sortFefo(b.batches.filter((x) => x.productId === l.productId && x.branchId === l.branchId && canList(x, today) && availableQty(x) > 0))[0] ?? null
    : null
  const badge = listingBadge(l, { today })
  return {
    id: l.id, status: l.status, badge,
    productId: l.productId, name: p.name ?? null, code: p.code ?? null, aliases: p.aliases ?? [], unit: p.unit ?? null,
    // v1.6: the row thumb reads the product's own image (never copied into the listing).
    image: p.image ?? null, category: p.category ?? null,
    branchId: l.branchId, batchIds: bs.map((x) => x.id),
    qtyListed: l.qtyListed ?? 0, soldQty: l.soldQty ?? 0, total: listingTotal(l),
    priceHalalas: l.priceHalalas, wasPriceHalalas: l.isDeal ? (l.wasPriceHalalas ?? null) : null, isDeal: !!l.isDeal,
    minOrderQty: l.minOrderQty ?? 1, deliveryDays: l.deliveryDays ?? 2,
    views: l.views ?? 0, startedAt: l.startedAt ?? null, pausedAt: l.pausedAt ?? null, endedAt: endedAt(l), lastEventAt: l.lastEventAt ?? null,
    eventAt: l.status === 'ended' ? endedAt(l) : l.lastEventAt, pauseReason: l.pauseReason ?? null, endReason: l.endReason ?? null,
    createdBy: l.createdBy === 'assistant' ? 'assistant' : 'user', recommendationId: l.recommendationId ?? null,
    // Seed listings sold without orders: their last event is the last sale.
    lastSaleAt: last ? (last.so.acceptedAt ?? last.so.createdAt) : (l.soldQty ?? 0) > 0 ? (l.lastEventAt ?? null) : null,
    pause: {
      left: l.qtyListed ?? 0,
      batches: Math.max(1, withLeft.length),
      first: first ? { id: first.id, expiry: first.expiry ?? null, days: firstDays, left: shares.get(first.id) ?? 0 } : null,
      nearExpiry: firstDays != null && firstDays <= (thresholds.nearExpiryWindowDays ?? 90),
      openOrders: new Set(sales.filter(({ so }) => OPEN_SO.includes(so.status)).map(({ so }) => so.id)).size,
    },
    relistBatchId: relist?.id ?? null,
  }
}

/**
 * Sheet data (New + Edit): selling branches, every product with live batches there (FEFO, free per batch), the
 * holding listings (free-to-list rule), open list cards (prefill + «هذا اقتراح المساعد»), the editable listings.
 */
function formOf(b) {
  const { today, thresholds, branches, branchIds, products, batches, marketStats, allListings, recs, session } = b
  const medians = Object.fromEntries(marketStats.map((m) => [m.productId, m.medianHalalas ?? null]))
  const live = batches.filter((x) => branchIds.includes(x.branchId) && canList(x, today))
  const out = []
  for (const p of products) {
    const mine = live.filter((x) => x.productId === p.id)
    if (!mine.length) continue
    const byBranch = {}
    for (const br of branchIds) {
      const bs = sortFefo(mine.filter((x) => x.branchId === br))
      if (!bs.length) continue
      byBranch[br] = {
        stock: bs.reduce((s, x) => s + availableQty(x), 0),
        batches: bs.map((x) => ({
          id: x.id, productId: x.productId, branchId: x.branchId, expiry: x.expiry ?? null, receivedAt: x.receivedAt ?? null,
          days: daysLeft(x, today), costHalalas: x.costHalalas ?? 0, priceHalalas: x.priceHalalas ?? 0,
          qtyOnHand: x.qtyOnHand ?? 0, qtyReserved: x.qtyReserved ?? 0, status: x.status,
        })),
      }
    }
    out.push({
      id: p.id, name: p.name, code: p.code, unit: p.unit, cartonSize: p.cartonSize ?? 1, avgDaily30: p.avgDaily30 ?? 0,
      minMarginPct: p.minMarginPct ?? null, medianHalalas: medians[p.id] ?? p.marketMedianHalalas ?? null, byBranch,
    })
  }
  const holds = allListings.filter((l) => HOLDING.includes(l.status)).map((l) => ({ id: l.id, status: l.status, batchIds: l.batchIds ?? [], qtyListed: l.qtyListed ?? 0 }))
  const openRecs = recs
    .filter((r) => r.status === 'open' && ['list', 'sell-first', 'drop-price'].includes(r.type) && branchIds.includes(r.branchId) && r.action?.qty)
    .map((r) => ({
      id: r.id, type: r.type, productId: r.productId, branchId: r.branchId, qty: r.action.qty, priceHalalas: r.action.priceHalalas ?? null,
      batchIds: (r.inputs?.picks ?? []).map((x) => x.batchId).filter(Boolean).length ? r.inputs.picks.map((x) => x.batchId) : [r.batchId].filter(Boolean),
      avgDaily: r.inputs?.avgDaily30 ?? null, stock: r.inputs?.stock ?? null, demand: r.inputs?.marketSold ?? null,
    }))
  const editable = allListings
    .filter((l) => branchIds.includes(l.branchId) && l.status !== 'ended')
    .map((l) => ({
      id: l.id, status: l.status, productId: l.productId, branchId: l.branchId, batchIds: l.batchIds ?? [], qtyListed: l.qtyListed ?? 0,
      soldQty: l.soldQty ?? 0, priceHalalas: l.priceHalalas, minOrderQty: l.minOrderQty ?? 1, deliveryDays: l.deliveryDays ?? 2,
      recommendationId: l.recommendationId ?? null, createdBy: l.createdBy === 'assistant' ? 'assistant' : 'user',
    }))
  const current = session.branch?.id
  return {
    today, thresholds, branches, products: out, holds, recs: openRecs, editable,
    defaultBranchId: branchIds.includes(current) ? current : (branchIds[0] ?? null),
  }
}

function kpisOf(b) {
  const sales = salesSummary(b.sos, b.batchesById, { today: b.today, days: 30, branchIds: b.branchIds })
  return { ...listingStats(b.listings), sales }
}

/**
 * A tab of the list: { tab, rows (filtered, sorted; the client pages them), kpis, branches, statuses, total, empty, form }.
 * filters: { q, branch, status, period } from the URL.
 */
export async function getListingsTab(tab, filters = {}) {
  const b = await base()
  const all = sortListings(tab, b.listings.filter((l) => TAB_STORED[tab].includes(l.status)), { today: b.today }).map((l) => rowOf(l, b))
  const rows = filterListings(all, { ...filters, today: b.today })
  return {
    tab, rows, total: all.length, empty: b.listings.length === 0,
    kpis: kpisOf(b), branches: b.branches, statuses: TAB_STATUSES[tab], today: b.today,
    form: formOf(b),
  }
}

/** The listing detail page, or null when the id is unknown (or outside the user's selling branches). */
export async function getListingDetail(id) {
  const b = await base()
  const l = b.listings.find((x) => x.id === id)
  if (!l) return null
  const { today, batchesById, productsById, providersById, thresholds } = b
  const row = rowOf(l, b)
  const p = productsById[l.productId] ?? {}
  const bs = sortFefo((l.batchIds ?? []).map((x) => batchesById[x]).filter(Boolean))
  const sales = l.status === 'draft' ? [] : salesForListing(l, b.sos)
  const shares = listingShares(l, bs)
  const result = listingResult({ listing: l, sales, batchesById })
  const soldByBatch = result.byBatch
  let firstSet = false
  const batchRows = bs.map((x) => {
    const left = l.status === 'ended' ? 0 : (shares.get(x.id) ?? 0)
    const sold = soldByBatch.get(x.id) ?? 0
    let order = sold > 0 ? 'soldOut' : 'next'
    if (left > 0) {
      order = firstSet ? 'next' : 'sellsFirst'
      firstSet = true
    }
    return { id: x.id, costHalalas: x.costHalalas ?? 0, left, sold, listed: left + sold, expiry: x.expiry ?? null, days: daysLeft(x, today), order, valueHalalas: left * (x.costHalalas ?? 0) }
  })
  const band = listingPriceBand({
    product: p, batches: bs, medianHalalas: b.marketStats.find((m) => m.productId === l.productId)?.medianHalalas ?? p.marketMedianHalalas ?? null,
    thresholds, today,
  })
  const others = b.marketOffers.filter((o) => o.productId === l.productId)
  const cheapest = others.length ? Math.min(...others.map((o) => o.priceHalalas)) : null
  const firstLeft = batchRows.find((x) => x.order === 'sellsFirst') ?? null
  const salesRows = sales.slice(0, 5).map(({ so, line }, i) => ({
    key: `${so.id}-${i}`, soId: so.id, buyer: providersById[so.buyerProviderId]?.name ?? null, qty: line.qty, batchId: line.batchId ?? (line.picks?.[0]?.batchId ?? null),
    at: so.acceptedAt ?? so.createdAt, status: soStatusKey(so, today), amountHalalas: Math.round(line.qty * line.priceHalalas),
  }))
  const firstId = bs[0]?.id
  return {
    row,
    product: { id: p.id, name: p.name, code: p.code, unit: p.unit },
    batches: batchRows,
    kpis: {
      listed: row.total, batchCount: bs.length, sold: row.soldQty, soldPct: row.total ? Math.round((row.soldQty / row.total) * 100) : 0,
      views: l.views ?? 0, buyers: new Set(sales.map(({ so }) => so.buyerProviderId)).size,
    },
    result: { ...result, byBatch: null },
    market: {
      priceHalalas: l.priceHalalas, medianHalalas: band.isDealBand ? (b.marketStats.find((m) => m.productId === l.productId)?.medianHalalas ?? null) : band.ceiling,
      cheapestOtherHalalas: cheapest, providers: new Set(others.map((o) => o.providerId)).size,
      floorHalalas: band.floor, isDealBand: band.isDealBand, maxDiscountPct: thresholds.maxNearExpiryDiscountPct ?? 25,
      firstLeft: firstLeft?.left ?? 0,
    },
    sales: { rows: salesRows, count: new Set(sales.map(({ so }) => so.id)).size, oneBatch: sales.length > 0 && sales.every(({ line }) => (line.batchId ?? line.picks?.[0]?.batchId) === firstId) },
    branches: b.branches, today,
    form: formOf(b),
    started: day(l.startedAt),
  }
}
