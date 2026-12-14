import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { createTicketLocked } from '@/lib/server/help'

/**
 * POST /api/actions/help/ticket { topicId|'other', orderRef?, description, attachments?: [{name, size, type}],
 * channels: ['whatsapp'|'sms'|'email'] } → { ok, ticket, sentVia, skipped }. Never app-only (decision 66).
 * 400 topicNotFound / descriptionInvalid / attachmentInvalid / channelsInvalid · 404 orderRefInvalid · 409 notSent.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user, org, branch } = await actionSession('help')
  const res = await withStoreLock(() => createTicketLocked(body, { user, org, branchId: branch?.id }))
  return ok(res)
})
