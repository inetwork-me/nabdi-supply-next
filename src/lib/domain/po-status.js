/**
 * Purchase-order and sales-order state machines (statuses as in the Figma frames).
 * PO: draft → (pending-approval) → approved → accepted → preparing → shipped → delivered → closed; cancelled.
 * SO: new → accepted → preparing → shipped → delivered; declined; cancelled.
 */
import { linesTotal, withVat } from '@/lib/money'

export const PO_STATUSES = ['draft', 'pending-approval', 'approved', 'accepted', 'preparing', 'shipped', 'delivered', 'closed', 'cancelled']

/** Stepper steps (pending-approval sits on the "approved" step, still current; cancelled has no step). */
export const STEPS = ['draft', 'approved', 'accepted', 'preparing', 'shipped', 'delivered', 'closed']

/**
 * Allowed PO moves. Cancel is possible until the provider ships; nothing leaves closed or cancelled.
 * A draft leaves only by `submit` (→ pending-approval, or straight to approved when auto-approved) or `cancel`;
 * the draft → approved jump is internal to submit and not a move in this table, so `approve` on a draft throws.
 */
export const PO_TRANSITIONS = {
  draft: ['pending-approval', 'cancelled'],
  'pending-approval': ['approved', 'draft', 'cancelled'],
  approved: ['accepted', 'cancelled'],
  // Goods can arrive before the provider marks the PO shipped: receiving is the source of truth.
  accepted: ['preparing', 'delivered', 'cancelled'],
  preparing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['closed'],
  closed: [],
  cancelled: [],
}

/** PO events → target status (submit is resolved by the auto-approve rule). */
const PO_EVENTS = {
  approve: 'approved',
  reject: 'draft', // approver sends it back for changes
  accept: 'accepted', // provider accepts
  decline: 'cancelled', // provider declines
  prepare: 'preparing',
  ship: 'shipped',
  deliver: 'delivered', // goods received (GRN)
  close: 'closed', // invoice paid / nothing open
  cancel: 'cancelled',
}

/** True when the PO may move from `from` to `to` (see PO_TRANSITIONS). */
export function canTransition(from, to) {
  return (PO_TRANSITIONS[from] ?? []).includes(to)
}

/** PO total including VAT, in halalas: lines Σ round(qty × priceHalalas) + 15% VAT; falls back to po.total when there are no lines. */
export function poTotalWithVat(po) {
  if (Array.isArray(po?.lines) && po.lines.length) {
    return withVat(linesTotal(po.lines.map((l) => ({ qty: l.qty, unit: l.priceHalalas }))))
  }
  return po?.total ?? 0
}

/**
 * Rule: auto-approve when the PO total including VAT is strictly under thresholds.autoApprovePoUnderHalalas.
 * Exactly at the threshold is NOT under. No threshold (null/undefined/0) → never auto-approve.
 */
export function shouldAutoApprove(po, thresholds = {}) {
  const limit = thresholds?.autoApprovePoUnderHalalas
  if (!limit) return false
  // Marketplace orders skip the competitive RFQ, so they always get one human approval (DATA_MODEL §6, Wave 3).
  if (po?.source === 'market') return false
  return poTotalWithVat(po) < limit
}

/**
 * Next PO status for an event. submit (only from draft) → 'pending-approval', which is then approved internally
 * ('approved') when shouldAutoApprove. Other events: approve, reject, accept, decline, prepare, ship, deliver,
 * close, cancel. Throws on an unknown event or an illegal move (e.g. approve on a draft).
 */
export function next(po, event, { thresholds } = {}) {
  const from = po?.status
  if (event === 'submit') {
    if (from !== 'draft') throw new Error(`po: cannot submit from ${from}`)
    return shouldAutoApprove(po, thresholds) ? 'approved' : 'pending-approval'
  }
  const to = PO_EVENTS[event]
  if (!to) throw new Error(`po: unknown event ${event}`)
  if (!canTransition(from, to)) throw new Error(`po: cannot ${event} from ${from}`)
  return to
}

/**
 * Two-step approval (Wave 3 map §4). A user approves a PO waiting for approval:
 * - their pending entry (or a new one) becomes { decision: 'approved', at, step };
 * - if the PO total incl. VAT is ≥ that approver's limit (limitHalalas; null = no limit) and no step-2 entry exists,
 *   a pending step-2 entry for secondApproverId is added and the PO stays `pending-approval`;
 * - when no entry is pending any more, the status becomes `approved`.
 * The second approver is never limited. Throws when the PO isn't pending-approval or the user already approved.
 * Returns { approvals, status, needsSecond }.
 */
export function applyApproval(po, userId, { limitHalalas = null, secondApproverId = null, at = null } = {}) {
  if (po?.status !== 'pending-approval') throw new Error(`po: cannot approve from ${po?.status}`)
  const list = (po.approvals ?? []).map((a) => ({ ...a }))
  if (list.some((a) => a.userId === userId && a.decision === 'approved')) throw new Error('po: already approved by this user')
  const isSecond = list.some((a) => a.userId === userId && a.decision === 'pending' && a.step === 2)
  const step = isSecond ? 2 : 1
  const mine = list.find((a) => a.userId === userId && a.decision === 'pending')
  if (mine) Object.assign(mine, { decision: 'approved', at, step })
  else list.push({ userId, at, decision: 'approved', step })
  const total = poTotalWithVat(po)
  const hasSecond = list.some((a) => a.step === 2)
  let needsSecond = false
  if (step === 1 && !hasSecond && limitHalalas != null && total >= limitHalalas && secondApproverId && secondApproverId !== userId) {
    list.push({ userId: secondApproverId, at: null, decision: 'pending', step: 2 })
    needsSecond = true
  }
  const pending = list.some((a) => a.decision === 'pending')
  return { approvals: list, status: pending ? 'pending-approval' : 'approved', needsSecond }
}

/** Reject: every pending entry becomes rejected by this user's decision; the PO goes back to draft for changes. */
export function applyRejection(po, userId, { at = null, note = null } = {}) {
  if (po?.status !== 'pending-approval') throw new Error(`po: cannot reject from ${po?.status}`)
  const list = (po.approvals ?? []).filter((a) => a.decision !== 'pending')
  list.push({ userId, at, decision: 'rejected', ...(note ? { note } : {}) })
  return { approvals: list, status: 'draft' }
}

/** Stepper index for a PO status (pending-approval → index of 'approved'); -1 for cancelled or unknown. */
export function stepIndex(status) {
  return STEPS.indexOf(status === 'pending-approval' ? 'approved' : status)
}

// ── Sales orders ────────────────────────────────────────────────────────────

export const SO_STATUSES = ['new', 'accepted', 'preparing', 'shipped', 'delivered', 'declined', 'cancelled']
export const SO_STEPS = ['new', 'accepted', 'preparing', 'shipped', 'delivered']

/** Allowed SO moves: decline only while new; cancel after accepting and before shipping. */
export const SO_TRANSITIONS = {
  new: ['accepted', 'declined'],
  // Goods can arrive before the provider marks the PO shipped: receiving is the source of truth.
  accepted: ['preparing', 'delivered', 'cancelled'],
  preparing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  declined: [],
  cancelled: [],
}
const SO_EVENTS = { accept: 'accepted', decline: 'declined', prepare: 'preparing', ship: 'shipped', deliver: 'delivered', cancel: 'cancelled' }

/** True when the SO may move from `from` to `to` (see SO_TRANSITIONS). */
export function canTransitionSo(from, to) {
  return (SO_TRANSITIONS[from] ?? []).includes(to)
}

/** Next SO status for an event (accept, decline, prepare, ship, deliver, cancel); throws on an illegal move. */
export function nextSo(so, event) {
  const to = SO_EVENTS[event]
  if (!to) throw new Error(`so: unknown event ${event}`)
  if (!canTransitionSo(so?.status, to)) throw new Error(`so: cannot ${event} from ${so?.status}`)
  return to
}

/** Stepper index for an SO status; -1 for declined, cancelled or unknown. */
export function soStepIndex(status) {
  return SO_STEPS.indexOf(status)
}
