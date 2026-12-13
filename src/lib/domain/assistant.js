/**
 * Smart assistant: the rule-based recommendation engine. One pure function, no IO, no clock.
 *
 * Every recommendation:
 *   { id, type, productId, batchId?, branchId, action {qty, priceHalalas?, discountPct?, costHalalas?},
 *     effect {profitHalalas, lossIfUnsoldHalalas?}, confidence 'high'|'medium'|'low',
 *     why [{ key, params }], inputs {…every number used}, status 'open', createdAt }
 * Money is integer halalas. `lossIfUnsoldHalalas` is a positive amount (the UI shows it with a minus).
 *
 * Rules (thresholds come from Settings › Assistant thresholds; a product may override leadTimeDays / minMarginPct):
 *   avgDaily     = product.avgDaily30
 *   stock        = Σ qtyOnHand of the product's live batches (not expired, not written off; in options.branchId if given)
 *   targetQty    = targetCoverDays × avgDaily;   safetyQty = safetyStockDays × avgDaily
 *   surplus      = floor(stock − targetQty − safetyQty)
 *   coverDays    = stock / avgDaily
 *
 *   list       surplus > 0 and market demand > 0.
 *              demand = max(0, market.sold − market.available)  (what buyers took that the market can't supply now)
 *              qty    = floor(min(surplus, demand) / cartonSize) × cartonSize, taken FEFO (fefo.allocate)
 *              floor price   = round(max pick cost × (1 + minMarginPct / 100))
 *              ceiling price = market median
 *              price  = median × (1 − listUndercutPct / 100) (default 4%, to sell faster than the median),
 *                       rounded to the nearest 0.50 SAR, kept inside [floor, ceiling]
 *                       (rounding down to a 0.50 step when it would pass the ceiling).
 *                       If the band is inverted (ceiling < floor) the price is the median and the loss/thin margin
 *                       is shown (why 'priceBelowFloor'), confidence low. No median → the floor.
 *              profit = Σ pick qty × (price − pick cost)
 *   reorder    coverDays < leadTime + safetyDays (or no stock with sales).
 *              qty = ceil(((targetCoverDays + leadTime + safetyDays) × avgDaily − stock − onOrder) / cartonSize) × cartonSize
 *              cost = qty × lastBuyPrice.  profit = margin protected during the stock-out gap:
 *              round(max(0, leadTime − coverDays) × avgDaily) × (sell price − lastBuyPrice), never below 0.
 *   near expiry  live batches with daysToExpiry ≤ nearExpiryWindowDays. Demand is served FEFO, so a batch can sell
 *              sellable = clamp(avgDaily × daysLeft − qty of earlier-expiring batches, 0, qty);  leftover = qty − sellable.
 *     drop-price leftover > 0 and daysLeft ≤ dropPriceWithinDays (default 30). Discount by leftover share:
 *              ≥ 50% → 20%, ≥ 25% → 15%, else 10%, capped at maxNearExpiryDiscountPct.
 *              "if sold" profit = qty × (new price − cost); "if not sold" loss = qty × cost.
 *     sell-first otherwise, when leftover > 0 or a later-expiring batch of the same product exists.
 *              profit = qty × (price − cost); lossIfUnsold = leftover × cost when leftover > 0.
 *   write-off  expired batches (expiry < today) with stock: loss = qty × cost.
 *
 * Confidence (documented, deterministic):
 *   checks  dataOk = avgDaily30 > 0 and avgDaily90 > 0 (both windows have data)
 *           stable = |avgDaily30 − avgDaily90| / avgDaily90 ≤ 15%
 *           list:    deep  = market.sold ≥ 2 × listed qty (the market absorbs twice what we add)
 *           reorder: priced = a last buy price is known
 *   list / reorder: high when all three pass, medium when two pass, low otherwise; list with an inverted band → low.
 *   sell-first: high when leftover = 0 and dataOk and stable; low when leftover > 0; else medium.
 *   drop-price: medium when dataOk (no price-elasticity data, so never high), else low.
 *   write-off: high (the batch has expired).
 */
import { allocate, sortFefo, isExpired, daysToExpiry } from './fefo.js'
import { shouldAutoApprove } from './po-status.js'

export { shouldAutoApprove }

export const DEFAULT_THRESHOLDS = {
  targetCoverDays: 30,
  leadTimeDays: 3,
  safetyStockDays: 7,
  nearExpiryWindowDays: 90,
  minMarginPct: 8,
  maxNearExpiryDiscountPct: 25,
  autoApprovePoUnderHalalas: 2000000,
  listUndercutPct: 4,
  dropPriceWithinDays: 30,
  stableTrendPct: 15,
}

const TYPE_ORDER = ['write-off', 'drop-price', 'sell-first', 'reorder', 'list']
const STEP = 50 // price step: 0.50 SAR

const r1 = (n) => (n == null || !Number.isFinite(n) ? null : Math.round(n * 10) / 10)

/** Rule: high when ≥ 3 checks pass, medium at 2, low otherwise. */
export function confidenceFrom(passed) {
  return passed >= 3 ? 'high' : passed === 2 ? 'medium' : 'low'
}

/**
 * Rule: price inside [floor, ceiling]: median × (1 − undercutPct/100) rounded to the nearest 0.50 SAR,
 * rounded down to a 0.50 step if that passes the ceiling, raised to the floor if below it.
 * Inverted band (ceiling < floor) → the ceiling (market median). No ceiling → the floor.
 */
export function pickListPrice({ floor, ceiling, undercutPct = DEFAULT_THRESHOLDS.listUndercutPct }) {
  if (ceiling == null) return floor
  if (ceiling < floor) return ceiling
  let p = Math.round((ceiling * (1 - undercutPct / 100)) / STEP) * STEP
  if (p > ceiling) p = Math.floor(ceiling / STEP) * STEP
  return Math.max(p, floor)
}

/** Rule: drop-price discount by leftover share: ≥ 50% → 20, ≥ 25% → 15, else 10; capped at maxPct. */
export function nearExpiryDiscount(leftover, qty, maxPct = DEFAULT_THRESHOLDS.maxNearExpiryDiscountPct) {
  const share = qty > 0 ? leftover / qty : 0
  const d = share >= 0.5 ? 20 : share >= 0.25 ? 15 : 10
  return Math.min(d, maxPct)
}

function trendChecks(p, stablePct) {
  const a30 = p.avgDaily30 ?? 0
  const a90 = p.avgDaily90 ?? 0
  const dataOk = a30 > 0 && a90 > 0
  const drift = dataOk ? Math.abs(a30 - a90) / a90 : null
  return { dataOk, stable: dataOk && drift <= stablePct / 100, drift }
}

/**
 * Build the open recommendations for every product (types: list, reorder, sell-first, drop-price, write-off).
 * See the module comment for every formula. Output is sorted by type (write-off, drop-price, sell-first, reorder, list),
 * then by the products' input order. options.branchId limits batches (and so stock) to one branch.
 */
export function recommend({ products = [], batches = [], market = {}, lastBuyPrice = {}, onOrder = {}, thresholds = {}, today, branchId } = {}) {
  if (!today) throw new TypeError('recommend: today is required')
  const t = { ...DEFAULT_THRESHOLDS, ...stripNullish(thresholds) }
  const out = []

  products.forEach((p, order) => {
    const mine = batches.filter((b) => b.productId === p.id && b.status !== 'written-off' && (!branchId || b.branchId === branchId))
    const expired = mine.filter((b) => isExpired(b, today))
    const live = sortFefo(mine.filter((b) => !isExpired(b, today)))

    const avgDaily = p.avgDaily30 ?? 0
    const lead = p.leadTimeDays ?? t.leadTimeDays
    const safetyDays = t.safetyStockDays
    const cover = t.targetCoverDays
    const carton = Math.max(1, p.cartonSize ?? 1)
    const minMarginPct = p.minMarginPct ?? t.minMarginPct
    const stock = live.reduce((s, b) => s + (b.qtyOnHand ?? 0), 0)
    const targetQty = cover * avgDaily
    const safetyQty = safetyDays * avgDaily
    const surplus = Math.floor(stock - targetQty - safetyQty)
    const coverDays = avgDaily > 0 ? stock / avgDaily : null
    const trend = trendChecks(p, t.stableTrendPct)
    const home = branchId ?? live[0]?.branchId ?? mine[0]?.branchId ?? null
    const base = {
      productId: p.id, stock, avgDaily30: avgDaily, avgDaily90: p.avgDaily90 ?? null, trendPct: p.trendPct ?? null,
      targetCoverDays: cover, safetyStockDays: safetyDays, leadTimeDays: lead, cartonSize: carton,
      targetQty: r1(targetQty), safetyQty: r1(safetyQty), coverDays: r1(coverDays),
    }
    const rec = (type, fields) => out.push({
      id: `rec-${type}-${p.id}${fields.batchId ? `-${fields.batchId}` : ''}`,
      type, productId: p.id, ...fields, status: 'open', createdAt: today, _o: order,
    })

    // write-off: expired batches
    for (const b of sortFefo(expired)) {
      const qty = b.qtyOnHand ?? 0
      if (qty <= 0) continue
      const cost = qty * (b.costHalalas ?? 0)
      rec('write-off', {
        batchId: b.id, branchId: b.branchId ?? home,
        action: { qty, costHalalas: cost },
        effect: { profitHalalas: -cost },
        confidence: 'high',
        why: [{ key: 'expired', params: { batchId: b.id, expiry: b.expiry, daysAgo: -daysToExpiry(b, today) } }],
        inputs: { ...base, batchId: b.id, qty, expiry: b.expiry, batchCostHalalas: b.costHalalas ?? 0, lossHalalas: cost },
      })
    }

    // near expiry: drop-price or sell-first, demand served FEFO
    let ahead = 0
    for (let i = 0; i < live.length; i++) {
      const b = live[i]
      const qty = b.qtyOnHand ?? 0
      const days = daysToExpiry(b, today)
      const aheadBefore = ahead
      ahead += qty
      if (days == null || days > t.nearExpiryWindowDays || qty <= 0) continue
      const capacity = avgDaily * days
      const sellable = Math.max(0, Math.min(qty, Math.floor(capacity - aheadBefore)))
      const leftover = qty - sellable
      const cost = b.costHalalas ?? 0
      const price = b.priceHalalas ?? 0
      const binputs = {
        ...base, batchId: b.id, qty, expiry: b.expiry, daysToExpiry: days, aheadQty: aheadBefore,
        sellableBeforeExpiry: sellable, leftover, batchCostHalalas: cost, batchPriceHalalas: price,
        nearExpiryWindowDays: t.nearExpiryWindowDays,
      }
      const whyBase = [
        { key: 'expiresIn', params: { batchId: b.id, days, expiry: b.expiry } },
        { key: 'paceBeforeExpiry', params: { avgDaily, days, sellable, leftover } },
      ]
      if (leftover > 0 && days <= t.dropPriceWithinDays) {
        const discountPct = nearExpiryDiscount(leftover, qty, t.maxNearExpiryDiscountPct)
        const newPrice = Math.round(price * (1 - discountPct / 100))
        const ifSold = qty * (newPrice - cost)
        const ifNot = qty * cost
        rec('drop-price', {
          batchId: b.id, branchId: b.branchId ?? home,
          action: { qty, priceHalalas: newPrice, discountPct },
          effect: { profitHalalas: ifSold, lossIfUnsoldHalalas: ifNot },
          confidence: trend.dataOk ? 'medium' : 'low',
          why: [
            ...whyBase,
            { key: 'discount', params: { discountPct, maxDiscountPct: t.maxNearExpiryDiscountPct, fromHalalas: price, toHalalas: newPrice } },
            newPrice < cost
              ? { key: 'underCost', params: { byHalalas: cost - newPrice, costHalalas: cost } }
              : { key: 'aboveCost', params: { byHalalas: newPrice - cost, costHalalas: cost } },
            { key: 'ifSoldVsNot', params: { ifSoldHalalas: ifSold, ifNotSoldHalalas: -ifNot } },
          ],
          inputs: { ...binputs, maxNearExpiryDiscountPct: t.maxNearExpiryDiscountPct, discountPct, newPriceHalalas: newPrice, ifSoldHalalas: ifSold, lossIfUnsoldHalalas: ifNot },
        })
        continue
      }
      const later = live.slice(i + 1).find((o) => o.expiry == null || daysToExpiry(o, today) > days)
      if (leftover === 0 && !later) continue
      const profit = qty * (price - cost)
      rec('sell-first', {
        batchId: b.id, branchId: b.branchId ?? home,
        action: { qty, priceHalalas: price },
        effect: leftover > 0 ? { profitHalalas: profit, lossIfUnsoldHalalas: leftover * cost } : { profitHalalas: profit },
        confidence: leftover > 0 ? 'low' : trend.dataOk && trend.stable ? 'high' : 'medium',
        why: [
          ...whyBase,
          ...(later ? [{ key: 'newerBatch', params: { batchId: later.id, days: daysToExpiry(later, today) } }] : []),
          ...(leftover > 0 ? [{ key: 'slowSales', params: { avgDaily } }] : []),
        ],
        inputs: { ...binputs, laterBatchId: later?.id ?? null, profitHalalas: profit },
      })
    }

    // reorder
    const unitCost = lastBuyPrice[p.id] ?? null
    const ordered = onOrder[p.id] ?? 0
    if (avgDaily > 0 && coverDays < lead + safetyDays) {
      const needRaw = (cover + lead + safetyDays) * avgDaily - stock - ordered
      const qty = needRaw > 0 ? Math.ceil(needRaw / carton) * carton : 0
      if (qty > 0) {
        const sellPrice = live[0]?.priceHalalas ?? null
        const gapDays = Math.max(0, lead - coverDays)
        const gapUnits = Math.round(gapDays * avgDaily)
        const protectedProfit = unitCost != null && sellPrice != null ? Math.max(0, gapUnits * (sellPrice - unitCost)) : 0
        const passed = [trend.dataOk, trend.stable, unitCost != null].filter(Boolean).length
        rec('reorder', {
          branchId: home,
          action: { qty, ...(unitCost != null ? { priceHalalas: unitCost, costHalalas: qty * unitCost } : {}) },
          effect: { profitHalalas: protectedProfit },
          confidence: confidenceFrom(passed),
          why: [
            { key: 'coverBelowLead', params: { stock, avgDaily, coverDays: r1(coverDays), leadTimeDays: lead, safetyStockDays: safetyDays } },
            { key: 'reorderFormula', params: { targetCoverDays: cover, leadTimeDays: lead, safetyStockDays: safetyDays, avgDaily, stock, onOrder: ordered, need: r1(needRaw) } },
            { key: 'roundedToCarton', params: { qty, cartonSize: carton } },
            ...(unitCost != null ? [{ key: 'lastBuyPrice', params: { priceHalalas: unitCost, costHalalas: qty * unitCost } }] : []),
          ],
          inputs: { ...base, onOrder: ordered, needQty: r1(needRaw), qty, lastBuyPriceHalalas: unitCost, sellPriceHalalas: sellPrice, gapDays: r1(gapDays), gapUnits, protectedProfitHalalas: protectedProfit },
        })
      }
    }

    // list
    const m = market[p.id]
    if (surplus > 0 && m) {
      const demand = Math.max(0, (m.sold ?? 0) - (m.available ?? 0))
      const want = Math.floor(Math.min(surplus, demand) / carton) * carton
      if (want > 0) {
        const { picks } = allocate(live, want, { today })
        const qty = Math.floor(picks.reduce((s, x) => s + x.qty, 0) / carton) * carton
        if (qty > 0) {
          const trimmed = trimPicks(picks, qty)
          const byId = new Map(live.map((b) => [b.id, b]))
          const maxCost = Math.max(...trimmed.map((x) => byId.get(x.batchId).costHalalas ?? 0))
          const floor = Math.round((maxCost * (100 + minMarginPct)) / 100)
          const median = m.medianHalalas ?? p.marketMedianHalalas ?? null
          const price = pickListPrice({ floor, ceiling: median, undercutPct: t.listUndercutPct })
          const inverted = median != null && median < floor
          const pickRows = trimmed.map((x) => {
            const b = byId.get(x.batchId)
            return { batchId: x.batchId, qty: x.qty, costHalalas: b.costHalalas ?? 0, expiry: b.expiry ?? null, branchId: b.branchId ?? null, profitHalalas: x.qty * (price - (b.costHalalas ?? 0)) }
          })
          const profit = pickRows.reduce((s, x) => s + x.profitHalalas, 0)
          const deep = (m.sold ?? 0) >= 2 * qty
          const passed = [trend.dataOk, trend.stable, deep].filter(Boolean).length
          const first = pickRows[0]
          rec('list', {
            batchId: first.batchId, branchId: branchId ?? first.branchId ?? home,
            action: { qty, priceHalalas: price, costHalalas: maxCost },
            effect: { profitHalalas: profit },
            confidence: inverted || median == null ? 'low' : confidenceFrom(passed),
            why: [
              { key: 'coverAboveTarget', params: { stock, coverDays: r1(coverDays), targetCoverDays: cover } },
              { key: 'surplusFormula', params: { stock, targetQty: r1(targetQty), safetyQty: r1(safetyQty), surplus } },
              { key: 'marketDemand', params: { sold: m.sold ?? 0, available: m.available ?? 0, demand } },
              { key: 'roundedToCarton', params: { qty, cartonSize: carton } },
              { key: 'fefoFirst', params: { batchId: first.batchId, expiry: first.expiry } },
              { key: 'priceBand', params: { floorHalalas: floor, ceilingHalalas: median, priceHalalas: price, minMarginPct } },
              ...(inverted ? [{ key: 'priceBelowFloor', params: { floorHalalas: floor, priceHalalas: price } }] : []),
              ...(p.trendPct != null ? [{ key: 'trend', params: { trendPct: p.trendPct } }] : []),
            ],
            inputs: {
              ...base, surplus, marketSold: m.sold ?? 0, marketAvailable: m.available ?? 0, marketDemand: demand,
              marketMedianHalalas: median, qty, picks: pickRows, batchCostHalalas: maxCost, minMarginPct,
              floorHalalas: floor, ceilingHalalas: median, listUndercutPct: t.listUndercutPct, priceHalalas: price,
              marginPerUnitHalalas: price - maxCost, profitHalalas: profit,
            },
          })
        }
      }
    }
  })

  return out
    .sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || a._o - b._o)
    .map(({ _o, ...r }) => r)
}

function trimPicks(picks, qty) {
  let left = qty
  const out = []
  for (const p of picks) {
    if (left <= 0) break
    const q = Math.min(p.qty, left)
    out.push({ batchId: p.batchId, qty: q })
    left -= q
  }
  return out
}

function stripNullish(o) {
  return Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v != null))
}
