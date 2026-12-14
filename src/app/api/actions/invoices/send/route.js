import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { sendInvoiceLocked } from '@/lib/server/invoices-core'

const CHANNELS = ['whatsapp', 'sms', 'email', 'print']

/**
 * POST /api/actions/invoices/send { invoiceId, channels: ['whatsapp'|'sms'|'email'|'print'], message?, reminder? }
 * → { ok, invoice, sentVia, skipped }. Never app-only; channels without an address are skipped (all skipped → 409 notSent).
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('invoices')
  const { invoiceId, channels, message, reminder } = body
  if (!Array.isArray(channels) || !channels.length || channels.some((c) => !CHANNELS.includes(c))) throw new ActionError('channelsInvalid')
  const res = await withStoreLock(() =>
    sendInvoiceLocked(invoiceId, { channels: [...new Set(channels)], message: message || null, reminder: reminder === true, userId: user.id }))
  return ok({ invoice: res.invoice, sentVia: res.sentVia, skipped: res.skipped ?? [] })
})
