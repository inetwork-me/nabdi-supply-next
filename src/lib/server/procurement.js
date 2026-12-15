import 'server-only'
import { readCollection, updateCollection, withStoreLock } from './store'
import { ActionError } from './http'
import { notifyLocked } from './notifications-core'
import { nextDocNo } from '@/lib/domain/ids'
import { next as nextPoStatus, poTotalWithVat, applyApproval, applyRejection } from '@/lib/domain/po-status'
import { toHijri } from '@/lib/dates'
import { nextStamp } from '@/lib/domain/clock'

/**
 * Shared purchasing writes (Wave 3: RFQ, Compare, Purchase orders, Receiving; the assistant's reorder later).
 * Functions ending in `Locked` must run inside withStoreLock (they re-read, check and write without taking the lock);
 * the plain versions take the lock themselves. Money in halalas; business time from settings.today.
 */

const liveRiyadh = () =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }).format(new Date())

/**
 * Business "now" for a write: the next stamp of the demo clock (domain/clock.js). Live Riyadh time when it is later,
 * else one minute after the last stamp, and saved as settings.clockAt: what is written last is always the newest.
 * Only for writes; a caller that needs just the date uses businessToday().
 */
export async function businessNow() {
  let out
  await updateCollection('settings', (s) => {
    const at = nextStamp(s, liveRiyadh())
    const settings = { ...s, clockAt: at }
    out = { today: s.today, at, thresholds: s.thresholds ?? {}, settings }
    return settings
  })
  return out
}

/** The business date (and thresholds) without moving the clock. */
export async function businessToday() {
  const settings = await readCollection('settings')
  return { today: settings.today, thresholds: settings.thresholds ?? {} }
}

/**
 * Next document number in a collection, e.g. allocateDocNoLocked('purchaseOrders', 'PO') → "PO-1448-127".
 * Width comes from existing ids with the same prefix and year (ids.js). Inside withStoreLock only.
 */
export async function allocateDocNoLocked(collection, prefix, { today } = {}) {
  const rows = await readCollection(collection)
  const t = today ?? (await businessToday()).today
  const ids = (Array.isArray(rows) ? rows : []).map((r) => r.id).filter((id) => String(id).startsWith(`${prefix}-`))
  return nextDocNo(ids, prefix, toHijri(t).year)
}

const isQty = (q) => typeof q === 'number' && Number.isInteger(q) && q >= 1 && q <= 1_000_000
const isMoney = (v) => typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 100_000_000

/**
 * Create a PO and submit it: auto-approved (status `approved`, approval by "auto") when its total incl. VAT is under
 * thresholds.autoApprovePoUnderHalalas, else `pending-approval`. lines: [{ productId, qty, priceHalalas, batchNo?, expiry? }].
 * Returns the stored PO. Used by Compare's award (source 'rfq') and later by the marketplace checkout (source 'market').
 */
export async function createPurchaseOrderLocked({ providerId, rfqId = null, offerId = null, branchId, title, lines, source = 'rfq', paymentTerms = null, expectedAt = null, deliverTo = null, note = null, userId }) {
  const { today, at, thresholds } = await businessNow()
  const [providers, products, org] = await Promise.all([readCollection('providers'), readCollection('products'), readCollection('org')])
  if (!providers.some((p) => p.id === providerId)) throw new ActionError('providerNotFound', 404)
  if (!(org.branches ?? []).some((b) => b.id === branchId)) throw new ActionError('branchNotFound', 404)
  if (!Array.isArray(lines) || lines.length === 0) throw new ActionError('linesRequired')
  for (const l of lines) {
    if (!products.some((p) => p.id === l.productId)) throw new ActionError('productNotFound', 404)
    if (!isQty(l.qty)) throw new ActionError('qtyInvalid')
    if (!isMoney(l.priceHalalas)) throw new ActionError('priceInvalid')
  }
  const id = await allocateDocNoLocked('purchaseOrders', 'PO', { today })
  const draft = {
    id, providerId, rfqId, offerId, branchId, title: title ?? null,
    lines: lines.map((l) => ({ productId: l.productId, qty: l.qty, priceHalalas: l.priceHalalas, batchNo: l.batchNo ?? null, expiry: l.expiry ?? null, ...(l.offerId ? { offerId: l.offerId } : {}) })),
    status: 'draft', source, paymentTerms, approvals: [], createdBy: userId, createdAt: at,
    expectedAt, shippedAt: null, deliveredAt: null, invoiceId: null, trackingNo: null, receiptIds: [],
    history: [{ status: 'draft', at, byUserId: userId }], note, deliverTo,
  }
  const status = nextPoStatus(draft, 'submit', { thresholds })
  const po = {
    ...draft,
    status,
    approvals: status === 'approved' ? [{ userId: null, at, decision: 'auto-approved' }] : firstStep(thresholds, userId),
    history: [...draft.history, { status, at, byUserId: status === 'approved' ? null : userId }],
    totalHalalas: poTotalWithVat(draft),
  }
  await updateCollection('purchaseOrders', (rows) => [...rows, po])
  return po
}

/**
 * The pending approval a PO gets when it waits for approval: step 1 by settings.thresholds.approverUserId.
 * Separation of duties (lead decision, user OK 2026-12-14): whoever created the PO (awarded the RFQ, ordered from the
 * market) never approves it. When the creator is the step-1 approver, the PO goes straight to the second approver
 * (step 2, no limit), marked reason 'ownOrder'.
 */
function firstStep(thresholds, createdBy) {
  const first = thresholds.approverUserId
  const second = thresholds.secondApproverUserId
  if (first && createdBy && first === createdBy && second && second !== createdBy) {
    return [{ userId: second, at: null, decision: 'pending', step: 2, reason: 'ownOrder' }]
  }
  return first ? [{ userId: first, at: null, decision: 'pending', step: 1 }] : []
}

export function createPurchaseOrder(args) {
  return withStoreLock(() => createPurchaseOrderLocked(args))
}

const STAMP = { ship: 'shippedAt', deliver: 'deliveredAt', close: 'closedAt', cancel: 'cancelledAt', decline: 'cancelledAt' }

/**
 * Move a PO by an event (approve, reject, accept, decline, prepare, ship, deliver, close, cancel; see po-status.js).
 * approve follows the two-step rule (applyApproval): over the approver's role limit (roles[].poLimitHalalas) it stays
 * pending-approval with a pending step-2 entry for settings.thresholds.secondApproverUserId; reject → draft (applyRejection).
 * Appends history; ship/deliver/close/cancel stamp their time.
 * patch: extra fields to set in the same write (e.g. { receiptIds, trackingNo }). Illegal move → 409 'poTransition'.
 */
export async function advancePoLocked(poId, event, { userId, patch = {}, note } = {}) {
  const { at, thresholds } = await businessNow()
  const pos = await readCollection('purchaseOrders')
  const po = pos.find((p) => p.id === poId)
  if (!po) throw new ActionError('poNotFound', 404)
  // Separation of duties: the PO's creator can't approve it (send back stays allowed).
  if (event === 'approve' && userId && userId === po.createdBy) throw new ActionError('ownOrder', 403)
  let status
  let approvalsPatch = null
  try {
    if (event === 'approve') {
      // Two-step rule: the approver's role limit; the second approver comes from settings.
      const [users, roles] = await Promise.all([readCollection('users'), readCollection('roles')])
      const role = roles.find((r) => r.id === users.find((u) => u.id === userId)?.roleId)
      const isSecond = (po.approvals ?? []).some((a) => a.userId === userId && a.decision === 'pending' && a.step === 2)
      const r = applyApproval(po, userId, { limitHalalas: isSecond ? null : (role?.poLimitHalalas ?? null), secondApproverId: thresholds.secondApproverUserId ?? null, at })
      status = r.status
      approvalsPatch = r.approvals
    } else if (event === 'reject') {
      const r = applyRejection(po, userId, { at, note })
      status = r.status
      approvalsPatch = r.approvals
    } else {
      status = nextPoStatus(po, event, { thresholds })
      // A (re)submitted PO that needs approval starts a fresh approval round with the step-1 approver (history keeps the old round).
      if (event === 'submit' && status === 'pending-approval') approvalsPatch = firstStep(thresholds, po.createdBy)
    }
  } catch {
    throw new ActionError('poTransition', 409)
  }
  let updated
  await updateCollection('purchaseOrders', (rows) => rows.map((p) => {
    if (p.id !== poId) return p
    updated = {
      ...p, ...patch, status,
      history: [...(p.history ?? []), { status, at, byUserId: userId ?? null, ...(note ? { note } : {}) }],
      ...(approvalsPatch ? { approvals: approvalsPatch } : {}),
      ...(STAMP[event] && patch[STAMP[event]] == null ? { [STAMP[event]]: at } : {}), // a patch may carry the real time (e.g. a back-dated receipt)
    }
    return updated
  }))
  // The provider shipped (decision 64): in-app row, plus the channels the settings allow.
  if (status === 'shipped' && po.status !== 'shipped') {
    await notifyLocked({
      kind: 'po-shipped', ref: { type: 'purchaseOrder', id: poId }, at, branchId: po.branchId ?? null, dedupeKey: `po-shipped:${poId}`,
      params: { providerId: po.providerId, branchId: po.branchId ?? null, lineCount: (po.lines ?? []).length, expectedAt: updated.expectedAt ?? null },
    })
  }
  // A cancelled market order gives its quantities back to the providers' market offers (lines[].offerId).
  if (event === 'cancel' && po.source === 'market') {
    const back = new Map()
    for (const l of po.lines ?? []) if (l.offerId) back.set(l.offerId, (back.get(l.offerId) ?? 0) + l.qty)
    if (back.size) await updateCollection('marketOffers', (rows) => rows.map((o) => (back.has(o.id) ? { ...o, available: (o.available ?? 0) + back.get(o.id) } : o)))
  }
  return updated
}

export function advancePo(poId, event, opts) {
  return withStoreLock(() => advancePoLocked(poId, event, opts))
}
