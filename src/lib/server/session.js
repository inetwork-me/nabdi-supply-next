import 'server-only'
import { readCollection } from './store'
import { hiddenModulesFor } from '@/lib/domain/visibility'
import { shellCounts } from '@/lib/domain/counts'

/**
 * The signed-in context (no login screens in this build: the seeded user, see brief §9).
 * Returns { org, branch, user, role, hiddenModules, counts, unread }.
 */
export async function getSession() {
  const [org, users, roles, settings] = await Promise.all([
    readCollection('org'),
    readCollection('users'),
    readCollection('roles'),
    readCollection('settings'),
  ])
  const user = users.find((u) => u.id === settings.currentUserId) ?? users[0]
  const role = roles.find((r) => r.id === user?.roleId)
  const branch = org.branches?.find((b) => b.id === (settings.currentBranchId ?? user?.branchId)) ?? org.branches?.[0]
  const hiddenModules = hiddenModulesFor({ branch, role })
  const counts = await shellCounts({ readCollection, hiddenModules, today: settings?.today })
  return { org, branch, user, role, settings, hiddenModules, counts, unread: (counts.notifications ?? 0) > 0 }
}
