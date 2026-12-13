import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { getSession } from '@/lib/server/session'
import { submitOffer } from '@/lib/server/rfq'

/** POST /api/actions/rfq/submit-offer { rfqId, offer:{ lines:[{productId,batchId,qty,priceHalalas}], deliveryDays, validUntil } } → { ok, id, total }. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await getSession()
  return ok(await submitOffer({ rfqId: String(body.rfqId ?? ''), offer: body.offer, userId: user?.id ?? null }))
})
