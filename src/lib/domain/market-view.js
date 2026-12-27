/**
 * Marketplace view logic (pure; client- and server-safe). WAVE4_SCREEN_MAP §2: product cards (one per product),
 * deal cards (one per deal offer), Bought before rows, offer highlights, cart grouping and totals, the assistant tip
 * and advice. Money in halalas; `today` is always passed in (settings.today).
 */
import { addDays, toHijri } from '@/lib/dates'
import { daysBetween } from '@/lib/format'
import { vat } from '@/lib/money'
import { matches } from './stock-views'

/** Page sizes from Figma: All products 8, Deals 6, Bought before 6 (both widths). */
export const MARKET_PAGE_SIZE = { all: 8, deals: 6, boughtBefore: 6 }
/** Filter presets (Figma's Date Field slot holds non-date presets → Select, map §2.D-5). */
export const DELIVERY_PRESETS = ['1', '2', '3', '5']
export const EXPIRY_PRESETS = ['30', '60', '90']
export const PERIOD_PRESETS = ['30', '90', '365']
export const DEFAULT_PERIOD = '90'

/** Tab routes (sub-routes, Stock pattern). */
export const MARKET_TABS = [
  { key: 'all', href: '/marketplace' },
  { key: 'deals', href: '/marketplace/deals' },
  { key: 'boughtBefore', href: '/marketplace/bought-before' },
]

/** Category → icon tile (no product images; map §2.1). */
const CATEGORY_ICON = { Consumables: 'box', Dressings: 'health', Protection: 'shield', Solutions: 'drop', Devices: 'activity', Antiseptics: 'drop', Respiratory: 'health' }
export const categoryKey = (category) => (category == null ? '' : typeof category === 'string' ? category : (category.en ?? category.ar ?? ''))
export const categoryIcon = (category) => CATEGORY_ICON[categoryKey(category)] ?? 'box'

const both = (t) => (t == null ? [] : typeof t === 'string' ? [t] : [t.ar, t.en].filter(Boolean))

/** An offer can be bought: at least its minimum order is available. */
export const isLiveOffer = (o) => (o?.available ?? 0) >= (o?.minQty ?? 1) && (o?.available ?? 0) > 0

/** Cheapest live offer of a list (ties: faster delivery, then id). */
export function cheapestOffer(offers) {
  let best = null
  for (const o of offers) {
    if (!isLiveOffer(o)) continue
    if (!best || o.priceHalalas < best.priceHalalas || (o.priceHalalas === best.priceHalalas && ((o.deliveryDays ?? 99) < (best.deliveryDays ?? 99) || ((o.deliveryDays ?? 99) === (best.deliveryDays ?? 99) && o.id < best.id)))) best = o
  }
  return best
}

/**
 * One card per product that has live offers. Returns rows:
 * { id, name, code, aliases, category, unit, providerCount, providerIds, topRating, minDeliveryDays, available,
 *   minPriceHalalas, cheapestOfferId, cheapestMinQty, sold30d, providerNames, image (the product's, v1.6; null → placeholder) }
 */
export function productCards({ products = [], offers = [], providersById = {}, statsById = {} }) {
  const byProduct = new Map()
  for (const o of offers) {
    if (!isLiveOffer(o)) continue
    if (!byProduct.has(o.productId)) byProduct.set(o.productId, [])
    byProduct.get(o.productId).push(o)
  }
  const rows = []
  for (const p of products) {
    const os = byProduct.get(p.id)
    if (!os?.length) continue
    const providerIds = [...new Set(os.map((o) => o.providerId))]
    const ratings = providerIds.map((id) => providersById[id]?.rating).filter((r) => typeof r === 'number')
    const cheap = cheapestOffer(os)
    rows.push({
      id: p.id, name: p.name, code: p.code, aliases: p.aliases ?? [], category: p.category, unit: p.unit, image: p.image ?? null,
      providerCount: providerIds.length, providerIds,
      providerNames: providerIds.map((id) => providersById[id]?.name).filter(Boolean),
      topRating: ratings.length ? Math.max(...ratings) : null,
      minDeliveryDays: Math.min(...os.map((o) => o.deliveryDays ?? 0)),
      available: os.reduce((s, o) => s + (o.available ?? 0), 0),
      minPriceHalalas: cheap.priceHalalas,
      cheapestOfferId: cheap.id,
      cheapestMinQty: cheap.minQty ?? 1,
      sold30d: statsById[p.id]?.sold30d ?? 0,
    })
  }
  return rows
}

/** Selected categories from the URL (`?category=Consumables,Devices`). */
export const parseCategories = (v) => (v && v !== 'all' ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : [])

/** Filters of the All products tab. delivery = max days ('all' = any); categories = keys (empty = all). */
export function filterCards(rows, { q = '', provider = 'all', categories = [], delivery = 'all' } = {}) {
  const days = delivery === 'all' ? null : Number(delivery)
  return rows.filter((r) => {
    if (provider !== 'all' && !r.providerIds.includes(provider)) return false
    if (categories.length && !categories.includes(categoryKey(r.category))) return false
    if (days != null && r.minDeliveryDays > days) return false
    return matches(q, [...both(r.name), r.code, ...r.aliases, ...r.providerNames.flatMap(both)])
  })
}

/** Sort (not designed; proposal): products the branch is short on first (open reorder cards), then sold30d desc, then id. */
export function sortCards(rows, { shortIds = [] } = {}) {
  const short = new Set(shortIds)
  return [...rows].sort((a, b) => (short.has(b.id) ? 1 : 0) - (short.has(a.id) ? 1 : 0) || b.sold30d - a.sold30d || a.id.localeCompare(b.id))
}

/** round((was − now) / was × 100). */
export const discountPct = (was, now) => (was > 0 && now < was ? Math.round(((was - now) / was) * 100) : 0)

/** Whole months (30-day blocks) from today to the expiry date, never below 0. */
export const monthsLeft = (expiry, today) => (expiry ? Math.max(0, Math.floor(daysBetween(today, String(expiry).slice(0, 10)) / 30)) : 0)

/** «11/1448»: Hijri month/year of an expiry. */
export function hijriMonthYear(iso) {
  if (!iso) return '—'
  const h = toHijri(String(iso).slice(0, 10))
  return `${String(h.month).padStart(2, '0')}/${h.year}`
}

/**
 * Deal cards (one per live deal offer), filtered and sorted: biggest discount first, ties by soonest expiry.
 * expiry = minimum days to expiry ('all' = any).
 */
export function dealRows({ offers = [], productsById = {}, providersById = {}, today }, { q = '', provider = 'all', categories = [], expiry = 'all' } = {}) {
  const min = expiry === 'all' ? null : Number(expiry)
  return offers
    .filter((o) => o.isDeal && isLiveOffer(o) && productsById[o.productId])
    .map((o) => {
      const p = productsById[o.productId]
      const days = o.expiry ? daysBetween(today, String(o.expiry).slice(0, 10)) : null
      return {
        id: o.id, offerId: o.id, productId: o.productId, name: p.name, code: p.code, aliases: p.aliases ?? [], category: p.category, unit: p.unit, image: p.image ?? null,
        providerId: o.providerId, provider: providersById[o.providerId]?.name ?? null,
        priceHalalas: o.priceHalalas, wasPriceHalalas: o.wasPriceHalalas ?? null, pct: discountPct(o.wasPriceHalalas ?? 0, o.priceHalalas),
        available: o.available, minQty: o.minQty ?? 1, expiry: o.expiry, daysToExpiry: days, monthsLeft: monthsLeft(o.expiry, today),
      }
    })
    .filter((r) => {
      if (provider !== 'all' && r.providerId !== provider) return false
      if (categories.length && !categories.includes(categoryKey(r.category))) return false
      if (min != null && (r.daysToExpiry == null || r.daysToExpiry < min)) return false
      return matches(q, [...both(r.name), r.code, ...r.aliases, ...both(r.provider)])
    })
    .sort((a, b) => b.pct - a.pct || String(a.expiry).localeCompare(String(b.expiry)) || a.id.localeCompare(b.id))
}

/** POs that count as purchases (not drafts, not cancelled or declined). */
const BOUGHT = (po) => !['draft', 'cancelled', 'declined'].includes(po.status)
const dayOf = (iso) => String(iso ?? '').slice(0, 10)

/**
 * Last buy price of a product (decision 6.37): the latest PO line, the branch's own POs first, then any branch;
 * only POs created before `before` (ISO date or datetime, optional). → { priceHalalas, qty, poId, at, providerId } | null.
 */
export function lastBuyPrice(productId, pos = [], { branchId = null, before = null } = {}) {
  const pickFrom = (rows) => {
    let best = null
    for (const po of rows) {
      if (!BOUGHT(po)) continue
      if (before && String(po.createdAt) >= String(before)) continue
      const line = (po.lines ?? []).find((l) => l.productId === productId)
      if (!line) continue
      if (!best || String(po.createdAt) > String(best.at) || (String(po.createdAt) === String(best.at) && po.id > best.poId)) {
        best = { priceHalalas: line.priceHalalas, qty: line.qty, poId: po.id, at: po.createdAt, providerId: po.providerId }
      }
    }
    return best
  }
  return (branchId && pickFrom(pos.filter((p) => p.branchId === branchId))) || pickFrom(pos)
}

/** Price now vs the last price: 'cheaper' | 'same' | 'pricier' | 'unavailable'. */
export function compareToLast(nowHalalas, lastHalalas) {
  if (nowHalalas == null) return 'unavailable'
  if (nowHalalas < lastHalalas) return 'cheaper'
  if (nowHalalas > lastHalalas) return 'pricier'
  return 'same'
}

/**
 * Bought before rows (derived, decision 6.24): one per product bought by PO (any source) in the last `period` days;
 * the latest line wins. Sorted by that order's date, newest first.
 */
export function boughtBeforeRows({ pos = [], offers = [], productsById = {}, providersById = {}, today }, { q = '', provider = 'all', categories = [], period = DEFAULT_PERIOD } = {}) {
  const from = addDays(today, -Number(period || DEFAULT_PERIOD))
  const latest = new Map()
  for (const po of pos) {
    if (!BOUGHT(po)) continue
    const d = dayOf(po.createdAt)
    if (d < from || d > today) continue
    for (const l of po.lines ?? []) {
      const cur = latest.get(l.productId)
      if (!cur || String(po.createdAt) > String(cur.at) || (String(po.createdAt) === String(cur.at) && po.id > cur.poId)) {
        latest.set(l.productId, { productId: l.productId, qty: l.qty, priceHalalas: l.priceHalalas, poId: po.id, at: po.createdAt, providerId: po.providerId })
      }
    }
  }
  const byProduct = new Map()
  for (const o of offers) {
    if (!isLiveOffer(o)) continue
    if (!byProduct.has(o.productId)) byProduct.set(o.productId, [])
    byProduct.get(o.productId).push(o)
  }
  return [...latest.values()]
    .filter((r) => productsById[r.productId])
    .map((r) => {
      const p = productsById[r.productId]
      const cheap = cheapestOffer(byProduct.get(r.productId) ?? [])
      return {
        id: r.productId, productId: r.productId, name: p.name, code: p.code, aliases: p.aliases ?? [], category: p.category, unit: p.unit, image: p.image ?? null,
        lastQty: r.qty, lastPoId: r.poId, lastAt: r.at, lastPriceHalalas: r.priceHalalas,
        providerId: r.providerId, provider: providersById[r.providerId]?.name ?? null,
        bestNowHalalas: cheap?.priceHalalas ?? null, bestOfferId: cheap?.id ?? null, bestMinQty: cheap?.minQty ?? null, bestAvailable: cheap?.available ?? null,
        compare: compareToLast(cheap?.priceHalalas ?? null, r.priceHalalas),
      }
    })
    .filter((r) => {
      if (provider !== 'all' && r.providerId !== provider) return false
      if (categories.length && !categories.includes(categoryKey(r.category))) return false
      return matches(q, [...both(r.name), r.code, ...r.aliases, ...both(r.provider), r.lastPoId])
    })
    .sort((a, b) => String(b.lastAt).localeCompare(String(a.lastAt)) || a.id.localeCompare(b.id))
}

/**
 * One highlight per offer row (map §2.4), first match wins: cheapest → 'cheapest'; latest expiry → 'longestShelfLife';
 * min delivery days → 'fastest'; else 'inStock'. Cheapest and longest shelf life go to one row each.
 */
export function offerHighlights(offers = []) {
  const out = {}
  if (!offers.length) return out
  const cheap = cheapestOffer(offers) ?? [...offers].sort((a, b) => a.priceHalalas - b.priceHalalas)[0]
  let longest = null
  for (const o of offers) if (o.id !== cheap.id && o.expiry && (!longest || o.expiry > longest.expiry)) longest = o
  const minDays = Math.min(...offers.map((o) => o.deliveryDays ?? 99))
  for (const o of offers) {
    if (o.id === cheap.id) out[o.id] = 'cheapest'
    else if (longest && o.id === longest.id && (!cheap.expiry || longest.expiry > cheap.expiry)) out[o.id] = 'longestShelfLife'
    else if ((o.deliveryDays ?? 99) === minDays) out[o.id] = 'fastest'
    else out[o.id] = 'inStock'
  }
  return out
}

/** Offers of a product sorted by price (then faster delivery, then id). */
export const sortOffers = (offers) => [...offers].sort((a, b) => a.priceHalalas - b.priceHalalas || (a.deliveryDays ?? 99) - (b.deliveryDays ?? 99) || a.id.localeCompare(b.id))

/** Days the stock lasts (floor), null without sales. */
export const coverDays = (qty, avgDaily) => (avgDaily > 0 ? Math.max(0, Math.floor(qty / avgDaily)) : null)

/**
 * The assistant's advice on the Product page (map §2.4): today + floor((stock + qty) / avgDaily) − safety days, and the
 * saving of the cheapest offer against the last buy price for that qty (null when not cheaper or no history).
 */
export function marketAdvice({ qty, stock, avgDaily, safetyDays = 7, today, cheapestHalalas, lastHalalas }) {
  const lasts = avgDaily > 0 ? Math.floor((stock + qty) / avgDaily) - safetyDays : null
  const saving = lastHalalas != null && cheapestHalalas != null && lastHalalas > cheapestHalalas ? (lastHalalas - cheapestHalalas) * qty : null
  return { qty, untilDate: lasts != null ? addDays(today, Math.max(0, lasts)) : null, savingHalalas: saving }
}

/** The top open reorder card of a branch (biggest effect first, then newest). */
export function topReorder(recs = [], branchId) {
  return (
    recs
      .filter((r) => r.type === 'reorder' && r.status === 'open' && (!branchId || r.branchId === branchId))
      .sort((a, b) => (b.effect?.profitHalalas ?? 0) - (a.effect?.profitHalalas ?? 0) || String(b.createdAt).localeCompare(String(a.createdAt)))[0] ?? null
  )
}

/**
 * Who approves a market PO the user places (decisions 44 / 47): the step-1 approver, or the second approver when the
 * user IS the step-1 approver (a creator never approves their own order). → userId | null.
 */
export function marketApproverId(thresholds = {}, userId) {
  const first = thresholds.approverUserId ?? null
  const second = thresholds.secondApproverUserId ?? null
  if (first && userId && first === userId && second && second !== userId) return second
  return first
}

/**
 * The cart for display (map §2.5): lines joined with offers and products, grouped by provider (bigger subtotal first,
 * as checkout numbers the POs). A line is `gone` when its offer can't cover the qty any more (sold out, below its
 * minimum, or more than available). VAT is computed per provider (= per PO) and summed, to match the PO totals.
 */
export function cartView({ cart, offers = [], productsById = {}, providersById = {}, today }) {
  const byId = new Map(offers.map((o) => [o.id, o]))
  const groups = new Map()
  let missing = 0
  for (const line of cart?.lines ?? []) {
    const offer = byId.get(line.offerId)
    const product = offer && productsById[offer.productId]
    if (!offer || !product) {
      missing += 1
      continue
    }
    const gone = !isLiveOffer(offer) || line.qty > offer.available || line.qty < (offer.minQty ?? 1)
    const g = groups.get(offer.providerId) ?? { providerId: offer.providerId, provider: providersById[offer.providerId] ?? null, lines: [], netHalalas: 0, maxDeliveryDays: 0, minDeliveryDays: Infinity }
    const net = Math.round(line.qty * offer.priceHalalas)
    g.lines.push({ offerId: line.offerId, qty: line.qty, offer, product, netHalalas: net, gone })
    g.netHalalas += net
    g.maxDeliveryDays = Math.max(g.maxDeliveryDays, offer.deliveryDays ?? 0)
    g.minDeliveryDays = Math.min(g.minDeliveryDays, offer.deliveryDays ?? 0)
    groups.set(offer.providerId, g)
  }
  const list = [...groups.values()]
    .sort((a, b) => b.netHalalas - a.netHalalas || a.providerId.localeCompare(b.providerId))
    .map((g) => ({
      ...g,
      minDeliveryDays: Number.isFinite(g.minDeliveryDays) ? g.minDeliveryDays : 0,
      deliverDate: today ? addDays(today, g.maxDeliveryDays) : null,
      vatHalalas: vat(g.netHalalas),
    }))
  const netHalalas = list.reduce((s, g) => s + g.netHalalas, 0)
  const vatHalalas = list.reduce((s, g) => s + g.vatHalalas, 0)
  const lines = list.flatMap((g) => g.lines)
  return {
    groups: list,
    lineCount: lines.length,
    productCount: new Set(lines.map((l) => l.product.id)).size,
    providerCount: list.length,
    netHalalas, vatHalalas, totalHalalas: netHalalas + vatHalalas,
    hasGone: missing > 0 || lines.some((l) => l.gone),
    missing,
  }
}

/** Quantity for "add to cart" from a card: the current cart qty + the offer's minimum, capped at what's available. */
export function addQty(cart, offer) {
  const cur = (cart?.lines ?? []).find((l) => l.offerId === offer.id)?.qty ?? 0
  return Math.min(cur + (offer.minQty ?? 1), offer.available ?? 0)
}

/** Validate the Buy card quantity text → { qty } or { error: 'required' | 'belowMin' | 'aboveAvailable' }. */
export function validateBuyQty(text, offer) {
  const s = String(text ?? '').trim()
  if (!s || !/^\d+$/.test(s) || Number(s) === 0) return { error: 'required' }
  const qty = Number(s)
  if (qty < (offer?.minQty ?? 1)) return { error: 'belowMin' }
  if (qty > (offer?.available ?? 0)) return { error: 'aboveAvailable' }
  return { qty }
}

/** Earliest deliver-by date for the given cart groups (same rule as market-core: the slowest provider's fastest offer). */
export function earliestDate(groups = [], today) {
  const days = groups.reduce((m, g) => Math.max(m, g.minDeliveryDays ?? 0), 0)
  return addDays(today, days)
}

/** Payment method of a PO (stored paymentTerms) → the checkout key. */
export const methodOfTerms = (terms) => (terms === 'card' ? 'card' : terms === 'bank' ? 'bank' : 'terms-30')

/** Parse `?pos=PO-1,PO-2` (unique, max 20, doc-number shaped). */
export const parsePoIds = (v) => [...new Set(String(Array.isArray(v) ? v[0] : (v ?? '')).split(',').map((s) => s.trim()).filter((s) => /^PO-\d{4}-\d{2,6}$/.test(s)))].slice(0, 20)
