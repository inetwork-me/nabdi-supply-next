import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { closeRfq } from '@/lib/server/rfq'

/** POST /api/actions/rfq/close { id } → { ok, id } (RFQ detail «أغلق الطلب»; confirm dialog not designed). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('rfq')
  return ok(await closeRfq({ id: String(body.id ?? ''), userId: user?.id ?? null }))
})
