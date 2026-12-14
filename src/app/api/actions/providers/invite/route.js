import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { inviteProviderLocked } from '@/lib/server/providers-core'

const CHANNELS = ['whatsapp', 'sms', 'email']

/**
 * POST /api/actions/providers/invite { name, mobile, email, channels:['whatsapp'|'sms'|'email'], message? } → { ok, invite }.
 * Never app-only: at least one of WhatsApp / SMS / email. 400 nameInvalid / mobileInvalid / emailInvalid / channelsInvalid ·
 * 409 alreadyOnNabdi / alreadyInvited.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('providers')
  const channels = Array.isArray(body.channels) ? [...new Set(body.channels)] : []
  if (!channels.length || channels.some((c) => !CHANNELS.includes(c))) throw new ActionError('channelsInvalid')
  // The sheet asks for both (map §4.7: mobile * and email *); a channel needs its address.
  if (typeof body.mobile !== 'string' || !body.mobile.trim()) throw new ActionError('mobileInvalid')
  if (typeof body.email !== 'string' || !body.email.trim()) throw new ActionError('emailInvalid')
  const { invite } = await withStoreLock(() =>
    inviteProviderLocked({ name: body.name, mobile: body.mobile, email: body.email, channels, message: body.message?.trim() || null, userId: user.id }),
  )
  return ok({ invite: { id: invite.id, name: invite.name, channels: invite.channels, sentVia: invite.sentVia, expiresAt: invite.expiresAt } })
})
