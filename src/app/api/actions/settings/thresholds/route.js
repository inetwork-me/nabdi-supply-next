import { connection } from 'next/server'
import { action, readJson, ok, fail } from '@/lib/server/http'
import { withStoreLock } from '@/lib/server/store'
import { adminSession, saveThresholdsLocked, FieldError } from '@/lib/server/settings'

/**
 * POST /api/actions/settings/thresholds { targetCoverDays, leadTimeDays, safetyStockDays, nearExpiryWindowDays, minMarginPct,
 * maxNearExpiryDiscountPct, autoApprovePoUnderHalalas, assistantDraftsListings, nearExpiryAlerts } → { ok, thresholds }.
 * 400 { error: thresholdInvalid | autoApproveAboveLimit, field } · 403 adminOnly.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  await adminSession()
  try {
    const res = await withStoreLock(() => saveThresholdsLocked(body))
    return ok(res)
  } catch (e) {
    if (e instanceof FieldError) return fail(e.code, e.status, { field: e.field })
    throw e
  }
})
