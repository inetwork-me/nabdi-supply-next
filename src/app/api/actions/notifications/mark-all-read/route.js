import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { readCollection, withStoreLock } from '@/lib/server/store'
import { markReadLocked } from '@/lib/server/notifications-core'
import { visibleNotifications } from '@/lib/domain/notifications'
import { MARKABLE_TABS, idsForTab } from '@/lib/domain/notifications-view'

/**
 * POST /api/actions/notifications/mark-all-read { tab?: 'orders'|'stock'|'payments' } → { ok, marked, total, unread: 0 }.
 * Marks every row of the tab the session user sees (no tab / 'all' = every visible row). total = the tab's rows (toast count).
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const tab = body.tab == null || body.tab === 'all' ? 'all' : body.tab
  if (tab !== 'all' && !MARKABLE_TABS.includes(tab)) throw new ActionError('tabInvalid')
  const { user, role } = await actionSession('notifications')
  const res = await withStoreLock(async () => {
    const visible = visibleNotifications(await readCollection('notifications'), { user, role })
    const ids = idsForTab(visible, tab)
    const changed = await markReadLocked(user.id, ids)
    return { marked: changed.length, total: ids.length }
  })
  return ok({ ...res, unread: 0 })
})
