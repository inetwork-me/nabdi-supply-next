import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { getCart, setCartLineLocked } from '@/lib/server/market-core'

/**
 * POST /api/actions/marketplace/cart-line
 *   { offerId, qty }  → set the line's qty (0 removes it): Buy card, cart stepper, trash.
 *   { offerId, add }  → add `add` units to what is already in the cart (grid "Add to cart", "Order again").
 * The shared write clamps to [minQty, available]. → { ok, qty, clamped, available, lineCount }.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('marketplace')
  const offerId = String(body.offerId ?? '')
  if (!offerId) throw new ActionError('invalidBody')
  const adding = body.add !== undefined
  const n = Number(adding ? body.add : body.qty)
  if (!Number.isInteger(n) || n < 0 || (adding && n === 0)) throw new ActionError('qtyInvalid')
  const result = await withStoreLock(async () => {
    const cur = adding ? ((await getCart(user?.id)).lines.find((l) => l.offerId === offerId)?.qty ?? 0) : 0
    const asked = adding ? cur + n : n
    const { cart, clamped } = await setCartLineLocked({ offerId, qty: asked, userId: user?.id })
    return { cart, clamped, asked }
  })
  const line = result.cart.lines.find((l) => l.offerId === offerId)
  return ok({ qty: line?.qty ?? 0, clamped: result.clamped, asked: result.asked, lineCount: result.cart.lines.length })
})
