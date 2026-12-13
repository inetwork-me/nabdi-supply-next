import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { dismissRecommendation } from '@/lib/server/assistant'

/** POST { id, reason } → reason = a designed reason key (otherPlan, priceWrong, qtyWrong, notSelling) or free text. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('assistant')
  return ok(await dismissRecommendation({ id: body.id, reason: body.reason, userId: user?.id ?? null }))
})
