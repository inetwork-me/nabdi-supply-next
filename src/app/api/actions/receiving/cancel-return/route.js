import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { cancelReturn } from '@/lib/server/receiving'

/** POST /api/actions/receiving/cancel-return { returnId } (Returns row ⋯ › Cancel; see cancelReturn). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('receiving')
  return ok(await cancelReturn(body, user?.id ?? null))
})
