import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { addBatch } from '@/lib/server/stock-actions'

/** POST /api/actions/stock/add-batch → { ok, batch } (Stock › Add batch sheet). Validation lives in addBatch. */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('stock')
  const batch = await addBatch({
    batchId: typeof body.batchId === 'string' ? body.batchId.trim().toUpperCase() : body.batchId,
    productId: body.productId,
    branchId: body.branchId,
    qty: body.qty,
    costHalalas: body.costHalalas,
    priceHalalas: body.priceHalalas,
    expiry: body.expiry ?? null,
    userId: user?.id ?? null,
  })
  return ok({ batch })
})
