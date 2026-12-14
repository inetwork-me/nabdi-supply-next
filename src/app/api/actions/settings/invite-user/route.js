import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, inviteUserLocked } from '@/lib/server/settings'

/**
 * POST /api/actions/settings/invite-user { name, mobile, email, branchId | 'all', roleId, channels:['whatsapp'|'sms'|'email'] }
 * → { ok, user, sentVia }. Never app-only. 400 nameInvalid / mobileInvalid / emailInvalid / channelsInvalid ·
 * 404 branchNotFound / roleNotFound · 409 userExists / notSent · 403 adminOnly.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await adminSession()
  const res = await withStoreLock(() => inviteUserLocked(body, { userId: user.id }))
  return ok({ user: res.user, sentVia: res.sentVia, skipped: res.skipped })
})
