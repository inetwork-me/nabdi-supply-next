/**
 * Compare prices logic (pure; client- and server-safe). WAVE3_SCREEN_MAP §3.3.
 * Money in integer halalas. "Last price" = the RFQ line's targetPriceHalalas (the seed stores the last PO price there;
 * map §2.X decision 8 is still open).
 */
import { withVat } from '@/lib/money'
import { addDays } from '@/lib/dates'

/** Σ qty × price of an offer, before VAT. */
export const netTotal = (offer) => (offer?.lines ?? []).reduce((s, l) => s + l.qty * l.priceHalalas, 0)
export const grossTotal = (offer) => withVat(netTotal(offer))

/** Offer covers every RFQ line (by product). */
export function isFull(rfq, offer) {
  const have = new Set((offer?.lines ?? []).map((l) => l.productId))
  return (rfq?.lines ?? []).every((l) => have.has(l.productId))
}

export function splitOffers(rfq, offers) {
  const full = []
  const partial = []
  for (const o of offers) (isFull(rfq, o) ? full : partial).push(o)
  return { full, partial }
}

/**
 * Saving of an offer against the last price: Σ over the offer's lines that have a last price of qty × (last − price).
 * Returns { saving, base, pct } (pct = saving ÷ base × 100, null when no base).
 */
export function saving(rfq, offer) {
  const last = Object.fromEntries((rfq?.lines ?? []).map((l) => [l.productId, l.targetPriceHalalas ?? null]))
  let base = 0
  let paid = 0
  for (const l of offer?.lines ?? []) {
    const p = last[l.productId]
    if (p == null) continue
    base += l.qty * p
    paid += l.qty * l.priceHalalas
  }
  const s = base - paid
  return { saving: s, base, pct: base ? (s / base) * 100 : null }
}

/** Σ qty × last price over the RFQ lines. */
export const lastPriceTotal = (rfq) => (rfq?.lines ?? []).reduce((s, l) => s + (l.targetPriceHalalas ? l.qty * l.targetPriceHalalas : 0), 0)

/** The offer's validity has passed (validUntil before today). Offers without validUntil never expire. */
export const isOfferExpired = (offer, today) => !!offer?.validUntil && !!today && String(offer.validUntil).slice(0, 10) < today

/** Still on the table: received (not awarded / declined) and not expired. */
export const isAwardable = (offer, today) => (offer?.status ?? 'received') === 'received' && !isOfferExpired(offer, today)

/** Product ids already ordered through partial awards on this RFQ. */
export const orderedProductIds = (rfq) => new Set((rfq?.partialAwards ?? []).flatMap((a) => a.productIds ?? []))

/**
 * What awarding `offer` orders (map §3.3): only lines not already ordered by an earlier partial award.
 * Returns { lines, productIds, completes (every RFQ line is then ordered), partial (anything but a plain full award) }.
 */
export function awardPlan(rfq, offer) {
  const done = orderedProductIds(rfq)
  const lines = (offer?.lines ?? []).filter((l) => !done.has(l.productId))
  const productIds = lines.map((l) => l.productId)
  const after = new Set([...done, ...productIds])
  const completes = (rfq?.lines ?? []).every((l) => after.has(l.productId))
  return { lines, productIds, completes, partial: !(completes && done.size === 0) }
}

/**
 * The assistant pick: the full offer with the lowest gross total; tie → fewer delivery days, later expiry, higher rating.
 * ratingOf(providerId) → number. Returns the offer or null (no full offers).
 */
export function pick(rfq, offers, ratingOf = () => 0, { today } = {}) {
  const { full } = splitOffers(rfq, offers.filter((o) => isAwardable(o, today)))
  if (!full.length) return null
  return [...full].sort(
    (a, b) =>
      grossTotal(a) - grossTotal(b) ||
      (a.deliveryDays ?? 99) - (b.deliveryDays ?? 99) ||
      String(b.expiry ?? '').localeCompare(String(a.expiry ?? '')) ||
      (ratingOf(b.providerId) ?? 0) - (ratingOf(a.providerId) ?? 0) ||
      String(a.id).localeCompare(String(b.id)),
  )[0]
}

/** Reasons shown in the pick alert. */
export function pickReasons(rfq, offers, chosen) {
  const { full } = splitOffers(rfq, offers)
  if (!chosen) return null
  const s = saving(rfq, chosen).saving
  const minDays = Math.min(...full.map((o) => o.deliveryDays ?? 99))
  const maxExpiry = full.map((o) => String(o.expiry ?? '')).sort().at(-1)
  return {
    cheapest: true,
    saving: s > 0 ? s : 0,
    fastest: (chosen.deliveryDays ?? 99) === minDays,
    longestShelfLife: !!chosen.expiry && String(chosen.expiry) === maxExpiry,
  }
}

/**
 * Per product: the offer id with the strictly lowest price among the given (full) offers; ties → none.
 * Returns { [productId]: offerId }.
 */
export function cheapestPerProduct(rfq, offers) {
  const out = {}
  for (const line of rfq?.lines ?? []) {
    let best = null
    let tie = false
    for (const o of offers) {
      const l = o.lines.find((x) => x.productId === line.productId)
      if (!l) continue
      if (!best || l.priceHalalas < best.price) {
        best = { id: o.id, price: l.priceHalalas }
        tie = false
      } else if (l.priceHalalas === best.price) tie = true
    }
    if (best && !tie) out[line.productId] = best.id
  }
  return out
}

/**
 * One tag per full-offer card (map §3.3): pick → 'pick'; cheapest on ≥ 2 items → { kind:'cheapestOn', count };
 * cod → 'payOnDelivery'; else null. After award the awarded offer → 'awarded'.
 */
export function tagFor(offer, { pickId, cheapest, awardedOfferId } = {}) {
  if (awardedOfferId && offer.id === awardedOfferId) return { kind: 'awarded' }
  if (pickId && offer.id === pickId) return { kind: 'pick' }
  const n = Object.values(cheapest ?? {}).filter((id) => id === offer.id).length
  if (n >= 2) return { kind: 'cheapestOn', count: n }
  if (offer.paymentTerms === 'cod') return { kind: 'payOnDelivery' }
  return null
}

/** Full-offer cards order: pick first, then gross total ascending. */
export function orderFull(full, pickId) {
  return [...full].sort((a, b) => (a.id === pickId ? -1 : b.id === pickId ? 1 : grossTotal(a) - grossTotal(b)))
}

/**
 * Partial offer row: { missing: [productId…], beats: { productId, priceHalalas } | null, near: bool }.
 * beats = first RFQ product where this offer is strictly cheaper than every full offer; near = every price within 5 % of the best full price.
 */
export function partialInfo(rfq, offer, full) {
  const missing = (rfq.lines ?? []).filter((l) => !offer.lines.some((x) => x.productId === l.productId)).map((l) => l.productId)
  let beats = null
  let near = true
  for (const line of rfq.lines ?? []) {
    const mine = offer.lines.find((x) => x.productId === line.productId)
    if (!mine) continue
    const prices = full.map((o) => o.lines.find((x) => x.productId === line.productId)?.priceHalalas).filter((p) => p != null)
    if (!prices.length) continue
    const best = Math.min(...prices)
    if (!beats && mine.priceHalalas < best) beats = { productId: line.productId, priceHalalas: mine.priceHalalas }
    if (mine.priceHalalas > best * 1.05) near = false
  }
  return { missing, beats, near }
}

/** Was the RFQ awarded (awarded, or closed after an award)? */
export const isAwarded = (r) => r.status === 'awarded' || (r.status === 'closed' && !!r.awardedOfferId)

/** Award date: awardedAt, else the linked PO's creation, else the deadline. */
export const awardDate = (r, po) => String(r.awardedAt ?? po?.createdAt ?? r.closesAt ?? '').slice(0, 10)

/**
 * KPIs over a window of `days` ending today and the window before it.
 * Returns { current, previous } lists of awarded RFQs (with their award date).
 */
export function awardWindows(rfqs, { today, days = 90, poById = {} } = {}) {
  const from = addDays(today, -days)
  const prevFrom = addDays(today, -2 * days)
  const current = []
  const previous = []
  for (const r of rfqs) {
    if (r.direction !== 'mine' || !isAwarded(r)) continue
    const d = awardDate(r, poById[r.poId])
    if (d > from && d <= today) current.push(r)
    else if (d > prevFrom && d <= from) previous.push(r)
  }
  return { current, previous }
}

/** Mean saving % of awarded RFQs (awarded offer vs last price). offersById: id → offer. */
export function averageSavingPct(rfqs, offersById) {
  const pcts = rfqs.map((r) => saving(r, offersById[r.awardedOfferId]).pct).filter((p) => p != null)
  return pcts.length ? pcts.reduce((s, p) => s + p, 0) / pcts.length : null
}

/** Days between the first offer and the award, per RFQ. */
export function timeToAwardDays(rfq, offers, po) {
  const at = rfq.awardedAt ?? po?.createdAt
  const first = offers.map((o) => o.receivedAt).filter(Boolean).sort()[0]
  if (!at || !first) return null
  return Math.max(0, (new Date(at) - new Date(first)) / 86400000)
}

/** Strip a trailing pack size in brackets: «قفازات نيتريل مقاس M (100 قطعة)» → «قفازات نيتريل مقاس M». */
export const shortName = (s) => String(s ?? '').replace(/\s*\([^)]*\)\s*$/, '')
