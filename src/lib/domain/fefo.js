/**
 * FEFO allocation (first expiry, first out), then FIFO (first received, first out), then batch id.
 * Pure: `today` is always passed in as an ISO date ("YYYY-MM-DD"); nothing reads the clock.
 */
import { parseISO } from '@/lib/dates'

const DAY = 86400000

/** Rule: a batch is expired when its expiry date is before today (it can still be sold on its expiry day). Null expiry never expires. */
export function isExpired(batch, today) {
  return batch.expiry != null && String(batch.expiry).slice(0, 10) < String(today).slice(0, 10)
}

/** Whole days from today to the batch's expiry (negative once expired, 0 on the expiry day); null when the batch has no expiry. */
export function daysToExpiry(batch, today) {
  if (batch.expiry == null) return null
  return Math.round((parseISO(batch.expiry).getTime() - parseISO(today).getTime()) / DAY)
}

/** Rule: available = qtyOnHand − qtyReserved, never below 0. */
export function availableQty(batch) {
  return Math.max(0, (batch.qtyOnHand ?? 0) - (batch.qtyReserved ?? 0))
}

const key = (v) => (v == null ? null : String(v).slice(0, 10))
function cmpNullLast(a, b) {
  if (a === b) return 0
  if (a == null) return 1
  if (b == null) return -1
  return a < b ? -1 : 1
}

/** FEFO comparator: expiry ascending (null expiry last), then receivedAt ascending (null last), then id. */
export function compareFefo(a, b) {
  return cmpNullLast(key(a.expiry), key(b.expiry))
    || cmpNullLast(a.receivedAt ?? null, b.receivedAt ?? null)
    || cmpNullLast(a.id ?? null, b.id ?? null)
}

/** Returns a new array in FEFO order (expiry ↑, null last; then receivedAt ↑; then id). Does not mutate the input. */
export function sortFefo(batches = []) {
  return [...batches].sort(compareFefo)
}

/**
 * Rule: a batch can be allocated when it is not written off, not expired (unless allowExpired),
 * in the requested branch (when branchId is given) and has available qty > 0.
 */
export function isAllocatable(batch, { today, branchId, allowExpired = false } = {}) {
  if (batch.status === 'written-off') return false
  if (branchId && batch.branchId !== branchId) return false
  if (!allowExpired && isExpired(batch, today)) return false
  return availableQty(batch) > 0
}

/**
 * Allocate `qty` units across batches in FEFO → FIFO → id order.
 * Skips written-off, expired (expiry < today, unless allowExpired) and fully reserved batches;
 * takes at most qtyOnHand − qtyReserved from each.
 * @returns {{ picks: {batchId: string, qty: number}[], shortfall: number }}
 */
export function allocate(batches = [], qty, { today, branchId, allowExpired = false } = {}) {
  if (!allowExpired && !today) throw new TypeError('allocate: options.today is required')
  let left = Math.max(0, Math.floor(Number(qty) || 0))
  const picks = []
  for (const b of sortFefo(batches)) {
    if (left === 0) break
    if (!isAllocatable(b, { today, branchId, allowExpired })) continue
    const take = Math.min(left, availableQty(b))
    picks.push({ batchId: b.id, qty: take })
    left -= take
  }
  return { picks, shortfall: left }
}
