import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { cancelDraft, poActor } from '../_decide'

/** POST /api/actions/purchase-orders/cancel { poId } → { ok, id, status: 'cancelled', reopenedRfqId } (draft only; not designed). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const actor = await poActor()
  const { po, reopenedRfqId } = await cancelDraft(body.poId, actor.user?.id)
  return ok({ id: po.id, status: po.status, reopenedRfqId })
})
