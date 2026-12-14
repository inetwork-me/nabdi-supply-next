import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { readCollection, withStoreLock } from '@/lib/server/store'
import { createListingLocked, setListingStatusLocked, updateListingLocked } from '@/lib/server/listings-core'

/**
 * POST /api/actions/listings/create
 *   { productId, branchId, batchIds[], qty, priceHalalas, minOrderQty, deliveryDays, publish, recommendationId? }
 *   → { ok, id, status } (My listings › New sheet, map §3.5).
 * publish → active, else a draft. When the values came from an open assistant card that already has a draft, that draft
 * is updated (and published) instead of creating a second listing (decision 33 / map §3.5 step 5).
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('listings')
  const userId = user?.id ?? null
  if (typeof body.productId !== 'string' || typeof body.branchId !== 'string') throw new ActionError('invalidBody')
  const publish = body.publish !== false
  const recommendationId = typeof body.recommendationId === 'string' ? body.recommendationId : null
  const fields = {
    batchIds: body.batchIds, qty: body.qty, priceHalalas: body.priceHalalas, minOrderQty: body.minOrderQty, deliveryDays: body.deliveryDays,
  }
  const { listing } = await withStoreLock(async () => {
    if (recommendationId) {
      const draft = (await readCollection('listings')).find((l) => l.recommendationId === recommendationId && l.status === 'draft' && l.productId === body.productId)
      if (draft) {
        const res = await updateListingLocked(draft.id, fields, { userId })
        return publish ? setListingStatusLocked(draft.id, 'active', { userId }) : res
      }
    }
    return createListingLocked({ productId: body.productId, branchId: body.branchId, ...fields, publish, recommendationId, userId })
  })
  return ok({ id: listing.id, status: listing.status, qty: listing.qtyListed })
})
