// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Recommendations: the open cards come from the real engine (src/lib/domain/assistant.js) on the seeded stock;
// history (64 decided in the last 30 days) = 8 hand-written rows + generated ones.
import { t, addDays, TODAY, prng, pad } from '../lib.mjs'

const OPEN_PO = ['approved', 'accepted', 'preparing', 'shipped', 'pending-approval']
/** Branches that sell on the market (Al Malaz doesn't sell). */
export const SELLABLE_BRANCH_IDS = ['br-nakheel', 'br-olaya']

/**
 * Engine inputs derived from the records (decision 6.37):
 *   lastBuyPrice({ branchId, asOf }) = the line price of the latest non-draft, non-cancelled PO created at or before `asOf`
 *                                      (the card's createdAt), the branch's own PO first, any branch otherwise;
 *   onOrder({ branchId, asOf })      = qty on open POs created at or before `asOf`, optionally per branch;
 *   market                           = marketStats → { sold, available, medianHalalas }.
 */
export function engineContext({ purchaseOrders, marketStats }) {
  const placed = [...purchaseOrders].filter((p) => !['draft', 'cancelled'].includes(p.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const before = (po, asOf) => !asOf || po.createdAt <= asOf
  const lastBuyPrice = ({ branchId, asOf } = {}) => {
    const any = {}; const own = {}
    for (const po of placed) {
      if (!before(po, asOf)) continue
      for (const l of po.lines) { any[l.productId] = l.priceHalalas; if (po.branchId === branchId) own[l.productId] = l.priceHalalas }
    }
    return { ...any, ...own }
  }
  const onOrder = ({ branchId, asOf } = {}) => {
    const m = {}
    for (const po of purchaseOrders) {
      if (!OPEN_PO.includes(po.status) || (branchId && po.branchId !== branchId) || !before(po, asOf)) continue
      for (const l of po.lines) m[l.productId] = (m[l.productId] ?? 0) + l.qty
    }
    return m
  }
  const market = Object.fromEntries(marketStats.map((s) => [s.productId, { sold: s.sold30d, available: s.available, medianHalalas: s.medianHalalas }]))
  return { lastBuyPrice, onOrder, market }
}

const plural = { box: 'boxes', bag: 'bags', unit: 'units', bottle: 'bottles', roll: 'rolls', piece: 'pieces' }
const listTitle = (qty, p) => t(`List ${qty} ${plural[p.unit.en] ?? p.unit.en} of ${p.name.en}`, `اعرض ${qty} ${p.unit.ar} ${p.name.ar}`)

/**
 * A Figma card that shows other numbers than the engine (decision 6.22): apply the card's qty / price / confidence and
 * rebuild action, effect, why and inputs from them, so every number on the card and in its math agrees.
 * The engine's own values and the reason are kept in inputs.override.
 */
function applyOverride(rec, o, byBatch) {
  const engine = { qty: rec.action.qty, priceHalalas: rec.action.priceHalalas ?? null, confidence: rec.confidence }
  const qty = o.qty ?? rec.action.qty
  const price = o.priceHalalas ?? rec.action.priceHalalas
  const why = rec.why.map((w) => ({ key: w.key, params: { ...w.params } }))
  const at = (key) => why.find((w) => w.key === key)?.params
  let action; let effect; const inputs = { ...rec.inputs, qty }
  if (rec.type === 'reorder') {
    const cost = qty * price
    action = { qty, priceHalalas: price, costHalalas: cost }
    effect = { ...rec.effect }
    if (at('roundedToCarton')) at('roundedToCarton').qty = qty
    if (at('lastBuyPrice')) Object.assign(at('lastBuyPrice'), { priceHalalas: price, costHalalas: cost })
    inputs.lastBuyPriceHalalas = price
  } else if (rec.type === 'list') {
    let left = qty
    const picks = []
    for (const p of rec.inputs.picks) {
      if (left <= 0) break
      const q = Math.min(p.qty, left)
      picks.push({ ...p, qty: q, profitHalalas: q * (price - p.costHalalas) })
      left -= q
    }
    if (left > 0) throw new Error(`applyOverride: card qty ${qty} > engine qty ${rec.action.qty}`)
    const maxCost = Math.max(...picks.map((p) => p.costHalalas))
    const profit = picks.reduce((s, p) => s + p.profitHalalas, 0)
    action = { qty, priceHalalas: price, costHalalas: maxCost }
    effect = { profitHalalas: profit }
    if (at('roundedToCarton')) at('roundedToCarton').qty = qty
    if (at('priceBand')) at('priceBand').priceHalalas = price
    const first = byBatch.get(picks[0].batchId)
    if (at('fefoFirst')) Object.assign(at('fefoFirst'), { batchId: first.id, expiry: first.expiry ?? null })
    Object.assign(inputs, { totalListQty: qty, picks, batchCostHalalas: maxCost, priceHalalas: price, marginPerUnitHalalas: price - maxCost, profitHalalas: profit })
  } else throw new Error(`applyOverride: ${rec.type} not supported`)
  const card = { qty, priceHalalas: price, confidence: o.confidence ?? rec.confidence }
  return {
    ...rec, action, effect, confidence: card.confidence,
    why: why.filter((w) => !(o.priceHalalas != null && w.key === 'priceBelowFloor')),
    inputs: { ...inputs, override: { reason: o.reason, engine, card } },
  }
}

/**
 * Open recommendations. Each Figma card runs the real engine (src/lib/domain/assistant.js) on the seeded stock with the
 * listings that hold stock and the selling branches, as of the card's createdAt for PO prices / qty on order.
 */
export function buildOpenRecs({ recommend, specs, engineListCount, products, batches, listings, thresholds, ctx, fillerPool }) {
  const byId = new Map(products.map((p) => [p.id, p]))
  const byBatch = new Map(batches.map((b) => [b.id, b]))
  const run = ({ productIds, branchId, asOf }) => recommend({
    products: productIds.map((id) => byId.get(id)), batches, market: ctx.market, lastBuyPrice: ctx.lastBuyPrice({ branchId, asOf }),
    onOrder: ctx.onOrder({ branchId, asOf }), thresholds, today: TODAY, branchId, listings, sellableBranchIds: SELLABLE_BRANCH_IDS,
  })
  const out = []
  for (const s of specs) {
    const e = s.engine
    if (!e) { out.push({ ...s.card, id: s.id, title: s.title, status: 'open', createdAt: s.createdAt }); continue } // hand-written card (no engine run)
    let hit = run({ ...e, asOf: s.createdAt })
      .find((r) => r.type === e.type && (!e.batchId || r.batchId === e.batchId) && (!e.cardBranchId || r.branchId === e.cardBranchId))
    if (!hit) throw new Error(`assistant: engine gave no ${e.type} for ${e.productIds} ${e.batchId ?? ''}`)
    if (s.override) hit = applyOverride(hit, s.override, byBatch)
    if (s.marketMedian) hit = { ...hit, inputs: { ...hit.inputs, marketMedianHalalas: ctx.market[hit.productId]?.medianHalalas ?? null } }
    out.push({ ...hit, id: s.id, title: s.title, status: 'open', createdAt: s.createdAt })
  }
  // engine list cards on generated stock (selling branches only: Al Malaz doesn't sell)
  const extra = []
  for (const branchId of SELLABLE_BRANCH_IDS) {
    for (const r of run({ productIds: fillerPool.filter((id) => byId.get(id)?.avgDaily30 > 0), branchId })) if (r.type === 'list') extra.push(r)
  }
  const taken = new Set()
  // modest cards: the smallest listings of at least 20 units, one per product
  const picks = extra.filter((r) => r.action.qty >= 20).sort((a, b) => a.action.qty - b.action.qty || a.productId.localeCompare(b.productId))
    .filter((r) => !taken.has(r.productId) && taken.add(r.productId)).slice(0, engineListCount)
  picks.forEach((r, i) => {
    const p = byId.get(r.productId)
    out.push({
      ...r, id: `rec-${pad(80 + i, 3)}`, status: 'open', createdAt: `${addDays(TODAY, -(i + 2))}T06:00:00+03:00`,
      title: listTitle(r.action.qty, p),
    })
  })
  return out
}

const TITLE = {
  list: (q, p) => listTitle(q, p),
  reorder: (q, p) => t(`Reorder ${q} ${plural[p.unit.en] ?? p.unit.en} of ${p.name.en}`, `اطلب ${q} ${p.unit.ar} ${p.name.ar}`),
  'sell-first': (q, p, b) => t(`Sell batch ${b} first`, `بِع التشغيلة ${b} أول`),
  'drop-price': (q, p, b, d) => t(`Drop ${p.name.en} price by ${d}%`, `نزّل سعر ${p.name.ar} ${d}%`),
  'write-off': (q, p, b) => t(`Write off batch ${b}`, `أتلف التشغيلة ${b}`),
}
const DECIDERS = { list: ['u-reem', 'u-sara'], reorder: ['u-fahad-d', 'u-turki', 'u-reem'], 'sell-first': ['u-reem', 'u-sara'], 'drop-price': ['u-reem'], 'write-off': ['u-saad', 'u-hessa'] }

/** 64 decided recommendations in the last 30 days: the 8 visible ones + 56 generated (≈ 72% accepted or edited). */
export function buildHistory({ visible, products, batches, total = 64 }) {
  const rnd = prng(0x415715)
  const byId = new Map(products.map((p) => [p.id, p]))
  const stocked = batches.filter((b) => b.branchId !== 'br-malaz' && b.priceHalalas)
  const rows = visible.map((v) => ({
    ...v, action: { qty: Number(/\d+/.exec(v.title.en)?.[0] ?? 0) }, effect: { profitHalalas: v.outcome?.profitHalalas ?? 0 },
    confidence: 'high', why: [], inputs: {}, createdAt: `${v.decidedAt.slice(0, 10)}T06:00:00+03:00`,
  }))
  const types = ['list', 'list', 'list', 'reorder', 'reorder', 'sell-first', 'drop-price', 'write-off']
  for (let i = rows.length; i < total; i++) {
    const type = types[rnd.int(0, types.length - 1)]
    const b = stocked[rnd.int(0, stocked.length - 1)]
    const p = byId.get(b.productId)
    const r = rnd.next()
    const status = r < 0.62 ? 'accepted' : r < 0.72 ? 'edited' : r < 0.9 ? 'dismissed' : 'expired'
    const day = addDays(TODAY, -rnd.int(1, 29))
    const qty = type === 'reorder' ? rnd.int(5, 30) * 10 : Math.max(1, Math.min(b.qtyOnHand || 20, rnd.int(2, 20) * 10))
    const d = [10, 15, 20][rnd.int(0, 2)]
    // drop-price: the engine formula, qty × (new price − cost) with new price = round(price × (1 − d/100))
    const newPrice = Math.round(b.priceHalalas * (1 - d / 100))
    const profit = type === 'list' || type === 'sell-first' ? qty * Math.max(0, b.priceHalalas - b.costHalalas) : type === 'drop-price' ? qty * (newPrice - b.costHalalas) : type === 'write-off' ? -qty * b.costHalalas : 0
    const deciders = DECIDERS[type]
    rows.push({
      title: TITLE[type](qty, p, b.id, d), branchId: b.branchId, batchId: type === 'reorder' ? null : b.id, productId: p.id, type,
      decidedBy: status === 'expired' ? null : deciders[rnd.int(0, deciders.length - 1)], status, decidedAt: `${day}T${pad(rnd.int(8, 17), 2)}:${pad(rnd.int(0, 59), 2)}:00+03:00`,
      outcome: status === 'accepted' || status === 'edited' ? { profitHalalas: profit, ...(status === 'edited' ? { editedQty: Math.round(qty * 0.8) } : {}) } : null,
      action: { qty, ...(type === 'drop-price' ? { discountPct: d, priceHalalas: newPrice } : {}) }, effect: { profitHalalas: profit }, confidence: ['high', 'medium', 'low'][rnd.int(0, 2)],
      why: [], inputs: {}, createdAt: `${addDays(day, -rnd.int(0, 2))}T06:00:00+03:00`, generated: true,
    })
  }
  return rows.sort((a, b) => a.decidedAt.localeCompare(b.decidedAt)).map((r, i) => ({ id: `rec-${pad(i + 1, 3)}`, ...r }))
}

