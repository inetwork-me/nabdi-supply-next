import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, setBranchModulesLocked } from '@/lib/server/settings'

/**
 * POST /api/actions/settings/branch-modules { branchId, groups?:{buying?, selling?, assistant?, invoices?, reports?, providers?},
 * modules?:{<key>: boolean} } → { ok, branch, onCount, total }. 404 branchNotFound · 409 moduleLocked · 403 adminOnly.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  await adminSession()
  const res = await withStoreLock(() => setBranchModulesLocked({ branchId: body.branchId, groups: body.groups, modules: body.modules }))
  return ok(res)
})
