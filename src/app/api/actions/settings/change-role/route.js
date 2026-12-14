import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, changeRoleLocked } from '@/lib/server/settings'

/** POST /api/actions/settings/change-role (`_proposed`) { userId, roleId } → { ok, user }. 404 userNotFound / roleNotFound · 403 notAllowed (own role). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await adminSession()
  const res = await withStoreLock(() => changeRoleLocked({ userId: body.userId, roleId: body.roleId }, { userId: user.id }))
  return ok(res)
})
