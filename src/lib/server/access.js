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
/**
 * New work in a module switched off for the branch (decision 61): 409 'moduleOff'. Open records never call this, so
 * switching a module off doesn't break them. Unknown branch → 404 branchNotFound.
 */
export async function assertModuleOnForBranch(branchId, module) {
  const org = await readCollection('org')
  const b = (org.branches ?? []).find((x) => x.id === branchId)
  if (!b) throw new ActionError('branchNotFound', 404)
  if (b.modules?.[module] === false) throw new ActionError('moduleOff', 409)
  return b
}

export async function assertBranchAccess(userId, branchId) {
  if (!userId) return
  const users = await readCollection('users')
  const u = users.find((x) => x.id === userId)
  if (!canUseBranch(u, branchId)) throw new ActionError('notAllowed', 403)
}
