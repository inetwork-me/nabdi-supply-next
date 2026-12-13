import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { createReturn } from '@/lib/server/receiving'

/** POST /api/actions/receiving/return (Receiving & returns; see createReturn in src/lib/server/receiving.js). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('receiving')
  return ok(await createReturn(body, user?.id ?? null))
})
