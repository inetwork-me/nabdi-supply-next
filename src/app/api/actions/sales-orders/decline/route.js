import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { declineSoLocked } from '@/lib/server/sales-orders-core'
import { DECLINE_REASONS } from '@/lib/domain/sales-orders-view'

/** POST /api/actions/sales-orders/decline { id, reasonKey, reasonText? } → { ok, id, status } (new only; frees nothing). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { reasonKey, reasonText } = body
  if (!DECLINE_REASONS.includes(reasonKey)) throw new ActionError('invalidBody')
  const text = typeof reasonText === 'string' ? reasonText.trim() : ''
  if (reasonKey === 'other' && (!text || text.length > 300)) throw new ActionError('invalidBody')
  const { user } = await actionSession('sales-orders')
  const reason = reasonKey === 'other' ? { key: 'other', text } : { key: reasonKey }
  const { so } = await withStoreLock(() => declineSoLocked(body.id, { reason, userId: user.id }))
  return ok({ id: so.id, status: so.status })
})
