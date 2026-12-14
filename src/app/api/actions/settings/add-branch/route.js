import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, addBranchLocked } from '@/lib/server/settings'

/**
 * POST /api/actions/settings/add-branch (`_proposed`, map §2.2 F) { name:{ar,en}, district, city, managerId, buy, sell }
 * → { ok, branch }. 400 nameInvalid / cityInvalid · 404 userNotFound · 409 branchExists · 403 adminOnly.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  await adminSession()
  const res = await withStoreLock(() => addBranchLocked(body))
  return ok(res)
})
