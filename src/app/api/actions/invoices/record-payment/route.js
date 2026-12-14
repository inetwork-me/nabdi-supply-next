import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { recordPaymentLocked } from '@/lib/server/invoices-core'

/**
 * POST /api/actions/invoices/record-payment { invoiceId, amountHalalas, date (ISO day), method, ref? }
 * → { ok, payment, invoice, balanceHalalas }. Money in for a sales invoice; partial allowed.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('invoices')
  const { invoiceId, amountHalalas, date, method, ref } = body
  const res = await withStoreLock(() =>
    recordPaymentLocked({ invoiceId, amountHalalas, date: date ?? null, method, ref: ref || null, userId: user.id }))
  return ok(res)
})
