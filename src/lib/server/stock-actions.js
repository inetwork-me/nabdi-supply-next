import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { nextDocNo } from '@/lib/domain/ids'
import { toHijri } from '@/lib/dates'

/**
 * Shared stock writes (Stock module, Smart assistant, later Receiving). Each one keeps the batch, a stockDocs record and
 * a movements row consistent. Callers pass the session user id. All quantities are whole units; money is halalas.
 */

const BATCH_NO = /^B-\d{4}-\d{4}$/

async function nowIso() {
  const settings = await readCollection('settings')
  // Business "now": the app's today at the current Riyadh wall-clock time (fixture date, live time).
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Riyadh' }).format(new Date())
  return { today: settings.today, at: `${settings.today}T${time}:00+03:00` }
}

async function nextMovementId() {
  const rows = await readCollection('movements')
  const max = rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, '')) || 0), 0)
  return `mv-${String(max + 1).padStart(4, '0')}`
}

/**
 * Write off `qty` of a batch (default: all on hand). Reason {ar,en}. Returns { docId, lossHalalas, batch }.
 * Rules: qty integer 1..(on hand − reserved); the batch ends `written-off` when nothing is left, else keeps its status.
 */
export async function writeOffBatch({ batchId, qty, reason, userId }) {
  const { today, at } = await nowIso()
  const batches = await readCollection('batches')
  const batch = batches.find((b) => b.id === batchId)
  if (!batch) throw new ActionError('batchNotFound', 404)
  if (batch.status === 'written-off' || batch.qtyOnHand <= 0) throw new ActionError('batchEmpty')
  const max = batch.qtyOnHand - (batch.qtyReserved ?? 0)
  const q = qty == null ? max : Number(qty)
  if (!Number.isInteger(q) || q < 1) throw new ActionError('qtyInvalid')
  if (q > max) throw new ActionError('qtyTooHigh')

  const year = toHijri(today).year
  const docs = await readCollection('stockDocs')
  const docId = nextDocNo(docs.filter((d) => d.type === 'write-off').map((d) => d.id), 'WO', year)
  await updateCollection('stockDocs', (rows) => [...rows, { id: docId, type: 'write-off', branchId: batch.branchId, at, byUserId: userId, reason, lines: [{ productId: batch.productId, batchId, qty: q }] }])

  let updated
  await updateCollection('batches', (rows) => rows.map((b) => {
    if (b.id !== batchId) return b
    const left = b.qtyOnHand - q
    updated = { ...b, qtyOnHand: left, status: left === 0 ? 'written-off' : b.status }
    return updated
  }))
  const id = await nextMovementId()
  await updateCollection('movements', (rows) => [...rows, { id, at, type: 'write-off', productId: batch.productId, batchId, branchId: batch.branchId, qty: -q, ref: { type: 'stockDoc', id: docId }, partyId: null, byUserId: userId }])
  return { docId, lossHalalas: q * batch.costHalalas, batch: updated }
}

/**
 * Add a batch received by hand (Stock › Add batch). Returns the new batch. Rules: unique batch number (B-YYMM-NNNN),
 * known product and branch, qty integer ≥ 1, cost and price integer halalas > 0, expiry ISO after today (or null for no-expiry items).
 * Records a `manual` stockDoc and a `receive` movement.
 */
export async function addBatch({ batchId, productId, branchId, qty, costHalalas, priceHalalas, expiry, userId }) {
  const { today, at } = await nowIso()
  if (!BATCH_NO.test(String(batchId ?? ''))) throw new ActionError('batchNoInvalid')
  const [batches, products, org] = await Promise.all([readCollection('batches'), readCollection('products'), readCollection('org')])
  if (batches.some((b) => b.id === batchId)) throw new ActionError('batchExists', 409)
  if (!products.some((p) => p.id === productId)) throw new ActionError('productNotFound', 404)
  if (!(org.branches ?? []).some((b) => b.id === branchId)) throw new ActionError('branchNotFound', 404)
  const q = Number(qty)
  if (!Number.isInteger(q) || q < 1) throw new ActionError('qtyInvalid')
  for (const v of [costHalalas, priceHalalas]) if (!Number.isInteger(v) || v <= 0) throw new ActionError('priceInvalid')
  if (expiry != null && (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || expiry <= today)) throw new ActionError('expiryInvalid')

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
