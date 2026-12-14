import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { readCollection, withStoreLock } from '@/lib/server/store'
import { rateOrderLocked } from '@/lib/server/providers-core'

/**
 * POST /api/actions/providers/rate { poId, providerId?, scores:{onTime,quality,prices,response}, note?, public }
 * → { ok, rating, provider:{rating, ratingsCount, criteria} }. 404 poNotFound · 409 poNotDelivered / alreadyRated ·
 * 400 scoresInvalid / notYourProvider · 403 notAllowed.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('providers')
  if (typeof body.poId !== 'string') throw new ActionError('poNotFound', 404)
  if (body.note != null && typeof body.note !== 'string') throw new ActionError('invalidBody')
  const res = await withStoreLock(async () => {
    if (body.providerId != null) {
      const po = (await readCollection('purchaseOrders')).find((p) => p.id === body.poId)
      if (po && po.providerId !== body.providerId) throw new ActionError('notYourProvider')
    }
    return rateOrderLocked({ poId: body.poId, scores: body.scores, note: body.note ?? null, isPublic: body.public !== false, userId: user.id })
  })
  return ok(res)
})
