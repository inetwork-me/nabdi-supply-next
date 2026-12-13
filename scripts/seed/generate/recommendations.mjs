// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Recommendations: the open cards come from the real engine (src/lib/domain/assistant.js) on the seeded stock;
// history (64 decided in the last 30 days) = 8 hand-written rows + generated ones.
import { t, addDays, TODAY, prng, pad } from '../lib.mjs'

const OPEN_PO = ['approved', 'accepted', 'preparing', 'shipped', 'pending-approval']

/** Engine inputs derived from the records: last PO price per product, qty on order (optionally per branch), market stats. */
export function engineContext({ purchaseOrders, marketStats }) {
  const lastBuyPrice = {}
  for (const po of [...purchaseOrders].filter((p) => !['draft', 'cancelled'].includes(p.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    for (const l of po.lines) lastBuyPrice[l.productId] = l.priceHalalas
  }
  const onOrder = (branchId) => {
    const m = {}
    for (const po of purchaseOrders) {
      if (!OPEN_PO.includes(po.status) || (branchId && po.branchId !== branchId)) continue
      for (const l of po.lines) m[l.productId] = (m[l.productId] ?? 0) + l.qty
    }
    return m
  }
  const market = Object.fromEntries(marketStats.map((s) => [s.productId, { sold: s.sold30d, available: s.available, medianHalalas: s.medianHalalas }]))
  return { lastBuyPrice, onOrder, market }
}

const plural = { box: 'boxes', bag: 'bags', unit: 'units', bottle: 'bottles', roll: 'rolls', piece: 'pieces' }
const listTitle = (qty, p) => t(`List ${qty} ${plural[p.unit.en] ?? p.unit.en} of ${p.name.en}`, `اعرض ${qty} ${p.unit.ar} ${p.name.ar}`)

const merge = (base, patch) => {
  const out = { ...base }
  for (const [k, v] of Object.entries(patch)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? { ...base[k], ...v } : v
  }
  return out
}

export function buildOpenRecs({ recommend, specs, engineListCount, products, batches, thresholds, ctx, fillerPool }) {
  const byId = new Map(products.map((p) => [p.id, p]))
  const run = ({ productIds, branchId }) => recommend({
    products: productIds.map((id) => byId.get(id)), batches, market: ctx.market, lastBuyPrice: ctx.lastBuyPrice,
    onOrder: ctx.onOrder(branchId), thresholds, today: TODAY, branchId,
  })
  const out = []
  for (const s of specs) {
    let base = {}
    if (s.engine) {
      const hit = run(s.engine).find((r) => r.type === s.engine.type && (!s.engine.batchId || r.batchId === s.engine.batchId))
      if (!hit) throw new Error(`assistant: engine gave no ${s.engine.type} for ${s.engine.productIds} ${s.engine.batchId ?? ''}`)
      base = hit
    }
    out.push(merge({ ...base, id: s.id, title: s.title, status: 'open', createdAt: s.createdAt }, s.patch))
  }
  // engine list cards on generated stock (Al Nakheel / Al Olaya only: Al Malaz doesn't sell)
  const extra = []
  for (const branchId of ['br-nakheel', 'br-olaya']) {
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
    const profit = type === 'list' || type === 'sell-first' ? qty * Math.max(0, b.priceHalalas - b.costHalalas) : type === 'drop-price' ? -Math.round(qty * b.priceHalalas * d / 100) : type === 'write-off' ? -qty * b.costHalalas : 0
    const deciders = DECIDERS[type]
    rows.push({
      title: TITLE[type](qty, p, b.id, d), branchId: b.branchId, batchId: type === 'reorder' ? null : b.id, productId: p.id, type,
      decidedBy: status === 'expired' ? null : deciders[rnd.int(0, deciders.length - 1)], status, decidedAt: `${day}T${pad(rnd.int(8, 17), 2)}:${pad(rnd.int(0, 59), 2)}:00+03:00`,
      outcome: status === 'accepted' || status === 'edited' ? { profitHalalas: profit, ...(status === 'edited' ? { editedQty: Math.round(qty * 0.8) } : {}) } : null,
      action: { qty, ...(type === 'drop-price' ? { discountPct: d } : {}) }, effect: { profitHalalas: profit }, confidence: ['high', 'medium', 'low'][rnd.int(0, 2)],
      why: [], inputs: {}, createdAt: `${addDays(day, -rnd.int(0, 2))}T06:00:00+03:00`, generated: true,
    })
  }
  return rows.sort((a, b) => a.decidedAt.localeCompare(b.decidedAt)).map((r, i) => ({ id: `rec-${pad(i + 1, 3)}`, ...r }))
}

