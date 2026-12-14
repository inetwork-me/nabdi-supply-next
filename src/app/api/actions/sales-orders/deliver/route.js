import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { deliverSoLocked } from '@/lib/server/sales-orders-core'

/** POST /api/actions/sales-orders/deliver { id } → { ok, id, status } (shipped → delivered, by the seller; invoice is Wave 5). Not designed. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('sales-orders')
  const { so } = await withStoreLock(() => deliverSoLocked(body.id, { userId: user.id }))
  return ok({ id: so.id, status: so.status })
})
