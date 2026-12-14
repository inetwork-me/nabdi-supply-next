/**
 * Sales orders: pure rules shared by the Sales orders module, Listings, the Dashboard and the server writes.
 * Reservation rule (decision 49): an SO reserves stock when it is accepted, FEFO then FIFO; a new order only shows
 * the plan. Money in halalas.
 */
import { allocate } from './fefo'
import { listedByBatch } from './assistant'
import { listingForLine, HOLDING } from './listings'
export { soDisplayStatus } from './dashboard'

/**
 * FEFO→FIFO picks for every line of an SO in its branch. Units held by listings are off limits, except the hold of
 * the listing the line was bought from (that hold is what the buyer bought). Lines are planned in order, so two
 * lines of one product don't take the same units.
 * @returns {{lines: {lineIndex:number, listingId:string|null, picks:{batchId:string, qty:number}[], shortfall:number}[], shortfall:number}}
 */
export function planSoPicks(so, { batches = [], listings = [], today }) {
  const taken = new Map()
  const lines = (so.lines ?? []).map((line, lineIndex) => {
    const own = listingForLine(line, so, listings)
    const others = listings.filter((l) => HOLDING.includes(l.status) && l.id !== own?.id)
    const pool = batches.filter((b) => b.productId === line.productId && b.branchId === so.branchId)
    const held = listedByBatch(pool, others)
    // Express "held by other listings" and "taken by earlier lines" as extra reserved units, so allocate() skips them.
    const view = pool.map((b) => ({ ...b, qtyReserved: (b.qtyReserved ?? 0) + (held.get(b.id) ?? 0) + (taken.get(b.id) ?? 0) }))
    // Order of preference: the batches of the listing the line was bought from, then the line's own batch, then any
    // other stock FEFO→FIFO (decision 49).
    const tiers = [own?.batchIds ?? [], line.batchId ? [line.batchId] : []]
    const used = new Set()
    const picks = []
    let need = line.qty
    const run = (rows) => {
      if (need <= 0 || !rows.length) return
      const r = allocate(rows, need, { today, branchId: so.branchId })
      picks.push(...r.picks)
      need = r.shortfall
    }
    for (const ids of tiers) {
      run(view.filter((b) => ids.includes(b.id) && !used.has(b.id)))
      ids.forEach((id) => used.add(id))
    }
    run(view.filter((b) => !used.has(b.id)))
    for (const p of picks) taken.set(p.batchId, (taken.get(p.batchId) ?? 0) + p.qty)
    return { lineIndex, listingId: own?.id ?? null, picks, shortfall: Math.max(0, need) }
  })
  return { lines, shortfall: lines.reduce((s, l) => s + l.shortfall, 0) }
}

/**
 * Picks of a stored line: lines[].picks (Wave 4 accepts) or, for seed orders, the single batchId with the line qty.
 */
export function picksOf(line) {
  if (Array.isArray(line.picks) && line.picks.length) return line.picks
  return line.batchId ? [{ batchId: line.batchId, qty: line.qty }] : []
}

/**
 * Reply window of a new order: replyBy = so.replyBy ?? createdAt + soReplyHours. `at` is the business now (ISO).
 * No auto-cancel in v1 (the app clock is frozen; decision 49): a late order can still be accepted or declined.
 * @returns {{replyBy:string|null, minutesLeft:number|null, late:boolean}}
 */
export function replyWindow(so, { at, replyHours = 4 } = {}) {
  if (so.status !== 'new' || !(so.replyBy || so.createdAt)) return { replyBy: null, minutesLeft: null, late: false }
  const by = so.replyBy ? new Date(so.replyBy) : new Date(new Date(so.createdAt).getTime() + replyHours * 3600000)
  const minutesLeft = at ? Math.round((by - new Date(at)) / 60000) : null
  return { replyBy: by.toISOString(), minutesLeft, late: minutesLeft != null && minutesLeft < 0 }
}

export const soNet = (so) => (so.lines ?? []).reduce((s, l) => s + Math.round(l.qty * l.priceHalalas), 0)

/**
 * Sales over the last `days` days up to today and the period before it (map §3, Listings stat 2 = Sales orders stat 3):
 * orders accepted in the period (status accepted → delivered, by acceptedAt); net before VAT, profit at batch cost of
 * the picks, margin %. `batchesById` gives the cost of each pick.
 */
export function salesSummary(sos = [], batchesById = {}, { today, days = 30, branchIds = null } = {}) {
  const end = new Date(`${today}T23:59:59+03:00`)
  const start = new Date(end.getTime() - days * 86400000)
  const prevStart = new Date(start.getTime() - days * 86400000)
  const inScope = (so) => !branchIds || branchIds.includes(so.branchId)
  const sold = sos.filter((so) => inScope(so) && ['accepted', 'preparing', 'shipped', 'delivered'].includes(so.status) && so.acceptedAt)
  const sum = (from, to) => {
    let net = 0
    let cost = 0
    for (const so of sold) {
      const t = new Date(so.acceptedAt)
      if (t <= from || t > to) continue
      for (const l of so.lines ?? []) {
        net += Math.round(l.qty * l.priceHalalas)
        for (const p of picksOf(l)) cost += p.qty * (batchesById[p.batchId]?.costHalalas ?? 0)
      }
    }
    return { net, profit: net - cost }
  }
  const cur = sum(start, end)
  const prev = sum(prevStart, start)
  return {
    net: cur.net, prevNet: prev.net,
    deltaPct: prev.net ? Math.round(((cur.net - prev.net) / prev.net) * 1000) / 10 : null,
    profit: cur.profit, marginPct: cur.net ? Math.round((cur.profit / cur.net) * 1000) / 10 : null,
  }
}

/** Next shipment number: SHP- + 5 digits after the highest numeric shipping.trackingNo (free text otherwise). */
export function nextShipmentNo(sos = []) {
  const max = sos.reduce((m, so) => {
    const n = /^SHP-(\d+)$/.exec(so.shipping?.trackingNo ?? '')
    return n ? Math.max(m, Number(n[1])) : m
  }, 0)
  return `SHP-${String(max + 1).padStart(5, '0')}`
}
