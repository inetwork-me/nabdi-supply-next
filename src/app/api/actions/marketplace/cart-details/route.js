import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { setCartDetailsLocked } from '@/lib/server/market-core'

/**
 * POST /api/actions/marketplace/cart-details { deliveryBranchId?, deliverBy?, paymentMethod?, note? }
 * Keeps the checkout fields between visits (each optional; only the keys sent change). → { ok }.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user, org } = await actionSession('marketplace')
  const patch = {}
  if ('deliveryBranchId' in body) {
    const id = body.deliveryBranchId == null ? null : String(body.deliveryBranchId)
    if (id && !(org.branches ?? []).some((b) => b.id === id)) return ok({ ignored: true })
    patch.deliveryBranchId = id
  }
  if ('deliverBy' in body) patch.deliverBy = body.deliverBy == null ? null : String(body.deliverBy)
  if ('paymentMethod' in body) patch.paymentMethod = body.paymentMethod == null ? null : String(body.paymentMethod)
  if ('note' in body) patch.note = body.note == null ? null : String(body.note)
  await withStoreLock(() => setCartDetailsLocked({ ...patch, userId: user?.id }))
  return ok()
})
