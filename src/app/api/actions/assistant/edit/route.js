import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { editRecommendation } from '@/lib/server/assistant'

/** POST { id, qty?, priceHalalas?, discountPct? } → validated against the card's bounds, accepted as `edited`. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('assistant')
  const { id, qty, priceHalalas, discountPct } = body
  return ok(await editRecommendation({ id, qty, priceHalalas, discountPct, userId: user?.id ?? null }))
})
