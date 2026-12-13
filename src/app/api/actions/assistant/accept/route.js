import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { acceptRecommendation } from '@/lib/server/assistant'

/** POST { id } → { ok, recommendation, result } (see acceptRecommendation for what each type does). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('assistant')
  return ok(await acceptRecommendation({ id: body.id, userId: user?.id ?? null }))
})
