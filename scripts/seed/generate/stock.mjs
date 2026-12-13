// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Generated batches: fill the three branches up to 126 batches in stock and the branch stock values at cost
// (612,000 / 438,000 / 234,000 SAR, DATA_MODEL §3.12). Only catalogue products without a Figma stock story are used.
import { H, sar, addDays, TODAY, toHijri, prng } from '../lib.mjs'

export const BATCH_TARGET = 126
export const BRANCH_TARGETS = { 'br-nakheel': sar(612000), 'br-olaya': sar(438000), 'br-malaz': sar(234000) }
const SHARE = { 'br-nakheel': 0.37, 'br-olaya': 0.33, 'br-malaz': 0.3 }
const NEAR_EXPIRY_FILLER = 8 // Near-expiry tab: 14 near (6 hand-written) + 3 expired

/** Products the generator may stock (filler catalogue + a few seen ones whose stock has no Figma story). */
export const FILLER_POOL = [
  'prd-syringes-10', 'prd-insulin-syringes', 'prd-iv-set', 'prd-ringer-500', 'prd-urine-bag', 'prd-foley-16', 'prd-oxygen-mask',
  'prd-nasal-cannula', 'prd-nebulizer-mask', 'prd-elastic-bandage', 'prd-cotton-roll', 'prd-povidone', 'prd-sanitizer', 'prd-chlorhexidine',
  'prd-isolation-gown', 'prd-shoe-covers', 'prd-face-shield', 'prd-n95', 'prd-ecg-electrodes', 'prd-lancets', 'prd-pulse-oximeter',
  'prd-sharps-5l', 'prd-bed-paper', 'prd-dressing-pads', 'prd-suction-catheter', 'prd-steri-bags', 'prd-syringes-3', 'prd-latex-m',
]
const SUPPLIERS = ['prv-al-rawabi', 'prv-al-manar', 'prv-al-safwa', 'prv-al-noor-central', 'prv-al-reef']

export const isLive = (b) => b.qtyOnHand > 0 && b.status !== 'written-off'
export const valueOf = (b) => b.qtyOnHand * b.costHalalas

/** "2026-11-24" → "2611" (batch ids carry the receiving year-month). */
const yymm = (iso) => iso.slice(2, 4) + iso.slice(5, 7)

export function generateBatches({ products, handBatches }) {
  const rnd = prng(0x5eed0126)
  const byId = new Map(products.map((p) => [p.id, p]))
  const usedIds = new Set(handBatches.map((b) => b.id))
  const liveHand = handBatches.filter(isLive)
  const fillerCount = BATCH_TARGET - liveHand.length
  const branches = Object.keys(BRANCH_TARGETS)

  // batches per branch
  const counts = {}
  let left = fillerCount
  branches.forEach((br, i) => {
    counts[br] = i === branches.length - 1 ? left : Math.round(fillerCount * SHARE[br])
    left -= counts[br]
  })

  // receiving window: 1 Dhu al-Hijjah 1447 … 25 Rabi I 1448 (older stock, ageing report)
  const from = H(1, 12, 1447)
  const span = Math.round((Date.parse(H(25, 3)) - Date.parse(from)) / 86400000)

  const out = []
  let nearLeft = NEAR_EXPIRY_FILLER
  for (const br of branches) {
    const n = counts[br]
    const handValue = liveHand.filter((b) => b.branchId === br).reduce((s, b) => s + valueOf(b), 0)
    const target = BRANCH_TARGETS[br] - handValue
    const pool = [...FILLER_POOL]
    const rows = []
    for (let i = 0; i < n; i++) {
      if (!pool.length) pool.push(...FILLER_POOL)
      const productId = pool.splice(rnd.int(0, pool.length - 1), 1)[0]
      const p = byId.get(productId)
      const [cost, price] = p.gen ?? [10, 13]
      const receivedAt = addDays(from, rnd.int(0, span))
      const near = br !== 'br-malaz' && nearLeft > 0 && i % 4 === 1 && i < n - 1
      if (near) nearLeft--
      const expiry = near ? addDays(TODAY, rnd.int(20, 85)) : addDays(TODAY, rnd.int(200, 900))
      rows.push({ productId, cost: sar(cost), price: sar(price), receivedAt, expiry, weight: 0.5 + rnd.next(), near })
    }
    // scale quantities so the branch hits its value target
    const weightValue = rows.reduce((s, r) => s + r.weight * r.cost, 0)
    const k = target / weightValue
    let acc = 0
    rows.forEach((r, i) => {
      if (i === rows.length - 1) r.qty = Math.max(1, Math.round((target - acc) / r.cost))
      else r.qty = Math.max(1, Math.round(r.weight * k * (r.near ? 0.05 : 1)))
      acc += r.qty * r.cost
    })
    // the near-expiry ones are kept small; the last row absorbs the rest
    for (const r of rows) {
      let id
      do id = `B-${yymm(r.receivedAt)}-${String(rnd.int(1000, 9899)).padStart(4, '0')}`
      while (usedIds.has(id))
      usedIds.add(id)
      const hy = toHijri(r.receivedAt)
      out.push({
        id, productId: r.productId, branchId: br, qtyOnHand: r.qty, qtyReserved: 0, costHalalas: r.cost, priceHalalas: r.price,
        expiry: r.expiry, status: r.near ? 'near-expiry' : 'in-stock', receivedAt: `${r.receivedAt}T10:00:00+03:00`,
        providerId: SUPPLIERS[rnd.int(0, SUPPLIERS.length - 1)], grnId: null, generated: true, _hijriYear: hy.year,
      })
    }
  }
  return out
}
