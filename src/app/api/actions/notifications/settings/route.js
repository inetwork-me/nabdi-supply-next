import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { readCollection, updateCollection, withStoreLock } from '@/lib/server/store'
import { notificationPrefs } from '@/lib/server/notifications-core'
import { mergeNotificationSettings } from '@/lib/domain/notifications-view'

/**
 * POST /api/actions/notifications/settings
 *   { types {orders, stock, payments, assistant}, whatsapp {on, urgentOnly}, sms {on}, email {on, summary}, quietHours {on} }
 * → { ok, notifications }. Org-level, admins only (decision 65: 403 notAllowed). Numbers / addresses come from the stored
 * prefs or the org, never from this body; a channel switched on without a valid one → mobileInvalid / emailInvalid.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { role } = await actionSession('notifications')
  if (role?.modules !== '*') throw new ActionError('notAllowed', 403)
  const notifications = await withStoreLock(async () => {
    const [settings, org] = await Promise.all([readCollection('settings'), readCollection('org')])
    const res = mergeNotificationSettings(body, notificationPrefs(settings), org)
    if (res.error) throw new ActionError(res.error)
    await updateCollection('settings', (s) => ({ ...s, notifications: res.value }))
    return res.value
  })
  return ok({ notifications })
})
