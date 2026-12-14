import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, saveLogoLocked } from '@/lib/server/settings'

/** POST /api/actions/settings/logo { dataUrl } | { remove: true } → { ok, logo }. 400 logoInvalid · 413 logoTooBig · 403 adminOnly. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  await adminSession()
  const org = await withStoreLock(() => saveLogoLocked({ dataUrl: body.dataUrl, remove: body.remove }))
  return ok({ logo: org.logo ?? null })
})
