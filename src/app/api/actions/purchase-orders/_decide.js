import 'server-only'
import { readCollection, withStoreLock } from '@/lib/server/store'
import { ActionError } from '@/lib/server/http'
import { advancePoLocked } from '@/lib/server/procurement'

/**
 * Approve or send back a PO for the acting user, inside one store lock (check, then write):
 * - unknown PO → 404 poNotFound;
 * - not pending-approval, or this user already approved it (a second click / parallel request) → 409 poTransition;
 * - no pending approval for this user → 403 notYourApproval;
 * - else advancePoLocked(poId, 'approve' | 'reject') (two-step rule lives there).
 */
export function decide(poId, event, userId) {
  if (typeof poId !== 'string' || !poId) throw new ActionError('invalidBody')
  return withStoreLock(async () => {
    const pos = await readCollection('purchaseOrders')
    const po = pos.find((p) => p.id === poId)
    if (!po) throw new ActionError('poNotFound', 404)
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
