import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, saveCompanyLocked } from '@/lib/server/settings'

/**
 * POST /api/actions/settings/company { locale, name, type, cr, vatNo, city, nationalAddress, mobile, purchasingEmail,
 * documents:{printLogo, hijriFirst} } → { ok, org }. Admin only (403 adminOnly). 400 nameInvalid / typeInvalid / crInvalid /
 * vatNoInvalid / cityInvalid / nationalAddressInvalid / mobileInvalid / emailInvalid.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  await adminSession()
  const org = await withStoreLock(() => saveCompanyLocked(body))
  return ok({ org })
})
