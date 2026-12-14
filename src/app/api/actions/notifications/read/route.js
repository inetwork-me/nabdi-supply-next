import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { readCollection, withStoreLock } from '@/lib/server/store'
import { markReadLocked } from '@/lib/server/notifications-core'
import { isNotificationVisible, unreadCount } from '@/lib/domain/notifications'

/**
 * POST /api/actions/notifications/read { id } → { ok, id, unread } (the user's new unread count, for the badge).
 * Marks the row read for the session user only (decision 63). 404 notificationNotFound when missing or not visible.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user, role } = await actionSession('notifications')
  const id = typeof body.id === 'string' ? body.id : null
  const unread = await withStoreLock(async () => {
    const rows = await readCollection('notifications')
    const n = id && rows.find((r) => r.id === id)
    if (!n || !isNotificationVisible(n, { user, role })) throw new ActionError('notificationNotFound', 404)
    await markReadLocked(user.id, [id])
    return unreadCount(await readCollection('notifications'), { user, role })
  })
  return ok({ id, unread })
})
