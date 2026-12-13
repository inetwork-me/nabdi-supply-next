import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { saveReceiptDraft } from '@/lib/server/receiving'

/** POST /api/actions/receiving/draft (Receiving & returns; see saveReceiptDraft in src/lib/server/receiving.js). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('receiving')
  return ok(await saveReceiptDraft(body, user?.id ?? null))
})
