import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { checkoutLocked } from '@/lib/server/market-core'

/**
 * POST /api/actions/marketplace/checkout { branchId, deliverBy, paymentMethod, note }
 * One market PO per provider through the shared checkoutLocked (all-or-nothing): 409 cartChanged / deliverByTooEarly /
 * overLimit / cartEmpty. → { ok, poIds, statuses }; the client goes to /marketplace/placed?pos=….
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('marketplace')
  const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim() : null
  const result = await withStoreLock(() =>
    checkoutLocked({
      branchId: String(body.branchId ?? ''), deliverBy: String(body.deliverBy ?? ''), paymentMethod: String(body.paymentMethod ?? ''),
      note, userId: user?.id,
    }),
  )
  return ok(result)
})
