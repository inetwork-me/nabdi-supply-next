import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { businessNow } from './procurement'
import { PROGRESS_EVENTS, applyProgress, tourAccess } from '@/components/tours/logic'
import { TOURS } from '@/components/tours/registry'
import { isModuleVisible } from '@/lib/domain/visibility'

/**
 * Guided tours (v1.2): the user's progress lives on the user record, `users[].tourProgress` (brief §5a).
 * Events: start | step | done | exit (a tour the user's role can run) and dismissIntro (the Dashboard alert).
 * 400 eventInvalid · 404 tourNotFound · 403 notAllowed (the role can't run it; module switched off → moduleOff 409).
 * Inside withStoreLock.
 */
export async function saveTourProgressLocked({ session, tourId, event, step = 0 }) {
  if (!PROGRESS_EVENTS.includes(event)) throw new ActionError('eventInvalid')
  if (event !== 'dismissIntro') {
    const tour = TOURS.find((t) => t.id === tourId)
    if (!tour) throw new ActionError('tourNotFound', 404)
    const access = tourAccess(tour, { roleId: session.role?.id, moduleOn: (m) => isModuleVisible(m, { branch: session.branch, role: session.role }) })
    if (access === 'denied') throw new ActionError('notAllowed', 403)
    if (access === 'off') throw new ActionError('moduleOff', 409)
  }
  const n = Number.isFinite(step) ? Math.max(0, Math.floor(step)) : 0
  const { at } = await businessNow()
  let saved = null
  await updateCollection('users', (rows) =>
    rows.map((u) => {
      if (u.id !== session.user.id) return u
      saved = applyProgress(u.tourProgress, { tourId, event, step: n, at })
      return { ...u, tourProgress: saved }
    }),
  )
  if (!saved) throw new ActionError('notAllowed', 403)
  return saved
}

/** Role names for the tour badges: { [roleId]: { ar, en } }. */
export async function roleNames() {
  const roles = await readCollection('roles')
  return Object.fromEntries(roles.map((r) => [r.id, r.name]))
}
