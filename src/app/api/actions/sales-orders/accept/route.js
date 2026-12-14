import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { acceptSoLocked } from '@/lib/server/sales-orders-core'

/** POST /api/actions/sales-orders/accept { id } → { ok, id, status } (reserve FEFO→FIFO picks; 409 notEnough / soTransition). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('sales-orders')
  const { so } = await withStoreLock(() => acceptSoLocked(body.id, { userId: user.id }))
  return ok({ id: so.id, status: so.status, dueAt: so.dueAt })
})
