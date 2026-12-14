import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, resendInviteLocked } from '@/lib/server/settings'

/** POST /api/actions/settings/resend-invite (`_proposed`) { userId, channels? } → { ok, user, sentVia }. 404 userNotFound · 409 notInvited / notSent. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  await adminSession()
  const res = await withStoreLock(() => resendInviteLocked({ userId: body.userId, channels: body.channels }))
  return ok(res)
})
