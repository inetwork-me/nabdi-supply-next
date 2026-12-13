import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { poActor, submitDraft } from '../_decide'

/**
 * POST /api/actions/purchase-orders/submit { poId } → { ok, id, status, approver } (resubmit a draft; not designed).
 * status: 'pending-approval' (approver = the step-1 approver) or 'approved' when under the auto-approve rule.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const actor = await poActor()
  const po = await submitDraft(body.poId, actor.user?.id)
  const pending = (po.approvals ?? []).find((a) => a.decision === 'pending')
  const u = pending && actor.users.find((x) => x.id === pending.userId)
  return ok({ id: po.id, status: po.status, approver: u ? { name: u.name } : null })
})
