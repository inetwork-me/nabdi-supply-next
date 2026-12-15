import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { importBatches } from '@/lib/server/stock-actions'

/**
 * POST /api/actions/stock/import → { ok, imported, newBatches, toppedUp, docId, skipped } (Stock › Upload Excel, v1.3 gaps).
 * Body: { fileName, rows: [{ row, code, batchNo, branch, qty, unitCost, sellingPrice, expiry }] }: the browser parsed
 * the file (no upload); every row is validated again here. No ready row → 422 'nothingToImport'.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('stock')
  const res = await importBatches({ fileName: typeof body.fileName === 'string' ? body.fileName : null, rows: body.rows, user })
  return ok(res)
})
