import 'server-only'
import { cache } from 'react'
import { readCollection, updateCollection, withStoreLock } from './store'
import { ActionError } from './http'
import { getStockState } from './stock'
import { writeOffBatchLocked } from './stock-actions'
import { isLive } from '@/lib/domain/stock'
import { availableQty } from '@/lib/domain/fefo'
import { nextDocNo } from '@/lib/domain/ids'
import { toHijri } from '@/lib/dates'
import {
  ANALYSIS_PAGE, HISTORY_PAGE, analysisRow, applyEdit, assistantStats, editBounds, filterAnalysis, filterHistory, filterOpen,
  editFieldsError, lastRunAt, normalizeReason, paginate, sortAnalysis, validateEdit,
} from '@/lib/domain/assistant-view'
import stockAr from '../../../messages/ar/stock.json'
import stockEn from '../../../messages/en/stock.json'

/**
 * Smart assistant · server reads and the accept / edit / dismiss writes.
 * Reads return plain JSON for the client views. Every write runs inside withStoreLock: re-read the card (open or
 * 409 recNotOpen), do the side effect, then set the decision last, so a failed side effect leaves the card open and
 * two parallel accepts can't both pass the check.
 */

// ── Reads ──

/** Everything the three tabs need, once per request. */
export const getAssistantData = cache(async () => {
  const [recs, users, marketStats, stock] = await Promise.all([
    readCollection('recommendations'), readCollection('users'), readCollection('marketStats'), getStockState(),
  ])
  const window = stock.thresholds.nearExpiryWindowDays ?? 90
  const near = stock.batches.filter((b) => isLive(b) && b.status !== 'expired' && b.daysToExpiry != null && b.daysToExpiry >= 0 && b.daysToExpiry <= window)
  const products = Object.fromEntries(Object.values(stock.productsById).map((p) => [p.id, {
    id: p.id, code: p.code, aliases: p.aliases ?? [], name: p.name, unit: p.unit, cartonSize: p.cartonSize ?? 1,
    avgDaily30: p.avgDaily30 ?? 0, avgDaily90: p.avgDaily90 ?? null, trendPct: p.trendPct ?? null, leadTimeDays: p.leadTimeDays ?? null,
  }]))
  return {
    today: stock.today,
    thresholds: stock.thresholds,
    recs,
    products,
    summaries: stock.products.map(({ batches, product, ...s }) => ({ ...s, product: products[product.id] })),
    branches: (stock.org.branches ?? []).map((b) => ({ id: b.id, shortName: b.shortName, sell: b.sell !== false })),
    users: Object.fromEntries(users.map((u) => [u.id, u.name])),
    market: Object.fromEntries(marketStats.map((m) => [m.productId, { sold: m.sold30d ?? 0, available: m.available ?? 0, medianHalalas: m.medianHalalas ?? null }])),
    nearExpiry: { valueHalalas: near.reduce((s, b) => s + b.valueHalalas, 0), batches: near.length },
    lastRunAt: lastRunAt(recs),
  }
})

/** A card with its product and branch attached (what the client views render). */
function enrich(d, r) {
  return { ...r, product: d.products[r.productId] ?? null, branch: d.branches.find((b) => b.id === r.branchId) ?? null }
}

const shared = (d) => ({ branches: d.branches, market: d.market, today: d.today, thresholds: d.thresholds })

/** Recommendations tab: filtered open cards + pill counts + stats. sp = { q, branch, confidence, type }. */
export async function getRecommendationsView(sp = {}) {
  const d = await getAssistantData()
  const { items, counts, total } = filterOpen(d.recs, sp, d.products)
  return {
    ...shared(d),
    items: items.map((r) => enrich(d, r)), counts, total,
    stats: assistantStats(d.recs, { today: d.today, nearExpiry: d.nearExpiry }),
    anyOpen: d.recs.some((r) => r.status === 'open'),
  }
}

/** Product analysis tab. sp = { q, branch, status, page }. With a branch, stock and cards are that branch's. */
export async function getAnalysisView(sp = {}) {
  const d = await getAssistantData()
  const branchId = sp.branch && sp.branch !== 'all' ? sp.branch : undefined
  const summaries = branchId ? (await getStockState({ branchId })).products.map(({ batches, product, ...s }) => ({ ...s, product: d.products[product.id] })) : d.summaries
  const open = d.recs.filter((r) => r.status === 'open' && (!branchId || r.branchId === branchId))
  const rows = filterAnalysis(sortAnalysis(summaries.map((s) => analysisRow(s, open, d.thresholds))), sp)
  const pg = paginate(rows, sp.page, ANALYSIS_PAGE)
  return { ...shared(d), ...pg, rows: pg.rows.map((r) => ({ ...r, rec: r.rec ? enrich(d, r.rec) : null })) }
}

/** History tab. sp = { q, branch, outcome, period, page }. */
export async function getHistoryView(sp = {}) {
  const d = await getAssistantData()
  const rows = filterHistory(d.recs, sp, { today: d.today, productsById: d.products })
  const pg = paginate(rows, sp.page, HISTORY_PAGE)
  return { ...shared(d), ...pg, rows: pg.rows.map((r) => ({ ...enrich(d, r), decidedByName: r.decidedBy ? d.users[r.decidedBy] ?? null : null })) }
}

// ── Writes ──

async function nowIso() {
  const settings = await readCollection('settings')
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Riyadh' }).format(new Date())
  return { today: settings.today, at: `${settings.today}T${time}:00+03:00`, settings }
}

async function openRec(id) {
  if (typeof id !== 'string' || !id) throw new ActionError('recNotFound', 404)
  const recs = await readCollection('recommendations')
  const rec = recs.find((r) => r.id === id)
  if (!rec) throw new ActionError('recNotFound', 404)
  if (rec.status !== 'open') throw new ActionError('recNotOpen', 409)
  return rec
}

/** Integer or undefined; anything else that was sent → NaN (fails validation). */
const int = (v) => (v == null || v === '' ? undefined : Number.isInteger(v) ? v : Number.isFinite(Number(v)) && Number.isInteger(Number(v)) ? Number(v) : NaN)

async function nextListingId() {
  const rows = await readCollection('listings')
  const max = rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, '')) || 0), 0)
  return `lst-${String(max + 1).padStart(3, '0')}`
}

/** Free units of the given batches right now (on hand − reserved − held by other active/paused listings). */
async function freeOf(batchIds, exceptListingId) {
  const [batches, listings] = await Promise.all([readCollection('batches'), readCollection('listings')])
  const live = batches.filter((b) => batchIds.includes(b.id) && isLive(b))
  const held = listings
    .filter((l) => l.id !== exceptListingId && ['active', 'paused'].includes(l.status) && (l.batchIds ?? []).some((id) => batchIds.includes(id)))
    .reduce((s, l) => s + (l.qtyListed ?? 0), 0)
  return { free: Math.max(0, live.reduce((s, b) => s + availableQty(b), 0) - held), batches: live }
}

/**
 * Publish the card's assistant draft (listings.recommendationId = id) or create an active listing.
 * Returns the listing id.
 */
async function publishListing(rec, { qty, priceHalalas, batchIds, deal = false, wasPriceHalalas = null, minPriceHalalas, at }) {
  const listings = await readCollection('listings')
  const draft = listings.find((l) => l.recommendationId === rec.id && l.status === 'draft')
  const ids = draft?.batchIds?.length ? draft.batchIds : batchIds
  const { free } = await freeOf(ids, draft?.id)
  if (qty > free) throw new ActionError('qtyAboveFree')
  if (draft) {
    await updateCollection('listings', (rows) => rows.map((l) => (l.id !== draft.id ? l : {
      ...l, status: 'active', startedAt: at, lastEventAt: at, qtyListed: qty, priceHalalas,
      ...(deal ? { isDeal: true, wasPriceHalalas: l.wasPriceHalalas ?? wasPriceHalalas } : {}),
    })))
    return draft.id
  }
  const id = await nextListingId()
  const row = {
    id, productId: rec.productId, batchIds: ids, branchId: rec.branchId, qtyListed: qty, priceHalalas,
    minPriceHalalas: minPriceHalalas ?? priceHalalas, minOrderQty: rec.inputs?.cartonSize ?? 1, deliveryDays: 2,
    isDeal: deal, wasPriceHalalas: deal ? wasPriceHalalas : null, channel: 'nabdi', status: 'active',
    pauseReason: null, endReason: null, startedAt: at, pausedAt: null, endedAt: null, lastEventAt: at,
    soldQty: 0, views: 0, createdBy: 'assistant', recommendationId: rec.id,
  }
  await updateCollection('listings', (rows) => [...rows, row])
  return id
}

async function branchSells(branchId) {
  const org = await readCollection('org')
  const b = (org.branches ?? []).find((x) => x.id === branchId)
  return !!b && b.sell !== false
}

/**
 * Accept a card, optionally with edited values (then status `edited`).
 * Per type:
 *   list        publish the linked draft listing (or create one active listing) with qty/price → result.listingId
 *   drop-price  publish the linked draft as a deal at the new price (was = batch price); else reprice the batch's active
 *               listing; and always sets batches.dealPriceHalalas to the new price → result.listingId | result.batchId
 *   sell-first  in a selling branch: publish the linked draft (or create a listing) at the card's price → result.listingId;
 *               in a branch that doesn't sell: accepted only ("use this batch first")
 *   reorder     a draft RFQ (direction mine, one line, source assistant) → result.rfqId, href /rfq
 *   write-off   writeOffBatchLocked (reason key `expired`) → result.docId
 * Listing and RFQ ids are allocated inside the lock.
 */
export function acceptRecommendation(args) {
  return withStoreLock(() => acceptLocked(args))
}

/** Write-off reason key → {ar, en}, the same labels the Stock write-off dialog stores. */
const writeOffReason = (key) => ({ ar: stockAr.writeOff.reasons[key], en: stockEn.writeOff.reasons[key] })

async function acceptLocked({ id, edits = null, userId }) {
  const rec = await openRec(id)
  const { at, today } = await nowIso()
  const raw = edits ?? {}
  const asked = { qty: int(raw.qty), priceHalalas: int(raw.priceHalalas), discountPct: int(raw.discountPct) }
  const bad = validateEdit(rec, asked)
  if (bad) throw new ActionError(bad)
  const v = applyEdit(rec, asked)
  const i = rec.inputs ?? {}
  let result = {}

  if (rec.type === 'list') {
    const listingId = await publishListing(rec, { qty: v.qty, priceHalalas: v.priceHalalas, batchIds: (i.picks ?? []).map((p) => p.batchId).concat(rec.batchId ? [rec.batchId] : []).filter((x, k, a) => a.indexOf(x) === k), minPriceHalalas: i.floorHalalas, at })
    result = { listingId, href: '/listings' }
  } else if (rec.type === 'drop-price') {
    const listings = await readCollection('listings')
    const draft = listings.find((l) => l.recommendationId === rec.id && l.status === 'draft')
    const active = listings.find((l) => l.status === 'active' && (l.batchIds ?? []).includes(rec.batchId))
    if (draft || !active) {
      if (draft || (await branchSells(rec.branchId))) {
        const listingId = await publishListing(rec, { qty: v.qty, priceHalalas: v.priceHalalas, batchIds: [rec.batchId], deal: true, wasPriceHalalas: i.batchPriceHalalas, minPriceHalalas: v.priceHalalas, at })
        result = { listingId, href: '/listings', batchId: rec.batchId }
      } else {
        result = { batchId: rec.batchId, href: `/stock/batches?q=${encodeURIComponent(rec.batchId)}` }
      }
    } else {
      await updateCollection('listings', (rows) => rows.map((l) => (l.id !== active.id ? l : { ...l, priceHalalas: v.priceHalalas, isDeal: true, wasPriceHalalas: l.wasPriceHalalas ?? l.priceHalalas, lastEventAt: at })))
      result = { listingId: active.id, href: '/listings', batchId: rec.batchId }
    }
    // The batch always carries the new deal price (Stock › batches shows it), whatever happened to the listing.
    await updateCollection('batches', (rows) => rows.map((b) => (b.id === rec.batchId ? { ...b, dealPriceHalalas: v.priceHalalas } : b)))
  } else if (rec.type === 'sell-first') {
    if (await branchSells(rec.branchId)) {
      const listingId = await publishListing(rec, { qty: v.qty, priceHalalas: v.priceHalalas, batchIds: [rec.batchId], minPriceHalalas: i.batchCostHalalas, at })
      result = { listingId, href: '/listings' }
    } else {
      result = { batchId: rec.batchId, href: `/stock/batches?q=${encodeURIComponent(rec.batchId)}` }
    }
  } else if (rec.type === 'reorder') {
    const rfqs = await readCollection('rfqs')
    const rfqId = nextDocNo(rfqs.map((r) => r.id), 'RFQ', toHijri(today).year)
    const row = {
      id: rfqId, direction: 'mine', title: rec.title, source: 'assistant', recommendationId: rec.id,
      lines: [{ productId: rec.productId, qty: v.qty, targetPriceHalalas: v.priceHalalas ?? null, minShelfLifeMonths: null }],
      status: 'draft', branchId: rec.branchId, paymentTerms: null, pricesBeforeVat: true, scope: 'market',
      invitedProviderIds: [], awardedOfferId: null, poId: null, note: null, createdAt: at, sentAt: null, closesAt: null, deliverBy: null, viewedBy: 0,
    }
    await updateCollection('rfqs', (rows) => [...rows, row])
    result = { rfqId, href: '/rfq' }
  } else if (rec.type === 'write-off') {
    const out = await writeOffBatchLocked({ batchId: rec.batchId, qty: v.qty, reason: writeOffReason('expired'), userId })
    result = { docId: out.docId, lossHalalas: out.lossHalalas, batchId: rec.batchId }
  } else {
    throw new ActionError('recTypeUnknown')
  }

  const edited = edits != null
  const original = { qty: rec.action?.qty, priceHalalas: rec.action?.priceHalalas ?? null, discountPct: rec.action?.discountPct ?? null }
  const changed = { qty: v.qty, priceHalalas: v.priceHalalas ?? null, discountPct: v.discountPct ?? null }
  let updated
  await updateCollection('recommendations', (rows) => rows.map((r) => {
    if (r.id !== rec.id) return r
    updated = {
      ...r,
      status: edited ? 'edited' : 'accepted',
      decidedAt: at,
      decidedBy: userId,
      outcome: {
        profitHalalas: rec.type === 'reorder' ? (rec.effect?.profitHalalas ?? 0) : v.profitHalalas,
        ...(edited ? { editedQty: v.qty, original, edited: changed } : {}),
        ...(result.listingId ? { listingId: result.listingId } : {}),
        ...(result.rfqId ? { rfqId: result.rfqId } : {}),
        ...(result.docId ? { docId: result.docId } : {}),
      },
    }
    return updated
  }))
  return { recommendation: updated, result }
}

/**
 * Edit = accept with the edited values; only the fields the card's type allows (see editBounds).
 * No editable field sent, or nothing differs from the card → invalidBody.
 */
export function editRecommendation({ id, qty, priceHalalas, discountPct, userId }) {
  return withStoreLock(async () => {
    const rec = await openRec(id)
    const edits = {}
    if (qty != null && qty !== '') edits.qty = qty
    if (priceHalalas != null && priceHalalas !== '') edits.priceHalalas = priceHalalas
    if (discountPct != null && discountPct !== '') edits.discountPct = discountPct
    const fieldErr = editFieldsError(rec, edits)
    if (fieldErr) throw new ActionError(fieldErr)
    return acceptLocked({ id, edits, userId })
  })
}

/** Dismiss with a reason (a designed reason key or free text). */
export function dismissRecommendation(args) {
  return withStoreLock(() => dismissLocked(args))
}

async function dismissLocked({ id, reason, userId }) {
  const rec = await openRec(id)
  const r = normalizeReason(reason)
  if (!r) throw new ActionError('reasonRequired')
  const { at } = await nowIso()
  let updated
  await updateCollection('recommendations', (rows) => rows.map((x) => {
    if (x.id !== rec.id) return x
    updated = { ...x, status: 'dismissed', decidedAt: at, decidedBy: userId, outcome: { reason: r } }
    return updated
  }))
  return { recommendation: updated, result: {} }
}
