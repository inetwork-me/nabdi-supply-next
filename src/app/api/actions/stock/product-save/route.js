import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { saveProduct } from '@/lib/server/stock-actions'

/**
 * POST /api/actions/stock/product-save → { ok, product } (Stock › Edit product / New product sheet, v1.3 gaps).
 * Body: { id? (edit), nameAr, nameEn, category, unit, code, aliases[], packSize, cartonSize, leadTimeDays, reorderPoint }.
 * Field errors → 422 { ok: false, error: 'invalidFields', fields: { field: key }, takenBy: { id, name } | null }.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  await actionSession('stock')
  const aliases = Array.isArray(body.aliases) ? body.aliases.filter((a) => typeof a === 'string').slice(0, 50) : []
  const product = await saveProduct({
    id: typeof body.id === 'string' && body.id ? body.id : null,
    nameAr: body.nameAr,
    nameEn: body.nameEn,
    category: body.category,
    unit: body.unit,
    code: body.code,
    aliases,
    packSize: body.packSize,
    cartonSize: body.cartonSize,
    leadTimeDays: body.leadTimeDays,
    reorderPoint: body.reorderPoint,
  })
  return ok({ product })
})
