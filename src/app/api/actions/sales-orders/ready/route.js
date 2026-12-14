import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { markReadyLocked } from '@/lib/server/sales-orders-core'

/** POST /api/actions/sales-orders/ready { id } → { ok, id, status, readyAt } (accepted → preparing, readyAt; no stock change). Not designed. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('sales-orders')
  const { so } = await withStoreLock(() => markReadyLocked(body.id, { userId: user.id }))
  return ok({ id: so.id, status: so.status, readyAt: so.readyAt })
})
