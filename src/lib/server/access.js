import 'server-only'
import { readCollection } from './store'
import { ActionError } from './http'

/** True when the user may work in the branch: branchIds 'all' (or not set) or a list that includes it. */
export const canUseBranch = (user, branchId) =>
  !!user && (user.branchIds === 'all' || !Array.isArray(user.branchIds) || user.branchIds.includes(branchId))

/**
 * Branch access on writes (decision 6.52): 403 'notAllowed' when the acting user isn't on the record's branch.
 * userId null = an internal call (assistant rules, reconcile) and passes.
 */
export async function assertBranchAccess(userId, branchId) {
  if (!userId) return
  const users = await readCollection('users')
  const u = users.find((x) => x.id === userId)
  if (!canUseBranch(u, branchId)) throw new ActionError('notAllowed', 403)
}
