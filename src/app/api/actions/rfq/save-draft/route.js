import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { saveDraft } from '@/lib/server/rfq'

/** POST /api/actions/rfq/save-draft { draftId?, form } → { ok, id } (New RFQ «احفظ مسودة»). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('rfq')
  return ok(await saveDraft({ draftId: body.draftId ?? null, form: body.form, userId: user?.id ?? null }))
})
