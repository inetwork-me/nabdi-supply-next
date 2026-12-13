import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { decide, poActor } from '../_decide'

/** POST /api/actions/purchase-orders/reject { poId } → { ok, id, status: 'draft' } (send back for changes; not designed). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const actor = await poActor()
  const po = await decide(body.poId, 'reject', actor.user?.id)
  return ok({ id: po.id, status: po.status })
})
