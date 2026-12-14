import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { businessNow, createPurchaseOrderLocked } from './procurement'
import { isRealIsoDate } from './stock-actions'
import { assertBranchAccess } from './access'
import { vat } from '@/lib/money'

/**
 * Shared marketplace writes: the cart and checkout. Lead-owned. `…Locked` = inside withStoreLock (all-or-nothing).
 * The cart is one document (data `cart`) that belongs to cart.userId (decision 50: one cart per user; other users see
 * an empty cart and can't change it). Money in halalas, VAT 15%.
 * Checkout makes one market PO per provider (createPurchaseOrderLocked, source 'market'). Market POs always wait for
 * approval, and the creator never approves their own order (decisions 44, 47).
 */

export const PAYMENT_METHODS = ['terms-30', 'card', 'bank']
const PAYMENT_TERMS = { 'terms-30': 'net-30', card: 'card', bank: 'bank' }
const EMPTY = (userId) => ({ userId, lines: [], deliveryBranchId: null, deliverBy: null, paymentMethod: 'terms-30', note: null })

/** The user's cart (an empty one when the stored cart belongs to someone else). */
export async function getCart(userId) {
  const cart = await readCollection('cart')
  if (cart.userId && cart.userId !== userId) return EMPTY(userId)
  return { ...EMPTY(userId), ...cart, userId }
}

async function writeCart(userId, fn) {
  const cur = await readCollection('cart')
  if (cur.userId && cur.userId !== userId) throw new ActionError('cartNotYours', 403)
  let next
  await updateCollection('cart', (c) => (next = fn({ ...EMPTY(userId), ...c, userId })))
  return next
}

/**
 * Set a line's qty (0 removes it). The qty is clamped to [offer.minQty, offer.available]; `clamped` tells the client.
 * Returns { cart, clamped }.
 */
export async function setCartLineLocked({ offerId, qty, userId }) {
  if (!Number.isInteger(qty) || qty < 0 || qty > 1_000_000) throw new ActionError('qtyInvalid')
  const offer = (await readCollection('marketOffers')).find((o) => o.id === offerId)
  if (!offer) throw new ActionError('offerNotFound', 404)
  if (qty > 0 && (offer.available ?? 0) < (offer.minQty ?? 1)) throw new ActionError('offerSoldOut', 409)
  const q = qty === 0 ? 0 : Math.min(Math.max(qty, offer.minQty ?? 1), offer.available ?? 0)
  const cart = await writeCart(userId, (c) => {
    const rest = c.lines.filter((l) => l.offerId !== offerId)
    return { ...c, lines: q === 0 ? rest : c.lines.some((l) => l.offerId === offerId) ? c.lines.map((l) => (l.offerId === offerId ? { ...l, qty: q } : l)) : [...c.lines, { offerId, qty: q }] }
  })
  return { cart, clamped: q !== qty }
}

/** Save the checkout fields between visits (each optional). */
export async function setCartDetailsLocked({ deliveryBranchId, deliverBy, paymentMethod, note, userId }) {
  if (deliverBy != null && !isRealIsoDate(deliverBy)) throw new ActionError('invalidBody')
  if (paymentMethod != null && !PAYMENT_METHODS.includes(paymentMethod)) throw new ActionError('invalidBody')
  if (note != null && !(typeof note === 'string' && note.length <= 500)) throw new ActionError('invalidBody')
  if (deliveryBranchId != null) {
    if (typeof deliveryBranchId !== 'string') throw new ActionError('invalidBody')
    const org = await readCollection('org')
    if (!(org.branches ?? []).some((b) => b.id === deliveryBranchId)) throw new ActionError('branchNotFound', 404)
    await assertBranchAccess(userId, deliveryBranchId)
  }
  const cart = await writeCart(userId, (c) => ({
    ...c,
    ...(deliveryBranchId !== undefined ? { deliveryBranchId } : {}),
    ...(deliverBy !== undefined ? { deliverBy } : {}),
    ...(paymentMethod !== undefined ? { paymentMethod } : {}),
    ...(note !== undefined ? { note: note ? { ar: note, en: note } : null } : {}),
  }))
  return { cart }
}

export async function clearCartLocked({ userId }) {
  const cart = await writeCart(userId, (c) => ({ ...c, lines: [], note: null }))
  return { cart }
}

/** Cart lines joined with their offers, grouped by provider (bigger order first). Pure over the given rows. */
export function groupCart(cart, offers) {
  const byId = new Map(offers.map((o) => [o.id, o]))
  const groups = new Map()
  for (const line of cart.lines ?? []) {
    const offer = byId.get(line.offerId)
    if (!offer) continue
    const g = groups.get(offer.providerId) ?? { providerId: offer.providerId, lines: [], netHalalas: 0, minDeliveryDays: Infinity }
    g.lines.push({ ...line, offer })
    g.netHalalas += Math.round(line.qty * offer.priceHalalas)
    g.minDeliveryDays = Math.min(g.minDeliveryDays, offer.deliveryDays ?? 0)
    groups.set(offer.providerId, g)
  }
  return [...groups.values()].sort((a, b) => b.netHalalas - a.netHalalas || a.providerId.localeCompare(b.providerId))
}

/** Earliest deliver-by date: today + the slowest provider's fastest offer (all providers can make it). */
export function earliestDeliverBy(groups, today) {
  const days = groups.reduce((m, g) => Math.max(m, Number.isFinite(g.minDeliveryDays) ? g.minDeliveryDays : 0), 0)
  const d = new Date(`${today}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Place the order: re-check the cart against the offers (409 'cartChanged'), the branch, the date (409
 * 'deliverByTooEarly'), the payment method (and credit for terms: 409 'overLimit'); then one PO per provider
 * (bigger order first → lower number), offers' `available` go down, the cart empties. Returns { poIds, statuses }.
 */
export async function checkoutLocked({ branchId, deliverBy, paymentMethod, note = null, userId }) {
  const { today } = await businessNow()
  const [cart, offers, org] = await Promise.all([getCart(userId), readCollection('marketOffers'), readCollection('org')])
  if (!cart.lines.length) throw new ActionError('cartEmpty', 409)
  const branch = (org.branches ?? []).find((b) => b.id === branchId)
  if (!branch) throw new ActionError('branchNotFound', 404)
  await assertBranchAccess(userId, branchId)
  if (branch.buy === false) throw new ActionError('branchDoesNotBuy', 409)
  if (branch.modules?.marketplace === false) throw new ActionError('moduleOff', 409)
  if (!PAYMENT_METHODS.includes(paymentMethod)) throw new ActionError('invalidBody')
  const pm = org.paymentMethods ?? {}
  if ((paymentMethod === 'card' && pm.card === false) || (paymentMethod === 'bank' && pm.bankTransfer === false) || (paymentMethod === 'terms-30' && pm.terms === false)) throw new ActionError('paymentNotEnabled', 409)
  if (note != null && !(typeof note === 'string' && note.length <= 500)) throw new ActionError('invalidBody')

  const byId = new Map(offers.map((o) => [o.id, o]))
  for (const l of cart.lines) {
    const o = byId.get(l.offerId)
    if (!o || l.qty < (o.minQty ?? 1) || l.qty > (o.available ?? 0)) throw new ActionError('cartChanged', 409)
  }
  const groups = groupCart(cart, offers)
  if (!isRealIsoDate(deliverBy) || deliverBy < earliestDeliverBy(groups, today)) throw new ActionError('deliverByTooEarly', 409)
  // Each PO carries its own VAT (rounded per PO), so the credit check sums the POs' totals.
  const total = groups.reduce((s, g) => s + g.netHalalas + vat(g.netHalalas), 0)
  if (paymentMethod === 'terms-30' && total > (org.creditAvailableHalalas ?? 0)) throw new ActionError('overLimit', 409)

  const pos = []
  for (const g of groups) {
    pos.push(await createPurchaseOrderLocked({
      providerId: g.providerId, branchId, title: null, source: 'market',
      lines: g.lines.map((l) => ({ productId: l.offer.productId, qty: l.qty, priceHalalas: l.offer.priceHalalas, batchNo: l.offer.batchNo ?? null, expiry: l.offer.expiry ?? null, offerId: l.offerId })),
      paymentTerms: PAYMENT_TERMS[paymentMethod], expectedAt: deliverBy, deliverTo: branch.name, note: note || null, userId,
    }))
  }
  const taken = new Map(cart.lines.map((l) => [l.offerId, l.qty]))
  await updateCollection('marketOffers', (rows) => rows.map((o) => (taken.has(o.id) ? { ...o, available: Math.max(0, (o.available ?? 0) - taken.get(o.id)) } : o)))
  await writeCart(userId, (c) => ({ ...c, lines: [], note: null, deliveryBranchId: branchId, paymentMethod }))
  return { poIds: pos.map((p) => p.id), statuses: pos.map((p) => p.status) }
}
