import 'server-only'
import { readCollection, updateCollection, withStoreLock } from './store'
import { ActionError } from './http'
import { businessNow, createPurchaseOrderLocked } from './procurement'
import { addDays, toHijri } from '@/lib/dates'
import { nextDocNo } from '@/lib/domain/ids'
import { matches } from '@/lib/domain/stock-views'
import { daysFrom, searchTexts } from '@/lib/domain/rfq'
import {
  averageSavingPct, awardDate, awardPlan, awardWindows, cheapestPerProduct, grossTotal, isAwardable, isAwarded,
  isOfferExpired, netTotal, orderFull, partialInfo, pick, pickReasons, saving, splitOffers, tagFor, timeToAwardDays,
} from '@/lib/domain/compare'
import { withVat } from '@/lib/money'

/**
 * Compare prices reads + the award write (WAVE3_SCREEN_MAP §3). Data beats Figma numbers.
 */

export const COMPARE_PERIODS = ['30d', '90d', 'year', 'all']
const byId = (rows) => Object.fromEntries((rows ?? []).map((r) => [r.id, r]))
const branchList = (org) => (org.branches ?? []).map((b) => ({ id: b.id, name: b.name, shortName: b.shortName ?? b.name }))

async function base() {
  const [rfqs, offers, providers, products, org, settings, pos] = await Promise.all([
    readCollection('rfqs'), readCollection('rfqOffers'), readCollection('providers'), readCollection('products'),
    readCollection('org'), readCollection('settings'), readCollection('purchaseOrders'),
  ])
  const offersByRfq = {}
  for (const o of offers) (offersByRfq[o.rfqId] ??= []).push(o)
  return {
    rfqs: rfqs.filter((r) => r.direction === 'mine'), offers, offersById: byId(offers), offersByRfq,
    providersById: byId(providers), productsById: byId(products), org, settings, today: settings.today, pos, posById: byId(pos),
  }
}

function periodStart(today, period) {
  if (period === '30d') return addDays(today, -30)
  if (period === 'year') return `${today.slice(0, 4)}-01-01`
  if (period === 'all') return null
  return addDays(today, -90)
}

function filterRows(rows, { q, branch, period, today, productsById, dateOf }) {
  const from = periodStart(today, period)
  return rows
    .filter((r) => branch === 'all' || !branch || r.branchId === branch)
    .filter((r) => !from || !dateOf(r) || dateOf(r) >= from)
    .filter((r) => matches(q ?? '', searchTexts(r, productsById)))
}

const ratingOf = (ctx) => (id) => ctx.providersById[id]?.rating ?? 0

function savingKpis(ctx) {
  const { current, previous } = awardWindows(ctx.rfqs, { today: ctx.today, poById: ctx.posById })
  const avg = averageSavingPct(current, ctx.offersById)
  const prev = averageSavingPct(previous, ctx.offersById)
  return { current, previous, avg, avgDelta: avg != null && prev != null ? avg - prev : null }
}

function meanTimeToAward(ctx, list) {
  const xs = list.map((r) => timeToAwardDays(r, ctx.offersByRfq[r.id] ?? [], ctx.posById[r.poId])).filter((x) => x != null)
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null
}

/* Awaiting award ---------------------------------------------------------------------------------------------------- */

export async function getAwaitingView({ q = '', branch = 'all', period = '90d', status = 'all' } = {}) {
  const ctx = await base()
  const { today } = ctx
  const awaiting = ctx.rfqs.filter((r) => r.status === 'offers-in')
  const rowOf = (r) => {
    const offers = ctx.offersByRfq[r.id] ?? []
    const { full } = splitOffers(r, offers)
    const p = pick(r, offers, ratingOf(ctx), { today })
    return {
      id: r.id, title: r.title, productsCount: (r.lines ?? []).length, branchId: r.branchId,
      offersCount: offers.length,
      bestTotal: full.length ? Math.min(...full.map(netTotal)) : null,
      closesAt: r.closesAt, daysLeft: daysFrom(today, r.closesAt),
      past: !!r.closesAt && r.closesAt < today,
      expectedSaving: p ? Math.max(0, saving(r, p).saving) : 0,
    }
  }
  const all = awaiting.map(rowOf)
  const rows = filterRows(awaiting, { q, branch, period, today, productsById: ctx.productsById, dateOf: (r) => String(r.sentAt ?? '').slice(0, 10) })
    .map(rowOf)
    .filter((r) => status === 'all' || (status === 'past' ? r.past : !r.past))
    .sort((a, b) => Number(a.past) - Number(b.past) || String(a.closesAt).localeCompare(String(b.closesAt)))
  const s = savingKpis(ctx)
  const tta = meanTimeToAward(ctx, s.current)
  const ttaPrev = meanTimeToAward(ctx, s.previous)
  const withSaving = all.filter((r) => r.expectedSaving > 0)
  return {
    today,
    empty: !ctx.rfqs.some((r) => (ctx.offersByRfq[r.id] ?? []).length > 0),
    rows,
    branches: branchList(ctx.org),
    kpis: {
      awaiting: all.length,
      past: all.filter((r) => r.past).length,
      expectedSaving: withSaving.reduce((t, r) => t + r.expectedSaving, 0),
      expectedCount: withSaving.length,
      avgSaving: s.avg,
      avgSavingDelta: s.avgDelta,
      timeToAward: tta,
      timeToAwardDelta: tta != null && ttaPrev != null ? tta - ttaPrev : null,
    },
  }
}

/* Awarded ----------------------------------------------------------------------------------------------------------- */

const PO_GROUP = { delivered: 'received', closed: 'closed', cancelled: 'closed' }
export const poGroup = (status) => PO_GROUP[status] ?? 'inProgress'

export async function getAwardedView({ q = '', branch = 'all', period = '90d', status = 'all' } = {}) {
  const ctx = await base()
  const { today } = ctx
  const awarded = ctx.rfqs.filter(isAwarded)
  const dateOf = (r) => awardDate(r, ctx.posById[r.poId])
  const rows = filterRows(awarded, { q, branch, period, today, productsById: ctx.productsById, dateOf })
    .map((r) => {
      const o = ctx.offersById[r.awardedOfferId]
      const po = ctx.posById[r.poId]
      const prov = o ? ctx.providersById[o.providerId] : null
      return {
        id: r.id, title: r.title, productsCount: (r.lines ?? []).length,
        provider: prov?.name ?? null, rating: prov?.rating ?? null,
        offersCount: (ctx.offersByRfq[r.id] ?? []).length,
        awardedAt: dateOf(r), poId: r.poId ?? null, poStatus: po?.status ?? null, poGroup: poGroup(po?.status),
        saved: o ? saving(r, o).saving : 0,
      }
    })
    .filter((r) => status === 'all' || r.poGroup === status)
    .sort((a, b) => String(b.awardedAt).localeCompare(String(a.awardedAt)) || b.id.localeCompare(a.id))
  const s = savingKpis(ctx)
  const sumSaved = (list) => list.reduce((t, r) => t + Math.max(0, saving(r, ctx.offersById[r.awardedOfferId]).saving), 0)
  const saved = sumSaved(s.current)
  const savedPrev = sumSaved(s.previous)
  const counts = {}
  for (const r of s.current) {
    const pid = ctx.offersById[r.awardedOfferId]?.providerId
    if (pid) counts[pid] = (counts[pid] ?? 0) + 1
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  return {
    today,
    empty: !ctx.rfqs.some((r) => (ctx.offersByRfq[r.id] ?? []).length > 0),
    awardedEmpty: awarded.length === 0,
    rows,
    branches: branchList(ctx.org),
    kpis: {
      awarded: s.current.length,
      awardedDelta: s.current.length - s.previous.length,
      saved,
      savedDeltaPct: savedPrev ? ((saved - savedPrev) / savedPrev) * 100 : null,
      avgSaving: s.avg,
      avgSavingDelta: s.avgDelta,
      top: top ? { name: ctx.providersById[top[0]]?.name ?? null, count: top[1], total: s.current.length } : null,
    },
  }
}

/* Comparison -------------------------------------------------------------------------------------------------------- */

function poForOffer(ctx, rfq, offer) {
  return ctx.pos.find((p) => p.rfqId === rfq.id && p.providerId === offer.providerId && p.status !== 'cancelled') ?? null
}

export async function getComparison(rfqId) {
  const ctx = await base()
  const r = ctx.rfqs.find((x) => x.id === rfqId && x.direction === 'mine')
  if (!r) return null
  const offers = ctx.offersByRfq[r.id] ?? []
  const { full, partial } = splitOffers(r, offers)
  const chosen = pick(r, offers, ratingOf(ctx), { today: ctx.today })
  const live = offers.filter((o) => isAwardable(o, ctx.today))
  const cheapest = cheapestPerProduct(r, full)
  const awarded = isAwarded(r)
  const nextPo = nextDocNo(ctx.pos.map((p) => p.id), 'PO', toHijri(ctx.today).year)
  const branch = (ctx.org.branches ?? []).find((b) => b.id === r.branchId)
  const awardFields = (o) => {
    const plan = awardPlan(r, o)
    const expired = isOfferExpired(o, ctx.today)
    return {
      status: o.status ?? 'received',
      expired,
      validUntil: o.validUntil ?? null,
      canAward: !awarded && isAwardable(o, ctx.today) && plan.lines.length > 0,
      orderProducts: plan.lines.map((l) => ctx.productsById[l.productId]?.name ?? null),
      orderGross: withVat(plan.lines.reduce((t, l) => t + l.qty * l.priceHalalas, 0)),
      orderPartial: plan.partial && !plan.completes,
    }
  }
  // One price per RFQ line (null = not offered); cheapest = this offer is the lowest among full offers.
  const pricesOf = (o) => (r.lines ?? []).map((l) => {
    const x = o.lines.find((y) => y.productId === l.productId)
    return { productId: l.productId, name: ctx.productsById[l.productId]?.name ?? null, priceHalalas: x?.priceHalalas ?? null, cheapest: cheapest[l.productId] === o.id }
  })
  const card = (o) => {
    const prov = ctx.providersById[o.providerId]
    const net = netTotal(o)
    const existing = poForOffer(ctx, r, o)
    return {
      id: o.id,
      providerId: o.providerId,
      provider: prov?.name ?? null,
      rating: prov?.rating ?? null,
      ordersFulfilled: prov?.ordersFulfilled ?? null,
      ...awardFields(o),
      prices: pricesOf(o),
      expiry: o.expiry ?? null,
      expiryMonths: o.expiry ? Math.max(0, Math.round((daysFrom(ctx.today, o.expiry) ?? 0) / 30.44)) : null,
      deliveryDays: o.deliveryDays ?? null,
      deliveryAt: o.deliveryAt ?? (o.deliveryDays ? addDays(ctx.today, o.deliveryDays) : null),
      paymentTerms: o.paymentTerms ?? null,
      covered: o.lines.length,
      net,
      gross: grossTotal(o),
      tag: tagFor(o, { pickId: chosen?.id, cheapest, awardedOfferId: awarded ? r.awardedOfferId : null }),
      poId: (!r.partialAwards?.length && existing?.id) || nextPo,
      poExists: !r.partialAwards?.length && !!existing,
    }
  }
  const awardedOffer = awarded ? ctx.offersById[r.awardedOfferId] : null
  const po = r.poId ? ctx.posById[r.poId] : null
  return {
    today: ctx.today,
    rfq: {
      id: r.id, title: r.title, status: r.status, productsCount: (r.lines ?? []).length, closesAt: r.closesAt,
      branch: branch?.name ?? null, awarded, awardedOfferId: r.awardedOfferId ?? null, poId: r.poId ?? null,
      notifyOthers: r.awardNotifyOthers !== false,
    },
    offersCount: offers.length,
    // Lines already ordered through partial awards (map §3.3), each with its PO.
    orders: (r.partialAwards ?? []).map((a) => ({
      offerId: a.offerId, provider: ctx.providersById[ctx.offersById[a.offerId]?.providerId]?.name ?? null, poId: a.poId,
      poStatus: ctx.posById[a.poId]?.status ?? null, products: (a.productIds ?? []).map((id) => ctx.productsById[id]?.name ?? null),
    })),
    cards: orderFull(full, chosen?.id).map(card),
    // Partial rows also carry their prices, for «صدّر المقارنة» (one CSV of every offer).
    partial: partial.map((o) => {
      const info = partialInfo(r, o, full)
      const prov = ctx.providersById[o.providerId]
      return {
        id: o.id, provider: prov?.name ?? null, rating: prov?.rating ?? null, covered: o.lines.length, all: (r.lines ?? []).length,
        missing: info.missing.map((id) => ctx.productsById[id]?.name ?? null),
        missingIds: info.missing,
        beats: info.beats ? { name: ctx.productsById[info.beats.productId]?.name ?? null, priceHalalas: info.beats.priceHalalas } : null,
        near: info.near, prices: pricesOf(o), deliveryDays: o.deliveryDays ?? null, expiry: o.expiry ?? null, gross: grossTotal(o), net: netTotal(o),
        deliveryAt: o.deliveryAt ?? (o.deliveryDays ? addDays(ctx.today, o.deliveryDays) : null), paymentTerms: o.paymentTerms ?? null,
        poId: (!r.partialAwards?.length && poForOffer(ctx, r, o)?.id) || nextPo,
        ...awardFields(o),
      }
    }),
    pick: chosen
      ? { id: chosen.id, provider: ctx.providersById[chosen.providerId]?.name ?? null, gross: grossTotal(chosen), expiry: chosen.expiry ?? null, deliveryDays: chosen.deliveryDays ?? null, reasons: pickReasons(r, live, chosen) }
      : null,
    award: awardedOffer
      ? { offerId: awardedOffer.id, provider: ctx.providersById[awardedOffer.providerId]?.name ?? null, poId: r.poId, poStatus: po?.status ?? null, total: po?.totalHalalas ?? grossTotal(awardedOffer) }
      : null,
  }
}

/* Award (one store lock) -------------------------------------------------------------------------------------------- */

/**
 * Award an offer (map §3.3 / §3.4) in one store lock. Orders only the lines not already ordered by an earlier partial
 * award. A plain full award adopts the RFQ's existing PO for that provider (decision 6.13) or creates one with
 * createPurchaseOrderLocked (source 'rfq'). A partial award (lines left after it) keeps the RFQ open: only this offer
 * becomes 'awarded', the order goes into rfq.partialAwards, nobody else is declined or notified. Once every line is
 * ordered the RFQ becomes 'awarded' and the offers still on the table are declined.
 * Returns { poId, status, created, partial, productIds }.
 */
export function awardOffer({ rfqId, offerId, notifyOthers = true, userId }) {
  return withStoreLock(async () => {
    const { today, at } = await businessNow()
    const [rfqs, offers, pos] = await Promise.all([readCollection('rfqs'), readCollection('rfqOffers'), readCollection('purchaseOrders')])
    const r = rfqs.find((x) => x.id === rfqId)
    if (!r || r.direction !== 'mine') throw new ActionError('notFound', 404)
    if (isAwarded(r) || r.awardedOfferId) throw new ActionError('alreadyAwarded', 409)
    const mineOffers = offers.filter((o) => o.rfqId === rfqId)
    if (!(r.status === 'offers-in' || (r.status === 'sent' && mineOffers.length))) throw new ActionError('rfqNotOpen', 409)
    const offer = mineOffers.find((o) => o.id === offerId)
    if (!offer) throw new ActionError('offerNotFound', 404)
    if (offer.status === 'awarded') throw new ActionError('alreadyAwarded', 409)
    if (offer.status !== 'received') throw new ActionError('offerNotFound', 404)
    if (isOfferExpired(offer, today)) throw new ActionError('offerExpired', 409)
    const plan = awardPlan(r, offer)
    if (!plan.lines.length) throw new ActionError('alreadyAwarded', 409)

    let po = plan.partial ? null : pos.find((p) => p.rfqId === rfqId && p.providerId === offer.providerId && p.status !== 'cancelled')
    const created = !po
    if (!po) {
      po = await createPurchaseOrderLocked({
        providerId: offer.providerId, rfqId, offerId, branchId: r.branchId, title: r.title,
        lines: plan.lines.map((l) => ({ productId: l.productId, qty: l.qty, priceHalalas: l.priceHalalas, batchNo: l.batchNo ?? null, expiry: l.expiry ?? null })),
        source: 'rfq', paymentTerms: offer.paymentTerms ?? null, expectedAt: offer.deliveryAt ?? null, userId,
      })
    }
    const entry = { offerId, poId: po.id, productIds: plan.productIds, at, by: userId }
    const partialAwards = plan.partial ? [...(r.partialAwards ?? []), entry] : r.partialAwards

    if (!plan.completes) {
      await updateCollection('rfqOffers', (rows) => rows.map((o) => (o.id === offerId ? { ...o, status: 'awarded' } : o)))
      await updateCollection('rfqs', (rows) => rows.map((x) => (x.id !== rfqId ? x : { ...x, partialAwards })))
      return { poId: po.id, status: po.status, created, partial: true, productIds: plan.productIds }
    }

    await updateCollection('rfqOffers', (rows) => rows.map((o) => (o.rfqId !== rfqId ? o
      : o.id === offerId ? { ...o, status: 'awarded' }
      : o.status === 'received' ? { ...o, status: 'declined' } : o)))
    const declined = mineOffers.filter((o) => o.id !== offerId && o.status === 'received').map((o) => o.providerId)
    await updateCollection('rfqs', (rows) => rows.map((x) => (x.id !== rfqId ? x : {
      ...x, status: 'awarded', awardedOfferId: offerId, awardedAt: at, awardedBy: userId, poId: po.id,
      ...(partialAwards ? { partialAwards } : {}),
      awardNotifyOthers: !!notifyOthers, notifiedProviderIds: notifyOthers ? declined : [],
    })))
    // "Tell the other providers": mocked outbound message (no provider-side app in this build).
    if (notifyOthers && declined.length) console.info('[compare] award notice to', declined.join(', '), 'for', rfqId)
    return { poId: po.id, status: po.status, created, partial: false, productIds: plan.productIds }
  })
}
