import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { collectReturn } from '@/lib/server/receiving'

/**
 * POST /api/actions/receiving/collect-return { returnId } — DEV ONLY: stands in for the provider collecting a held
 * return until the provider side exists (see collectReturn). Refused in production.
 */
export const POST = action(async (request) => {
  await connection()
  if (process.env.NODE_ENV === 'production') throw new ActionError('notAllowed', 403)
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('receiving')
  return ok(await collectReturn(body, user?.id ?? null))
})
