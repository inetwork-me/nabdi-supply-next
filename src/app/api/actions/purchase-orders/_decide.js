import 'server-only'
import { readCollection, updateCollection, withStoreLock } from '@/lib/server/store'
import { ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { getActor } from '@/lib/server/purchase-orders'
import { advancePoLocked } from '@/lib/server/procurement'
import { reopenRfq, rfqToReopen } from '@/lib/domain/purchase-orders'

/** The acting user for a PO action: role check via actionSession, then the dev-only act-as override (getActor). */
export async function poActor() {
  const session = await actionSession('purchase-orders')
  return getActor({ session })
}

const checkId = (poId) => {
  if (typeof poId !== 'string' || !poId) throw new ActionError('invalidBody')
}

async function findPo(poId) {
  const po = (await readCollection('purchaseOrders')).find((p) => p.id === poId)
  if (!po) throw new ActionError('poNotFound', 404)
  return po
}

/**
 * Approve or send back a PO for the acting user, inside one store lock (check, then write):
 * - unknown PO → 404 poNotFound;
 * - not pending-approval, or this user already approved it (a second click / parallel request) → 409 poTransition;
 * - no pending approval for this user → 403 notYourApproval;
 * - else advancePoLocked(poId, 'approve' | 'reject') (two-step rule lives there).
 */
export function decide(poId, event, userId) {
  checkId(poId)
  return withStoreLock(async () => {
    const po = await findPo(poId)
    const list = po.approvals ?? []
    if (po.status !== 'pending-approval') throw new ActionError('poTransition', 409)
    if (!list.some((a) => a.userId === userId && a.decision === 'pending')) {
      // Already approved by this user (double click / parallel request) → conflict; never asked → not theirs.
      if (list.some((a) => a.userId === userId && a.decision === 'approved')) throw new ActionError('poTransition', 409)
      throw new ActionError('notYourApproval', 403)
    }
    return advancePoLocked(poId, event, { userId })
  })
}

/** Resubmit a draft (e.g. after a send-back): advancePoLocked(submit) → a fresh approval round, or auto-approved. */
export function submitDraft(poId, userId) {
  checkId(poId)
  return withStoreLock(async () => {
    const po = await findPo(poId)
    if (po.status !== 'draft') throw new ActionError('poTransition', 409)
    return advancePoLocked(poId, 'submit', { userId })
  })
}

/**
 * Cancel a draft PO. In the same lock, the RFQ whose award produced it reopens (status offers-in, award fields
 * cleared, its offers back to received) so Compare can award it again. Returns { po, reopenedRfqId }.
 */
export function cancelDraft(poId, userId) {
  checkId(poId)
  return withStoreLock(async () => {
    const po = await findPo(poId)
    if (po.status !== 'draft') throw new ActionError('poTransition', 409)
    const updated = await advancePoLocked(poId, 'cancel', { userId })
    const rfq = rfqToReopen(await readCollection('rfqs'), poId)
    if (rfq) {
      const offers = await readCollection('rfqOffers')
      const next = reopenRfq(rfq, offers)
      await updateCollection('rfqs', (rows) => rows.map((r) => (r.id === rfq.id ? next.rfq : r)))
      await updateCollection('rfqOffers', (rows) => rows.map((o) => (o.rfqId === rfq.id ? (next.offers.find((x) => x.id === o.id) ?? o) : o)))
    }
    return { po: updated, reopenedRfqId: rfq?.id ?? null }
  })
}
