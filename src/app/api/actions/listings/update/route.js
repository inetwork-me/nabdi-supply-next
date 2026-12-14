import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { readCollection, withStoreLock } from '@/lib/server/store'
import { updateListingLocked } from '@/lib/server/listings-core'

/**
 * POST /api/actions/listings/update { id, qty, priceHalalas, minOrderQty, deliveryDays, batchIds? } → { ok, id, status }
 * (My listings › Edit sheet, map §3.7). Batches change only on drafts; qty 0 ends the listing (shared rule).
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('listings')
  if (typeof body.id !== 'string') throw new ActionError('invalidBody')
  const patch = { qty: body.qty, priceHalalas: body.priceHalalas, minOrderQty: body.minOrderQty, deliveryDays: body.deliveryDays }
  const { listing } = await withStoreLock(async () => {
    const cur = (await readCollection('listings')).find((l) => l.id === body.id)
    if (cur?.status === 'draft' && Array.isArray(body.batchIds)) patch.batchIds = body.batchIds
    return updateListingLocked(body.id, patch, { userId: user?.id ?? null })
  })
  return ok({ id: listing.id, status: listing.status })
})
