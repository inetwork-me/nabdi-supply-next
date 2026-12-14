import 'server-only'
import { readCollection, updateCollection, withStoreLock } from './store'
import { ActionError } from './http'
import { nextDocNo } from '@/lib/domain/ids'
import { toHijri } from '@/lib/dates'
import { listedByBatch } from '@/lib/domain/assistant'
import { reconcileListingsLocked } from './listings-core'

/**
 * Shared stock writes (Stock module, Smart assistant, later Receiving). Each one keeps the batch, a stockDocs record and
 * a movements row consistent. Callers pass the session user id. All quantities are whole units; money is halalas.
 */

const BATCH_NO = /^B-\d{2}(0[1-9]|1[0-2])-\d{4}$/
const MAX_QTY = 1_000_000

/** A real calendar date in ISO form (rejects 2027-02-30, 2027-13-45). */
export function isRealIsoDate(x) {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false
  const d = new Date(`${x}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === x
}

/** Whole quantity 1..MAX_QTY given as a number (not true, not "5"). */
const isQty = (q) => typeof q === 'number' && Number.isInteger(q) && q >= 1 && q <= MAX_QTY

/** Units of a batch that can leave stock now: on hand − reserved − held by active/paused listings (DATA_MODEL 6.36). */
export async function writeOffMax(batch) {
  const listings = await readCollection('listings')
  const held = listedByBatch([batch], listings).get(batch.id) ?? 0
  return Math.max(0, batch.qtyOnHand - (batch.qtyReserved ?? 0) - held)
}

async function nowIso() {
  const settings = await readCollection('settings')
  // Business "now": the app's today at the current Riyadh wall-clock time (fixture date, live time).
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Riyadh' }).format(new Date())
  return { today: settings.today, at: `${settings.today}T${time}:00+03:00` }
}

/** Next movement id (mv-NNNN). Inside withStoreLock: re-reads after every write, so sequential calls stay unique. */
export async function nextMovementId() {
  const rows = await readCollection('movements')
  const max = rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, '')) || 0), 0)
  return `mv-${String(max + 1).padStart(4, '0')}`
}

/**
 * Write off `qty` of a batch (default: all on hand). Reason {ar,en}. Returns { docId, lossHalalas, batch }.
 * Rules: qty integer 1..(on hand − reserved); the batch ends `written-off` when nothing is left, else keeps its status.
 */
export function writeOffBatch(args) {
  return withStoreLock(() => writeOffBatchLocked(args))
}

/** Same as writeOffBatch, for callers already inside withStoreLock (e.g. accepting a write-off recommendation). */
export async function writeOffBatchLocked({ batchId, qty, reason, reasonKey = null, userId }) {
  const { today, at } = await nowIso()
  const batches = await readCollection('batches')
  const batch = batches.find((b) => b.id === batchId)
  if (!batch) throw new ActionError('batchNotFound', 404)
  if (batch.status === 'written-off' || batch.qtyOnHand <= 0) throw new ActionError('batchEmpty')
  const max = await writeOffMax(batch)
  if (max < 1) throw new ActionError('qtyTooHigh')
  const q = qty == null ? max : qty
  if (!isQty(q)) throw new ActionError('qtyInvalid')
  if (q > max) throw new ActionError('qtyTooHigh')

  const year = toHijri(today).year
  const docs = await readCollection('stockDocs')
  const docId = nextDocNo(docs.filter((d) => d.type === 'write-off').map((d) => d.id), 'WO', year)
  await updateCollection('stockDocs', (rows) => [...rows, { id: docId, type: 'write-off', branchId: batch.branchId, at, byUserId: userId, reason, ...(reasonKey ? { reasonKey } : {}), lines: [{ productId: batch.productId, batchId, qty: q }] }])

  let updated
  await updateCollection('batches', (rows) => rows.map((b) => {
    if (b.id !== batchId) return b
    const left = b.qtyOnHand - q
    updated = { ...b, qtyOnHand: left, status: left === 0 ? 'written-off' : b.status }
    return updated
  }))
  const id = await nextMovementId()
  await updateCollection('movements', (rows) => [...rows, { id, at, type: 'write-off', productId: batch.productId, batchId, branchId: batch.branchId, qty: -q, ref: { type: 'stockDoc', id: docId }, partyId: null, byUserId: userId }])
  await reconcileListingsLocked({ productId: batch.productId, branchId: batch.branchId })
  return { docId, lossHalalas: q * batch.costHalalas, batch: updated }
}

/**
 * Add a batch received by hand (Stock › Add batch). Returns the new batch. Rules: unique batch number (B-YYMM-NNNN),
 * known product and branch, qty integer ≥ 1, cost and price integer halalas > 0, expiry ISO after today (or null for no-expiry items).
 * Records a `manual` stockDoc and a `receive` movement.
 */
export function addBatch(args) {
  return withStoreLock(() => addBatchLocked(args))
}

async function addBatchLocked({ batchId, productId, branchId, qty, costHalalas, priceHalalas, expiry, userId }) {
  const { today, at } = await nowIso()
  if (!BATCH_NO.test(String(batchId ?? ''))) throw new ActionError('batchNoInvalid')
  const [batches, products, org] = await Promise.all([readCollection('batches'), readCollection('products'), readCollection('org')])
  if (batches.some((b) => b.id === batchId)) throw new ActionError('batchExists', 409)
  if (!products.some((p) => p.id === productId)) throw new ActionError('productNotFound', 404)
  if (!(org.branches ?? []).some((b) => b.id === branchId)) throw new ActionError('branchNotFound', 404)
  const q = qty
  if (!isQty(q)) throw new ActionError('qtyInvalid')
  for (const v of [costHalalas, priceHalalas]) if (typeof v !== 'number' || !Number.isInteger(v) || v <= 0 || v > 100_000_000) throw new ActionError('priceInvalid')
  if (expiry != null && (!isRealIsoDate(expiry) || expiry <= today)) throw new ActionError('expiryInvalid')

  const year = toHijri(today).year
  const docs = await readCollection('stockDocs')
  const docId = nextDocNo(docs.filter((d) => d.type === 'manual').map((d) => d.id), 'MAN', year)
  const batch = { id: batchId, productId, branchId, qtyOnHand: q, qtyReserved: 0, costHalalas, priceHalalas, expiry: expiry ?? null, status: 'in-stock', receivedAt: at, providerId: null, stockDocId: docId }
  await updateCollection('stockDocs', (rows) => [...rows, { id: docId, type: 'manual', branchId, at, byUserId: userId, reason: null, lines: [{ productId, batchId, qty: q }] }])
  await updateCollection('batches', (rows) => [...rows, batch])
  const id = await nextMovementId()
  await updateCollection('movements', (rows) => [...rows, { id, at, type: 'receive', productId, batchId, branchId, qty: q, ref: { type: 'stockDoc', id: docId }, partyId: null, byUserId: userId }])
  return batch
}

/**
 * Receive goods into a batch (Receiving › receive page; inside withStoreLock). Same batch number + product + branch +
 * expiry + cost as an existing live batch → the quantity is added to it (a provider batch split over two deliveries,
 * e.g. PO-1448-125's B-2612-0318). The same number with different product/branch/expiry/cost → 409 'batchExists'.
 * New number → a new batch (status in-stock, grnId, providerId). Always appends a `receive` movement ref'd to the GRN.
 * Returns the batch as stored.
 */
export async function receiveIntoBatchLocked({ batchId, productId, branchId, qty, costHalalas, priceHalalas = null, expiry = null, grnId, providerId = null, userId }) {
  const { today, at } = await nowIso()
  if (!BATCH_NO.test(String(batchId ?? ''))) throw new ActionError('batchNoInvalid')
  if (!isQty(qty)) throw new ActionError('qtyInvalid')
  if (typeof costHalalas !== 'number' || !Number.isInteger(costHalalas) || costHalalas <= 0) throw new ActionError('priceInvalid')
  if (expiry != null && (!isRealIsoDate(expiry) || expiry <= today)) throw new ActionError('expiryInvalid')
  const batches = await readCollection('batches')
  const existing = batches.find((b) => b.id === batchId)
  let stored
  if (existing) {
    const same = existing.productId === productId && existing.branchId === branchId && (existing.expiry ?? null) === (expiry ?? null) && existing.costHalalas === costHalalas
    if (!same) throw new ActionError('batchExists', 409)
    await updateCollection('batches', (rows) => rows.map((b) => {
      if (b.id !== batchId) return b
      stored = { ...b, qtyOnHand: b.qtyOnHand + qty, status: b.status === 'sold-out' || b.status === 'written-off' ? 'in-stock' : b.status }
      return stored
    }))
  } else {
    const products = await readCollection('products')
    if (!products.some((p) => p.id === productId)) throw new ActionError('productNotFound', 404)
    stored = { id: batchId, productId, branchId, qtyOnHand: qty, qtyReserved: 0, costHalalas, priceHalalas: priceHalalas ?? Math.round(costHalalas * 1.2), expiry: expiry ?? null, status: 'in-stock', receivedAt: at, grnId, providerId }
    await updateCollection('batches', (rows) => [...rows, stored])
  }
  const id = await nextMovementId()
  await updateCollection('movements', (rows) => [...rows, { id, at, type: 'receive', productId, batchId, branchId, qty, ref: { type: 'receipt', id: grnId }, partyId: providerId, byUserId: userId }])
  return stored
}

/**
 * Send goods back to the provider (Receiving › return sheet; inside withStoreLock). qty ≤ what can leave the batch
 * (writeOffMax: on hand − reserved − listed). Appends a negative `return` movement ref'd to the RET document.
 * Damaged goods that were never put into stock (refused at the door) don't call this: they never entered a batch.
 */
export async function returnOutLocked({ batchId, qty, returnId, providerId = null, userId }) {
  const { at } = await nowIso()
  const batches = await readCollection('batches')
  const batch = batches.find((b) => b.id === batchId)
  if (!batch) throw new ActionError('batchNotFound', 404)
  if (!isQty(qty)) throw new ActionError('qtyInvalid')
  if (qty > (await writeOffMax(batch))) throw new ActionError('qtyTooHigh')
  let stored
  await updateCollection('batches', (rows) => rows.map((b) => {
    if (b.id !== batchId) return b
    const left = b.qtyOnHand - qty
    stored = { ...b, qtyOnHand: left, status: left === 0 ? 'sold-out' : b.status }
    return stored
  }))
  const id = await nextMovementId()
  await updateCollection('movements', (rows) => [...rows, { id, at, type: 'return', productId: batch.productId, batchId, branchId: batch.branchId, qty: -qty, ref: { type: 'return', id: returnId }, partyId: providerId, byUserId: userId }])
  return stored
}


/**
 * Hold units of a batch for a return request (Receiving › return sheet; inside withStoreLock). Figma: the goods
 * "leave your stock when they collect them", so a request only reserves: qtyReserved += qty, no movement.
 * qty ≤ writeOffMax (on hand − reserved − listed). The provider's collection later calls collectReturnLocked.
 */
export async function holdForReturnLocked({ batchId, qty }) {
  const batches = await readCollection('batches')
  const batch = batches.find((b) => b.id === batchId)
  if (!batch) throw new ActionError('batchNotFound', 404)
  if (!isQty(qty)) throw new ActionError('qtyInvalid')
  if (qty > (await writeOffMax(batch))) throw new ActionError('qtyTooHigh')
  let stored
  await updateCollection('batches', (rows) => rows.map((b) => {
    if (b.id !== batchId) return b
    stored = { ...b, qtyReserved: (b.qtyReserved ?? 0) + qty }
    return stored
  }))
  await reconcileListingsLocked({ productId: batch.productId, branchId: batch.branchId })
  return stored
}

/** The provider collected a held return: release the hold and take the units out (negative `return` movement). */
export async function collectReturnLocked({ batchId, qty, returnId, providerId = null, userId }) {
  await releaseReturnHoldLocked({ batchId, qty })
  return returnOutLocked({ batchId, qty, returnId, providerId, userId })
}

/** A held return was cancelled or rejected: give the units back to free stock. */
export async function releaseReturnHoldLocked({ batchId, qty }) {
  let stored
  await updateCollection('batches', (rows) => rows.map((b) => {
    if (b.id !== batchId) return b
    stored = { ...b, qtyReserved: Math.max(0, (b.qtyReserved ?? 0) - qty) }
    return stored
  }))
  if (!stored) throw new ActionError('batchNotFound', 404)
  return stored
}


// ── Sales orders (Wave 4; decision 49: reserve on accept, stock leaves at ship) ──────────────────────────────

/** One movement per pick, written one after another (ids stay unique). */
async function soMovements(type, sign, { soId, picks, partyId, userId, at, batchesById }) {
  for (const p of picks) {
    const b = batchesById.get(p.batchId)
    const id = await nextMovementId()
    await updateCollection('movements', (rows) => [...rows, {
      id, at, type, productId: b.productId, batchId: p.batchId, branchId: b.branchId, qty: sign * p.qty,
      ref: { type: 'salesOrder', id: soId }, partyId: partyId ?? null, byUserId: userId ?? null,
    }])
  }
}

function checkPicks(picks) {
  if (!Array.isArray(picks) || picks.length === 0) throw new ActionError('invalidBody')
  for (const p of picks) if (typeof p?.batchId !== 'string' || !isQty(p.qty)) throw new ActionError('qtyInvalid')
}

/**
 * Reserve an accepted SO's picks: qtyReserved += qty per batch, one `reserve` movement (+qty) each.
 * Each pick must fit the batch's on hand − reserved (409 'notEnough'); listing holds are the caller's business
 * (planSoPicks already leaves other listings' units out).
 */
export async function reserveForSoLocked({ soId, picks, partyId = null, userId, at }) {
  checkPicks(picks)
  const batches = await readCollection('batches')
  const batchesById = new Map(batches.map((b) => [b.id, b]))
  const need = new Map()
  for (const p of picks) need.set(p.batchId, (need.get(p.batchId) ?? 0) + p.qty)
  for (const [id, qty] of need) {
    const b = batchesById.get(id)
    if (!b) throw new ActionError('batchNotFound', 404)
    if (qty > b.qtyOnHand - (b.qtyReserved ?? 0)) throw new ActionError('notEnough', 409)
  }
  await updateCollection('batches', (rows) => rows.map((b) => (need.has(b.id) ? { ...b, qtyReserved: (b.qtyReserved ?? 0) + need.get(b.id) } : b)))
  await soMovements('reserve', 1, { soId, picks, partyId, userId, at, batchesById })
}

/** Undo a reservation (SO cancelled before shipping): qtyReserved −= qty (not below 0), `reserve` movement −qty. */
export async function releaseSoReservationLocked({ soId, picks, partyId = null, userId, at }) {
  checkPicks(picks)
  const batches = await readCollection('batches')
  const batchesById = new Map(batches.map((b) => [b.id, b]))
  const less = new Map()
  for (const p of picks) {
    if (!batchesById.has(p.batchId)) throw new ActionError('batchNotFound', 404)
    less.set(p.batchId, (less.get(p.batchId) ?? 0) + p.qty)
  }
  await updateCollection('batches', (rows) => rows.map((b) => (less.has(b.id) ? { ...b, qtyReserved: Math.max(0, (b.qtyReserved ?? 0) - less.get(b.id)) } : b)))
  await soMovements('reserve', -1, { soId, picks, partyId, userId, at, batchesById })
}

/**
 * Ship an SO's picks: qtyOnHand −= qty and qtyReserved −= qty per batch, one `sale` movement (−qty) each;
 * a batch left with nothing on hand becomes `sold-out` (decision 6.18).
 */
export async function shipSoStockLocked({ soId, picks, partyId = null, userId, at }) {
  checkPicks(picks)
  const batches = await readCollection('batches')
  const batchesById = new Map(batches.map((b) => [b.id, b]))
  const out = new Map()
  for (const p of picks) out.set(p.batchId, (out.get(p.batchId) ?? 0) + p.qty)
  for (const [id, qty] of out) {
    const b = batchesById.get(id)
    if (!b) throw new ActionError('batchNotFound', 404)
    if (qty > b.qtyOnHand) throw new ActionError('notEnough', 409)
  }
  await updateCollection('batches', (rows) => rows.map((b) => {
    if (!out.has(b.id)) return b
    const left = b.qtyOnHand - out.get(b.id)
    return { ...b, qtyOnHand: left, qtyReserved: Math.max(0, (b.qtyReserved ?? 0) - out.get(b.id)), status: left === 0 ? 'sold-out' : b.status }
  }))
  await soMovements('sale', -1, { soId, picks, partyId, userId, at, batchesById })
}
