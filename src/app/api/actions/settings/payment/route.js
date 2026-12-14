import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, savePaymentLocked } from '@/lib/server/settings'

/**
 * POST /api/actions/settings/payment { locale, vatNo, pricesIncludeVat, eInvoiceQr, methods:{bankTransfer, card, terms},
 * bank:{iban, holder} } → { ok, org }. 400 vatNoInvalid / noPaymentMethod / ibanInvalid / holderInvalid · 403 adminOnly.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  await adminSession()
  const org = await withStoreLock(() => savePaymentLocked(body))
  return ok({ org })
})
