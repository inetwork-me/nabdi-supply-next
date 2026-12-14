import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { payPurchaseInvoiceLocked } from '@/lib/server/invoices-core'

/**
 * POST /api/actions/invoices/pay { invoiceId, amountHalalas, method: 'bank-transfer'|'mada', date (today), fromAccount? }
 * → { ok, payment, invoice }. Bank transfer stays pending («قيد التحويل») until the provider confirms; mada settles.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('invoices')
  const { invoiceId, amountHalalas, method, date, fromAccount } = body
  const res = await withStoreLock(() =>
    payPurchaseInvoiceLocked({ invoiceId, amountHalalas, method, date: date ?? null, fromAccount: fromAccount ?? null, userId: user.id }))
  return ok(res)
})
