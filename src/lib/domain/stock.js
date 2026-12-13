import { availableQty, isExpired, daysToExpiry, sortFefo } from './fefo'
import { listedByBatch } from './assistant'

/** Batches that still count as stock: not written off, not sold out, quantity left. */
export const isLive = (b) => b.status !== 'written-off' && b.status !== 'sold-out' && (b.qtyOnHand ?? 0) > 0

/** A product shows "near expiry" when its nearest live, unexpired batch expires within this many days (Stock › Products). */
export const PRODUCT_NEAR_EXPIRY_DAYS = 45

/**
 * One row per product for Stock › Products, the Dashboard and the assistant (pure).
 * Quantities from live batches (optionally one branch). free = on hand − reserved − held by active/paused listings.
 * value = Σ qtyOnHand × cost (halalas). cover = free ÷ avgDaily30 (days, null when no sales).
 * status precedence: out → reorder (cover < lead + safety, or free ≤ reorderPoint) → near-expiry → listed → partly-reserved → in-stock.
 */
export function summarizeProducts({ products = [], batches = [], listings = [], today, thresholds = {}, branchId } = {}) {
  if (!today) throw new Error('summarizeProducts: today is required')
  const scoped = batches.filter((b) => isLive(b) && (!branchId || b.branchId === branchId))
  const listed = listedByBatch(scoped, listings)
  const byProduct = new Map()
  for (const b of scoped) {
    if (!byProduct.has(b.productId)) byProduct.set(b.productId, [])
    byProduct.get(b.productId).push(b)
  }
  return products.map((p) => {
    const bs = sortFefo(byProduct.get(p.id) ?? [])
    const onHand = bs.reduce((s, b) => s + b.qtyOnHand, 0)
    const reserved = bs.reduce((s, b) => s + (b.qtyReserved ?? 0), 0)
    const listedQty = bs.reduce((s, b) => s + (listed.get(b.id) ?? 0), 0)
    const free = Math.max(0, bs.reduce((s, b) => s + availableQty(b), 0) - listedQty)
    const valueHalalas = bs.reduce((s, b) => s + b.qtyOnHand * b.costHalalas, 0)
    const unexpired = bs.filter((b) => b.expiry && !isExpired(b, today))
    const nearest = unexpired[0] ?? null
    const daysToNearest = nearest ? daysToExpiry(nearest, today) : null
    const expiredCount = bs.filter((b) => b.expiry && isExpired(b, today)).length
    const avg = p.avgDaily30 ?? 0
    const coverDays = avg > 0 ? Math.round((free / avg) * 10) / 10 : null
    const lead = p.leadTimeDays ?? thresholds.leadTimeDays ?? 3
    const safety = thresholds.safetyStockDays ?? 7
    let status = 'in-stock'
    if (onHand === 0) status = 'out'
    else if ((coverDays != null && coverDays < lead + safety) || (p.reorderPoint != null && free <= p.reorderPoint && avg > 0 && coverDays < (thresholds.targetCoverDays ?? 30)))
      status = 'reorder'
    else if (expiredCount > 0 || (daysToNearest != null && daysToNearest <= PRODUCT_NEAR_EXPIRY_DAYS)) status = 'near-expiry'
    else if (listedQty > 0) status = 'listed'
    else if (reserved > 0) status = 'partly-reserved'
    return {
      product: p, productId: p.id, batches: bs, batchCount: bs.length, onHand, reserved, listed: listedQty, free,
      valueHalalas, nearestExpiry: nearest?.expiry ?? null, daysToNearest, expiredCount, coverDays, status,
    }
  })
}

/** Batch view: free qty, listed qty, days to expiry and a display status (seeded status, with expiry taking over by date). */
export function describeBatches({ batches = [], listings = [], today } = {}) {
  if (!today) throw new Error('describeBatches: today is required')
  const listed = listedByBatch(batches.filter(isLive), listings)
  return batches.map((b) => {
    const days = b.expiry ? daysToExpiry(b, today) : null
    let status = b.status
    if (isLive(b) && b.expiry && isExpired(b, today)) status = 'expired'
    const l = listed.get(b.id) ?? 0
    return { ...b, daysToExpiry: days, listedQty: l, freeQty: Math.max(0, availableQty(b) - l), status, valueHalalas: b.qtyOnHand * b.costHalalas }
  })
}
