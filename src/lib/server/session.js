import 'server-only'
import { inStoreLock, readCollection, withStoreLock } from './store'
import { sweepNotificationsLocked } from './notifications-core'
import { businessNow } from './procurement'
import { hiddenModulesFor, isModuleVisible } from '@/lib/domain/visibility'
import { shellCounts } from '@/lib/domain/counts'
import { ActionError } from './http'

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
  // A user whose role is missing gets role null → only the always-on modules (fail closed).
  const role = user ? (roles.find((r) => r.id === user.roleId) ?? null) : undefined
  const branches = org.branches ?? []
  const allowed = (b) => !user || user.branchIds === 'all' || !Array.isArray(user.branchIds) || user.branchIds.includes(b.id)
  const branch =
    branches.find((b) => b.id === settings.currentBranchId && allowed(b)) ??
    branches.find((b) => Array.isArray(user?.branchIds) && b.id === user.branchIds[0]) ??
    branches.find(allowed) ??
    branches[0]
  const hiddenModules = hiddenModulesFor({ branch, role })
  // first visit of a business day: the derived notifications (decision 64); later reads skip it
  if (settings?.today && settings.notificationsSweptOn && settings.notificationsSweptOn < settings.today) {
    const { at } = await businessNow()
    const sweep = () => sweepNotificationsLocked({ today: settings.today, at })
    await (inStoreLock() ? sweep() : withStoreLock(sweep))
  }
  const counts = await shellCounts({ readCollection, hiddenModules, today: settings?.today, branchId: branch?.id, user, role })
  return { org, branch, user, role, settings, hiddenModules, counts, unread: (counts.notifications ?? 0) > 0 }
}

/**
 * Session for a module action (POST /api/actions/<module>/…): 403 'notAllowed' when the user's ROLE doesn't have the
 * module. Branch switches are not checked on purpose: hiding a module for a branch hides its screens, but its open
 * orders must keep working (brief §6, "hiding a module never breaks a flow").
 */
export async function actionSession(module) {
  const session = await getSession()
  if (!session.user || !isModuleVisible(module, { role: session.role })) throw new ActionError('notAllowed', 403)
  return session
}
