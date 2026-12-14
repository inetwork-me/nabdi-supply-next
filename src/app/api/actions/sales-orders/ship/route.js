import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { shipSoLocked } from '@/lib/server/sales-orders-core'

/**
 * POST /api/actions/sales-orders/ship { id, trackingNo, method, driverId?, carrier?, shippedOn, expectedAt, cartons?, note?, channels }
 * → { ok, id, status, trackingNo, expectedAt, sentVia }. Stock leaves by the picks (`sale` movements); never app-only.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('sales-orders')
  const { id, trackingNo, method, driverId, carrier, shippedOn, expectedAt, cartons, note, channels } = body
  const { so } = await withStoreLock(() =>
    shipSoLocked(id, { trackingNo, method, driverId: driverId ?? null, carrier: carrier ?? null, shippedOn, expectedAt, cartons: cartons ?? null, note: note || null, channels, userId: user.id }))
  return ok({ id: so.id, status: so.status, trackingNo: so.shipping.trackingNo, expectedAt: so.shipping.expectedAt, sentVia: so.sentVia })
})
