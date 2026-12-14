import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { writeOffBatch } from '@/lib/server/stock-actions'
import { WRITE_OFF_REASONS } from '@/lib/domain/stock-views'
import ar from '../../../../../../messages/ar/stock.json'
import en from '../../../../../../messages/en/stock.json'

/** POST /api/actions/stock/write-off { batchId, qty, reason } → { ok, docId, lossHalalas } (Stock › Write-off dialog). */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const key = body.reason ?? 'expired'
  if (!WRITE_OFF_REASONS.includes(key)) throw new ActionError('invalidBody')
  const { user } = await actionSession('stock')
  const res = await writeOffBatch({
    batchId: body.batchId,
    qty: body.qty,
    reason: { ar: ar.writeOff.reasons[key], en: en.writeOff.reasons[key] },
    reasonKey: key,
    userId: user?.id ?? null,
  })
  return ok({ docId: res.docId, lossHalalas: res.lossHalalas, batchId: res.batch?.id })
})
