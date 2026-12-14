import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { businessNow } from './procurement'
import { reserveForSoLocked, releaseSoReservationLocked, shipSoStockLocked, isRealIsoDate } from './stock-actions'
import { reconcileListingsLocked } from './listings-core'
import { sendToPartyLocked } from './outbound'
import { assertBranchAccess } from './access'
import { issueSalesInvoiceLocked } from './invoices-core'
import { nextSo } from '@/lib/domain/po-status'
import { HOLDING } from '@/lib/domain/listings'
import { planSoPicks, picksOf, nextShipmentNo as nextShipmentNoOf } from '@/lib/domain/sales-orders'

/**
 * Shared sales-order writes (Sales orders module; Dashboard and Listings read the results). Lead-owned.
 * Every `…Locked` function runs inside withStoreLock (all-or-nothing). Rules (DATA_MODEL decision 49):
 *  - accept reserves FEFO→FIFO picks (planSoPicks), takes the units off the line's listing (qtyListed −, soldQty +);
 *  - decline (new only) frees nothing; cancel (accepted / preparing) releases the picks and gives listing holds back;
 *  - ship takes the picks out of stock (`sale` movements) and sends the shipment number (never app-only);
 *  - deliver is marked by the seller in v1; the invoice is Wave 5.
 * Errors: 404 soNotFound, 409 soTransition, 409 notEnough.
 */

const STAMP = { accept: 'acceptedAt', decline: 'declinedAt', prepare: null, ship: 'shippedAt', deliver: 'deliveredAt', cancel: 'cancelledAt' }
export const SHIP_METHODS = ['own-driver', 'courier', 'pickup']
const DEFAULT_CHANNELS = ['whatsapp', 'sms', 'email']

/** The SO, after checking the acting user works in its branch (403 'notAllowed'; decision 52). */
async function loadSo(soId, userId = null) {
  if (typeof soId !== 'string' || !soId) throw new ActionError('soNotFound', 404)
  const so = (await readCollection('salesOrders')).find((s) => s.id === soId)
  if (!so) throw new ActionError('soNotFound', 404)
  await assertBranchAccess(userId, so.branchId)
  return so
}

/** Status move with the SO state machine (nextSo), its time stamp, a history entry and an optional patch. */
export async function advanceSoLocked(soId, event, { userId, patch = {}, note } = {}) {
  const { at } = await businessNow()
  const so = await loadSo(soId, userId)
  let status
  try {
    status = nextSo(so, event)
  } catch {
    throw new ActionError('soTransition', 409)
  }
  let updated
  await updateCollection('salesOrders', (rows) => rows.map((s) => {
    if (s.id !== soId) return s
    updated = {
      ...s, ...patch, status,
      ...(STAMP[event] && patch[STAMP[event]] == null ? { [STAMP[event]]: at } : {}),
      history: [...(s.history ?? []), { status, at, byUserId: userId ?? null, ...(note ? { note } : {}) }],
    }
    return updated
  }))
  return { so: updated }
}

/** Mocked message to the buyer; returns the notice record stored on the SO. */
async function tellBuyer(so, event, { channels = DEFAULT_CHANNELS, params = {}, at }) {
  const { sentVia, skipped } = await sendToPartyLocked({ partyId: so.buyerProviderId, channels, template: `so.${event}`, params: { id: so.id, ...params }, ref: { type: 'salesOrder', id: so.id }, at })
  return { event, at, sentVia, skipped }
}

/** Accept a new order: plan, reserve, take the units off its listings, notify the buyer. */
export async function acceptSoLocked(soId, { userId, channels } = {}) {
  const { at, today } = await businessNow()
  const so = await loadSo(soId, userId)
  if (so.status !== 'new') throw new ActionError('soTransition', 409)
  const [batches, listings] = await Promise.all([readCollection('batches'), readCollection('listings')])
  const plan = planSoPicks(so, { batches, listings, today })
  if (plan.shortfall > 0) throw new ActionError('notEnough', 409)
  const picks = plan.lines.flatMap((l) => l.picks)
  await reserveForSoLocked({ soId, picks, partyId: so.buyerProviderId, userId, at })

  // Listings: the sold units leave the hold (never below 0); an emptied listing ends sold-out.
  const sold = new Map()
  plan.lines.forEach((l) => { if (l.listingId) sold.set(l.listingId, (sold.get(l.listingId) ?? 0) + so.lines[l.lineIndex].qty) })
  if (sold.size) {
    await updateCollection('listings', (rows) => rows.map((l) => {
      // An ended listing gave its hold back when it ended: its numbers stay as they were (qtyAtEnd).
      if (!sold.has(l.id) || !HOLDING.includes(l.status)) return l
      const qty = sold.get(l.id)
      const left = Math.max(0, (l.qtyListed ?? 0) - qty)
      return { ...l, qtyListed: left, soldQty: (l.soldQty ?? 0) + qty, lastEventAt: at, ...(left === 0 ? { status: 'ended', endReason: 'sold-out', endedAt: at, qtyAtEnd: (l.qtyListed ?? 0) + (l.soldQty ?? 0) } : {}) }
    }))
  }
  const lines = so.lines.map((line, i) => {
    const p = plan.lines[i]
    return { ...line, picks: p.picks, batchId: p.picks[0]?.batchId ?? line.batchId ?? null, listingId: line.listingId ?? p.listingId ?? null }
  })
  const notice = await tellBuyer(so, 'accepted', { channels, at })
  const res = await advanceSoLocked(soId, 'accept', { userId, patch: { lines, notices: [...(so.notices ?? []), notice] } })
  for (const productId of new Set(so.lines.map((l) => l.productId))) await reconcileListingsLocked({ productId, branchId: so.branchId })
  return res
}

/** Decline a new order (nothing was reserved). reason: free text or a reason key from the module. */
export async function declineSoLocked(soId, { reason = null, userId, channels } = {}) {
  const { at } = await businessNow()
  const so = await loadSo(soId, userId)
  if (so.status !== 'new') throw new ActionError('soTransition', 409)
  const notice = await tellBuyer(so, 'declined', { channels, params: { reason }, at })
  return advanceSoLocked(soId, 'decline', { userId, patch: { declineReason: reason, notices: [...(so.notices ?? []), notice] } })
}

/** Cancel an accepted / preparing order: release the reservation and give the listing holds back. */
export async function cancelSoLocked(soId, { reason = null, userId, channels } = {}) {
  const { at } = await businessNow()
  const so = await loadSo(soId, userId)
  if (!['accepted', 'preparing'].includes(so.status)) throw new ActionError('soTransition', 409)
  const picks = so.lines.flatMap(picksOf)
  if (picks.length) await releaseSoReservationLocked({ soId, picks, partyId: so.buyerProviderId, userId, at })
  const back = new Map()
  for (const l of so.lines) if (l.listingId) back.set(l.listingId, (back.get(l.listingId) ?? 0) + l.qty)
  if (back.size) {
    await updateCollection('listings', (rows) => rows.map((l) => {
      if (!back.has(l.id)) return l
      const qty = back.get(l.id)
      // An emptied listing that ended sold-out comes back paused, so the seller decides whether to show it again.
      const revive = l.status === 'ended' && l.endReason === 'sold-out'
      if (!HOLDING.includes(l.status) && !revive) return l
      return { ...l, qtyListed: (l.qtyListed ?? 0) + qty, soldQty: Math.max(0, (l.soldQty ?? 0) - qty), lastEventAt: at, ...(revive ? { status: 'paused', pauseReason: 'user', pausedAt: at, endReason: null, endedAt: null } : {}) }
    }))
  }
  const notice = await tellBuyer(so, 'cancelled', { channels, params: { reason }, at })
  const res = await advanceSoLocked(soId, 'cancel', { userId, patch: { cancelReason: reason, notices: [...(so.notices ?? []), notice] } })
  for (const productId of new Set(so.lines.map((l) => l.productId))) await reconcileListingsLocked({ productId, branchId: so.branchId })
  return res
}

/** Mark an accepted order as being prepared and/or ready to ship (readyAt, decision 6.10). No stock change. */
export async function markReadyLocked(soId, { userId, ready = true } = {}) {
  const { at } = await businessNow()
  const so = await loadSo(soId, userId)
  if (so.status === 'accepted') await advanceSoLocked(soId, 'prepare', { userId })
  else if (so.status !== 'preparing') throw new ActionError('soTransition', 409)
  let updated
  await updateCollection('salesOrders', (rows) => rows.map((s) => (s.id !== soId ? s : (updated = { ...s, readyAt: ready ? at : null }))))
  return { so: updated }
}

/** Default shipment number for the Ship sheet. */
export async function nextShipmentNo() {
  return nextShipmentNoOf(await readCollection('salesOrders'))
}

/**
 * Ship: (accepted → preparing first), stock out by the picks (`sale` movements), shipping details, and the shipment
 * number sent to the buyer on the chosen channels (at least one; never app-only).
 * body: {trackingNo, method, driverId?, carrier?, shippedOn, expectedAt, cartons?, note?, channels}
 */
export async function shipSoLocked(soId, { trackingNo, method, driverId = null, carrier = null, shippedOn, expectedAt, cartons = null, note = null, channels = DEFAULT_CHANNELS, userId } = {}) {
  const { at, today } = await businessNow()
  const so = await loadSo(soId, userId)
  if (!['accepted', 'preparing'].includes(so.status)) throw new ActionError('soTransition', 409)
  const text = (v, max) => typeof v === 'string' && v.trim() && v.trim().length <= max
  if (!text(trackingNo, 40)) throw new ActionError('trackingInvalid')
  if (!SHIP_METHODS.includes(method)) throw new ActionError('invalidBody')
  let driver = null
  if (method === 'own-driver') {
    const org = await readCollection('org')
    driver = (org.drivers ?? []).find((d) => d.id === driverId)
    if (!driver) throw new ActionError('driverNotFound', 404)
  }
  if (method === 'courier' && !text(carrier, 60)) throw new ActionError('invalidBody')
  if (!isRealIsoDate(shippedOn) || shippedOn > today) throw new ActionError('shipDateInvalid')
  if (!isRealIsoDate(expectedAt) || expectedAt < shippedOn) throw new ActionError('arrivesBeforeShip')
  if (cartons != null && !(Number.isInteger(cartons) && cartons >= 1 && cartons <= 999)) throw new ActionError('invalidBody')
  if (note != null && !(typeof note === 'string' && note.length <= 500)) throw new ActionError('invalidBody')
  const tn = trackingNo.trim().toLowerCase()
  if ((await readCollection('salesOrders')).some((x) => x.id !== soId && String(x.shipping?.trackingNo ?? '').trim().toLowerCase() === tn)) throw new ActionError('trackingTaken', 409)
  if (so.status === 'accepted') await advanceSoLocked(soId, 'prepare', { userId })
  const picks = so.lines.flatMap(picksOf)
  if (!picks.length) throw new ActionError('notEnough', 409)
  await shipSoStockLocked({ soId, picks, partyId: so.buyerProviderId, userId, at })
  const { sentVia, skipped } = await sendToPartyLocked({ partyId: so.buyerProviderId, channels, template: 'so.shipped', params: { id: so.id, trackingNo: trackingNo.trim(), expectedAt }, ref: { type: 'salesOrder', id: so.id }, at })
  // The shipment number must reach the buyer outside the app (never app-only): at least one channel went, or it's printed.
  if (!sentVia.printed && !sentVia.whatsapp && !sentVia.sms && !sentVia.email) throw new ActionError('notSent', 409)
  const shipping = {
    ...(so.shipping ?? {}), method, driverId: driver?.id ?? null, driver: driver ? driver.name : null, carrier: method === 'courier' ? carrier.trim() : null,
    trackingNo: trackingNo.trim(), shippedOn, expectedAt, cartons, note: note?.trim() || null,
  }
  const res = await advanceSoLocked(soId, 'ship', { userId, patch: { shipping, sentVia, notices: [...(so.notices ?? []), { event: 'shipped', at, sentVia, skipped }] } })
  for (const productId of new Set(so.lines.map((l) => l.productId))) await reconcileListingsLocked({ productId, branchId: so.branchId })
  return res
}

/** Delivered (marked by the seller in v1). No stock change; the tax invoice is issued now (decision 54). */
export async function deliverSoLocked(soId, { userId, deliveredAt = null } = {}) {
  const so = await loadSo(soId, userId)
  if (so.status !== 'shipped') throw new ActionError('soTransition', 409)
  await advanceSoLocked(soId, 'deliver', { userId, patch: deliveredAt ? { deliveredAt } : {} })
  const { invoice } = await issueSalesInvoiceLocked(soId)
  return { so: (await readCollection('salesOrders')).find((s) => s.id === soId), invoice }
}
