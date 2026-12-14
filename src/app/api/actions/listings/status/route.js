import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { setListingStatusLocked } from '@/lib/server/listings-core'

/**
 * POST /api/actions/listings/status { id, status } → { ok, id, status, qty }
 *   'paused'  Pause dialog (reason user) · 'active' resume a paused listing or publish a draft (closes its assistant
 *   card) · 'ended' remove a listing / delete a draft (reason removed). Not designed except Pause (map §3.9).
 */
const REASON = { paused: 'user', ended: 'removed', active: null }

export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  if (typeof body.id !== 'string' || !(body.status in REASON)) throw new ActionError('invalidBody')
  const { user } = await actionSession('listings')
  const { listing } = await withStoreLock(() => setListingStatusLocked(body.id, body.status, { reason: REASON[body.status], userId: user?.id ?? null }))
  return ok({ id: listing.id, status: listing.status, qty: listing.qtyListed })
})
