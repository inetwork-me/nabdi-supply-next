import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { saveTourProgressLocked } from '@/lib/server/tours'

/**
 * POST /api/actions/tours/progress { tourId, event: 'start'|'step'|'done'|'exit'|'dismissIntro', step? } → { ok, progress }.
 * Saves the signed-in user's guided-tour progress (users[].tourProgress). Tours live under Help (always on).
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const session = await actionSession('help')
  const progress = await withStoreLock(() => saveTourProgressLocked({ session, tourId: body.tourId, event: body.event, step: body.step }))
  return ok({ progress })
})
