import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { setPreferredLocked } from '@/lib/server/providers-core'

/** POST /api/actions/providers/preferred { providerId, preferred } → { ok, provider:{id, status} } (404 providerNotFound). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('providers')
  if (typeof body.providerId !== 'string') throw new ActionError('providerNotFound', 404)
  if (typeof body.preferred !== 'boolean') throw new ActionError('invalidBody')
  const { provider } = await withStoreLock(() => setPreferredLocked(body.providerId, body.preferred, { userId: user.id }))
  return ok({ provider: { id: provider.id, status: provider.status } })
})
