import { connection } from 'next/server'
import { action, readJson, ok, fail } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { confirmPaymentOutLocked } from '@/lib/server/invoices-core'

/**
 * POST /api/actions/invoices/confirm-payment { paymentId } → { ok, payment, invoice }.
 * Dev mock of the provider confirming a bank transfer (decision 55); not available in production.
 */
export const POST = action(async (request) => {
  await connection()
  if (process.env.NODE_ENV === 'production') return fail('notFound', 404)
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('invoices')
  const res = await withStoreLock(() => confirmPaymentOutLocked(body.paymentId, { userId: user.id }))
  return ok(res)
})
