import 'server-only'
import { readCollection, updateCollection, withStoreLock } from './store'
import { ActionError } from './http'
import { businessNow, createPurchaseOrderLocked } from './procurement'
import { addDays, toHijri } from '@/lib/dates'
import { nextDocNo } from '@/lib/domain/ids'
import { matches } from '@/lib/domain/stock-views'
import { daysFrom, searchTexts } from '@/lib/domain/rfq'
import {
  averageSavingPct, awardDate, awardWindows, cheapestPerProduct, grossTotal, isAwarded, netTotal, orderFull,
  partialInfo, pick, pickReasons, saving, splitOffers, tagFor, timeToAwardDays,
} from '@/lib/domain/compare'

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
    const p = pick(r, offers, ratingOf(ctx))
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
  const chosen = pick(r, offers, ratingOf(ctx))
  const cheapest = cheapestPerProduct(r, full)
  const awarded = isAwarded(r)
  const nextPo = nextDocNo(ctx.pos.map((p) => p.id), 'PO', toHijri(ctx.today).year)
  const branch = (ctx.org.branches ?? []).find((b) => b.id === r.branchId)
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
      status: o.status,
      prices: (r.lines ?? []).map((l) => {
        const x = o.lines.find((y) => y.productId === l.productId)
        return { productId: l.productId, name: ctx.productsById[l.productId]?.name ?? null, priceHalalas: x?.priceHalalas ?? null, cheapest: cheapest[l.productId] === o.id }
      }),
      expiry: o.expiry ?? null,
      expiryMonths: o.expiry ? Math.max(0, Math.round((daysFrom(ctx.today, o.expiry) ?? 0) / 30.44)) : null,
      deliveryDays: o.deliveryDays ?? null,
      deliveryAt: o.deliveryAt ?? (o.deliveryDays ? addDays(ctx.today, o.deliveryDays) : null),
      paymentTerms: o.paymentTerms ?? null,
      covered: o.lines.length,
      net,
      gross: grossTotal(o),
      tag: tagFor(o, { pickId: chosen?.id, cheapest, awardedOfferId: awarded ? r.awardedOfferId : null }),
      poId: existing?.id ?? nextPo,
      poExists: !!existing,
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
    cards: orderFull(full, chosen?.id).map(card),
    partial: partial.map((o) => {
      const info = partialInfo(r, o, full)
      const prov = ctx.providersById[o.providerId]
      return {
        id: o.id, provider: prov?.name ?? null, rating: prov?.rating ?? null, covered: o.lines.length, all: (r.lines ?? []).length,
        missing: info.missing.map((id) => ctx.productsById[id]?.name ?? null),
        missingIds: info.missing,
        beats: info.beats ? { name: ctx.productsById[info.beats.productId]?.name ?? null, priceHalalas: info.beats.priceHalalas } : null,
        near: info.near, deliveryDays: o.deliveryDays ?? null, expiry: o.expiry ?? null, gross: grossTotal(o), net: netTotal(o),
        deliveryAt: o.deliveryAt ?? (o.deliveryDays ? addDays(ctx.today, o.deliveryDays) : null), paymentTerms: o.paymentTerms ?? null,
        poId: poForOffer(ctx, r, o)?.id ?? nextPo,
      }
    }),
    pick: chosen
      ? { id: chosen.id, provider: ctx.providersById[chosen.providerId]?.name ?? null, gross: grossTotal(chosen), expiry: chosen.expiry ?? null, deliveryDays: chosen.deliveryDays ?? null, reasons: pickReasons(r, offers, chosen) }
      : null,
    award: awardedOffer
      ? { offerId: awardedOffer.id, provider: ctx.providersById[awardedOffer.providerId]?.name ?? null, poId: r.poId, poStatus: po?.status ?? null, total: po?.totalHalalas ?? grossTotal(awardedOffer) }
      : null,
  }
}

/* Award (one store lock) -------------------------------------------------------------------------------------------- */

/**
 * Award an offer (map §3.4 flow): validate, adopt the existing PO for (rfqId, providerId) (decision 6.13) or create one
 * with createPurchaseOrderLocked (source 'rfq', auto-approve rule), mark the offer awarded and the others declined,
 * set the RFQ awarded. Returns { poId, status, created }.
 */
export function awardOffer({ rfqId, offerId, notifyOthers = true, userId }) {
  return withStoreLock(async () => {
    const { at } = await businessNow()
    const [rfqs, offers, pos] = await Promise.all([readCollection('rfqs'), readCollection('rfqOffers'), readCollection('purchaseOrders')])
    const r = rfqs.find((x) => x.id === rfqId)
    if (!r || r.direction !== 'mine') throw new ActionError('notFound', 404)
    if (isAwarded(r) || r.awardedOfferId) throw new ActionError('alreadyAwarded', 409)
    const mineOffers = offers.filter((o) => o.rfqId === rfqId)
    if (!(r.status === 'offers-in' || (r.status === 'sent' && mineOffers.length))) throw new ActionError('rfqNotOpen', 409)
    const offer = mineOffers.find((o) => o.id === offerId)
    if (!offer || offer.status !== 'received') throw new ActionError('offerNotFound', 404)
    let po = pos.find((p) => p.rfqId === rfqId && p.providerId === offer.providerId && p.status !== 'cancelled')
    const created = !po
    if (!po) {
      po = await createPurchaseOrderLocked({
        providerId: offer.providerId, rfqId, offerId, branchId: r.branchId, title: r.title,
        lines: offer.lines.map((l) => ({ productId: l.productId, qty: l.qty, priceHalalas: l.priceHalalas, batchNo: l.batchNo ?? null, expiry: l.expiry ?? null })),
        source: 'rfq', paymentTerms: offer.paymentTerms ?? null, expectedAt: offer.deliveryAt ?? null, userId,
      })
    }
    await updateCollection('rfqOffers', (rows) => rows.map((o) => (o.rfqId !== rfqId ? o : { ...o, status: o.id === offerId ? 'awarded' : 'declined' })))
    const declined = mineOffers.filter((o) => o.id !== offerId).map((o) => o.providerId)
    await updateCollection('rfqs', (rows) => rows.map((x) => (x.id !== rfqId ? x : {
      ...x, status: 'awarded', awardedOfferId: offerId, awardedAt: at, awardedBy: userId, poId: po.id,
      awardNotifyOthers: !!notifyOthers, notifiedProviderIds: notifyOthers ? declined : [],
    })))
    // "Tell the other providers": mocked outbound message (no provider-side app in this build).
    if (notifyOthers && declined.length) console.info('[compare] award notice to', declined.join(', '), 'for', rfqId)
    return { poId: po.id, status: po.status, created }
  })
}

