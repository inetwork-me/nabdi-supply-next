import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { awardOffer } from '@/lib/server/compare'

/** POST /api/actions/compare/award { rfqId, offerId, notifyOthers } → { ok, poId, status, created } (Award dialog). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('compare')
  return ok(await awardOffer({ rfqId: String(body.rfqId ?? ''), offerId: String(body.offerId ?? ''), notifyOthers: body.notifyOthers !== false, userId: user?.id ?? null }))
})
