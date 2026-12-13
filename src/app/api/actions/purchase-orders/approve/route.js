import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { getActor } from '@/lib/server/purchase-orders'
import { decide } from '../_decide'

/**
 * POST /api/actions/purchase-orders/approve { poId } → { ok, id, status, needsSecond, secondApprover }.
 * Over the approver's limit the PO stays pending-approval with a step-2 entry for the finance manager (needsSecond).
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const actor = await getActor()
  const po = await decide(body.poId, 'approve', actor.user?.id)
  const second = (po.approvals ?? []).find((a) => a.step === 2 && a.decision === 'pending')
  const u = second && actor.users.find((x) => x.id === second.userId)
  return ok({ id: po.id, status: po.status, needsSecond: po.status === 'pending-approval', secondApprover: u ? { name: u.name, title: u.title } : null })
})
