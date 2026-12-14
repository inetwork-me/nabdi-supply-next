import 'server-only'
import { assertModuleOnForBranch } from './access'
import { readCollection, updateCollection, withStoreLock } from './store'
import { ActionError } from './http'
import { allocateDocNoLocked, businessNow } from './procurement'
import { addDays } from '@/lib/dates'
import { availableQty } from '@/lib/domain/fefo'
import {
  canSupply, daysFrom, isIncomingOpen, isRfqOpen, eligibleBatches, estimate, filterIncoming, filterMine, incomingGroup, linesNet,
  validateOffer, validateRfqForm, draftTitle, PAYMENT_VALUES,
} from '@/lib/domain/rfq'
import { isFull, netTotal, splitOffers, awardWindows, averageSavingPct } from '@/lib/domain/compare'

/**
 * RFQ module reads and writes (WAVE3_SCREEN_MAP §2). Reads return plain data; copy + formatting happen in the
 * components. Every check-then-write runs inside withStoreLock; ids are allocated inside the lock.
 */

const byId = (rows) => Object.fromEntries((rows ?? []).map((r) => [r.id, r]))
const leanProduct = (p) => (p ? { id: p.id, name: p.name, code: p.code, unit: p.unit } : null)
const branchList = (org) => (org.branches ?? []).map((b) => ({ id: b.id, name: b.name, shortName: b.shortName ?? b.name }))

async function base() {
  const [rfqs, offers, providers, products, org, settings, pos, users] = await Promise.all([
    readCollection('rfqs'), readCollection('rfqOffers'), readCollection('providers'), readCollection('products'),
    readCollection('org'), readCollection('settings'), readCollection('purchaseOrders'), readCollection('users'),
  ])
  const offersByRfq = {}
  for (const o of offers) (offersByRfq[o.rfqId] ??= []).push(o)
  return {
    rfqs, offers, offersByRfq, providersById: byId(providers), providers, productsById: byId(products), products, org, settings,
    today: settings.today, pos, posById: byId(pos), usersById: byId(users),
  }
}

/** Last PO unit price per product (latest PO by createdAt, cancelled excluded): decision 7. */
function lastPoPrices(pos) {
  const out = {}
  for (const po of [...pos].filter((p) => p.status !== 'cancelled').sort((a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')))) {
    for (const l of po.lines ?? []) if (l.priceHalalas) out[l.productId] = l.priceHalalas
  }
  return out
}

/* ----------------------------------------------------------------------------------------------------------------- */
/* My RFQs                                                                                                            */
/* ----------------------------------------------------------------------------------------------------------------- */

function mineRow(r, ctx) {
  const offers = ctx.offersByRfq[r.id] ?? []
  const fullNets = offers.filter((o) => isFull(r, o)).map(netTotal)
  const won = r.awardedOfferId ? offers.find((o) => o.id === r.awardedOfferId) : null
  const po = r.poId ? ctx.posById[r.poId] : null
  return {
    id: r.id,
    title: r.title,
    productsCount: (r.lines ?? []).length,
    scope: r.scope ?? 'market',
    invitedCount: (r.invitedProviderIds ?? []).length,
    source: r.source ?? null,
    status: r.status,
    branchId: r.branchId,
    offersCount: offers.length,
    bestTotal: fullNets.length ? Math.min(...fullNets) : null,
    closesAt: r.closesAt,
    daysLeft: daysFrom(ctx.today, r.closesAt),
    editedAt: r.editedAt ?? r.createdAt ?? null,
    editedDays: r.editedAt || r.createdAt ? -daysFrom(ctx.today, r.editedAt ?? r.createdAt) : null,
    awardedAt: r.awardedAt ?? po?.createdAt ?? null,
    poId: r.poId ?? null,
    wonProvider: won ? ctx.providersById[won.providerId]?.name ?? null : null,
    received: !!po && ['delivered', 'closed'].includes(po.status),
    estimate: estimate(r.lines),
  }
}

export async function getMyRfqsView({ q = '', branch = 'all', period, status = 'all' } = {}) {
  const ctx = await base()
  const { today } = ctx
  const mine = ctx.rfqs.filter((r) => r.direction === 'mine')
  const rows = filterMine(mine, { q, branch, period, status, today, productsById: ctx.productsById }).map((r) => mineRow(r, ctx))

  const open = mine.filter((r) => isRfqOpen(r, today))
  const closingWeek = open.filter((r) => r.closesAt <= addDays(today, 7)).length
  const mineIds = new Set(mine.map((r) => r.id))
  const received = ctx.offers.filter((o) => mineIds.has(o.rfqId) && o.providerId !== 'org' && o.receivedAt)
  const in30 = received.filter((o) => o.receivedAt.slice(0, 10) > addDays(today, -30)).length
  const in7 = received.filter((o) => o.receivedAt.slice(0, 10) > addDays(today, -7)).length
  const offersById = byId(ctx.offers)
  const { current, previous } = awardWindows(mine, { today, poById: ctx.posById })
  const avg = averageSavingPct(current, offersById)
  const prevAvg = averageSavingPct(previous, offersById)
  const awaiting = mine.filter((r) => r.status === 'offers-in')
  return {
    today,
    empty: mine.length === 0,
    rows,
    branches: branchList(ctx.org),
    kpis: {
      open: open.length,
      closingWeek,
      offers30: in30,
      offers7: in7,
      avgSaving: avg,
      avgSavingDelta: avg != null && prevAvg != null ? avg - prevAvg : null,
      awaiting: awaiting.length,
      awaitingPast: awaiting.filter((r) => r.closesAt && r.closesAt < today).length,
    },
  }
}

/* ----------------------------------------------------------------------------------------------------------------- */
/* Incoming                                                                                                           */
/* ----------------------------------------------------------------------------------------------------------------- */

function offerSheetData(r, ctx, batches) {
  const myOffer = r.myOfferId ? ctx.offers.find((o) => o.id === r.myOfferId) : null
  return {
    id: r.id,
    buyer: ctx.providersById[r.buyerProviderId]?.name ?? null,
    closesAt: r.closesAt,
    paymentTerms: r.paymentTerms ?? null,
    readOnly: incomingGroup(r, ctx.today) !== 'awaiting',
    lines: (r.lines ?? []).map((l) => {
      const eligible = eligibleBatches(batches, l, { today: ctx.today })
      return {
        productId: l.productId,
        product: leanProduct(ctx.productsById[l.productId]),
        qty: l.qty,
        minShelfLifeMonths: l.minShelfLifeMonths ?? null,
        batches: eligible.map((b) => ({ id: b.id, expiry: b.expiry ?? null, free: availableQty(b), priceHalalas: b.priceHalalas ?? null, branchId: b.branchId })),
      }
    }),
    myOffer: myOffer
      ? { id: myOffer.id, lines: myOffer.lines, deliveryDays: myOffer.deliveryDays, validUntil: myOffer.validUntil ?? null }
      : null,
  }
}

export async function getIncomingView({ q = '', branch = 'all', period, status = 'all', offer = null } = {}) {
  const ctx = await base()
  const { today } = ctx
  const batches = await readCollection('batches')
  const branchIds = (ctx.org.branches ?? []).filter((b) => b.sell !== false).map((b) => b.id)
  const incoming = ctx.rfqs
    .filter((r) => r.direction === 'incoming')
    .map((r) => ({ ...r, supply: canSupply(r, batches, { today, branchIds }) }))
    .map((r) => ({ ...r, coverBranches: r.supply.coverBranches }))
  const rows = filterIncoming(incoming, { q, branch, period, status, today, productsById: ctx.productsById, buyersById: ctx.providersById }).map((r) => {
    const my = r.myOfferId ? ctx.offers.find((o) => o.id === r.myOfferId) : null
    return {
      id: r.id,
      buyer: ctx.providersById[r.buyerProviderId]?.name ?? null,
      productsCount: (r.lines ?? []).length,
      group: incomingGroup(r, today),
      myStatus: incomingGroup(r, today) === 'ended' && (r.myStatus ?? 'awaiting') === 'awaiting' ? 'ended' : r.myStatus ?? 'awaiting',
      closesAt: r.closesAt,
      daysLeft: daysFrom(today, r.closesAt),
      estimate: estimate(r.lines),
      have: r.supply.have,
      total: r.supply.total,
      missing: r.supply.missing[0] ? leanProduct(ctx.productsById[r.supply.missing[0]]) : null,
      myOfferTotal: my ? netTotal(my) : null,
      myRank: r.myRank ?? null,
      offersCount: r.offersCount ?? null,
      soId: r.soId ?? null,
    }
  })

  const open = incoming.filter((r) => r.status === 'open' && (!r.closesAt || r.closesAt >= today))
  const matching = open.filter((r) => r.supply.have > 0)
  const awaiting = incoming.filter((r) => isIncomingOpen(r, today))
  const orgOffers = ctx.offers.filter((o) => o.providerId === 'org' && o.receivedAt)
  const thisMonth = orgOffers.filter((o) => o.receivedAt.slice(0, 10) > addDays(today, -30)).length
  const lastMonth = orgOffers.filter((o) => o.receivedAt.slice(0, 10) <= addDays(today, -30) && o.receivedAt.slice(0, 10) > addDays(today, -60)).length
  const won = incoming.filter((r) => r.myStatus === 'won').length
  const decided = won + incoming.filter((r) => r.myStatus === 'lost' && r.myOfferId).length

  const target = offer ? incoming.find((r) => r.id === offer) : null
  return {
    today,
    empty: incoming.length === 0,
    rows,
    branches: branchList(ctx.org).filter((b) => branchIds.includes(b.id)),
    kpis: {
      matching: matching.length,
      matchingNew: matching.filter((r) => String(r.sentAt ?? '').slice(0, 10) > addDays(today, -7)).length,
      openInMarket: open.length,
      awaiting: awaiting.length,
      awaitingMaxDays: awaiting.length ? Math.max(...awaiting.map((r) => daysFrom(today, r.closesAt) ?? 0)) : null,
      offersSent: thisMonth,
      offersSentDelta: thisMonth - lastMonth,
      winRate: decided ? (won / decided) * 100 : null,
      won,
      decided,
    },
    sheet: target ? offerSheetData(target, ctx, batches) : null,
    sheetMissing: !!offer && !target,
  }
}

/* ----------------------------------------------------------------------------------------------------------------- */
/* Detail                                                                                                             */
/* ----------------------------------------------------------------------------------------------------------------- */

export async function getRfqDetail(id) {
  const ctx = await base()
  const r = ctx.rfqs.find((x) => x.id === id && x.direction === 'mine')
  if (!r) return null
  if (r.status === 'draft') return { redirect: `/rfq/new?draft=${encodeURIComponent(r.id)}` }
  const offers = ctx.offersByRfq[r.id] ?? []
  const { full, partial } = splitOffers(r, offers)
  const bestFull = full.length ? Math.min(...full.map(netTotal)) : null
  const rowOf = (o) => ({
    id: o.id,
    provider: ctx.providersById[o.providerId]?.name ?? null,
    rating: ctx.providersById[o.providerId]?.rating ?? null,
    covered: o.lines.length,
    total: (r.lines ?? []).length,
    deliveryDays: o.deliveryDays ?? null,
    net: netTotal(o),
    best: isFull(r, o) && netTotal(o) === bestFull,
    status: o.status,
  })
  const sorted = [
    ...[...full].sort((a, b) => netTotal(a) - netTotal(b)),
    ...[...partial].sort((a, b) => b.lines.length - a.lines.length || netTotal(a) - netTotal(b)),
  ].map(rowOf)
  const sender = ctx.usersById[r.sentBy ?? r.createdBy ?? ctx.settings.currentUserId]
  const branch = (ctx.org.branches ?? []).find((b) => b.id === r.branchId)
  return {
    today: ctx.today,
    rfq: {
      id: r.id, title: r.title, status: r.status, sentAt: r.sentAt, closesAt: r.closesAt, deliverBy: r.deliverBy,
      scope: r.scope ?? 'market', invitedCount: (r.invitedProviderIds ?? []).length, paymentTerms: r.paymentTerms ?? null,
      pricesBeforeVat: r.pricesBeforeVat !== false, note: r.note ?? null, viewedBy: r.viewedBy ?? 0, poId: r.poId ?? null,
      daysLeft: daysFrom(ctx.today, r.closesAt),
    },
    sender: sender?.name ?? null,
    branch: branch ? branch.name : null,
    items: (r.lines ?? []).map((l) => {
      const prices = offers.map((o) => o.lines.find((x) => x.productId === l.productId)?.priceHalalas).filter((p) => p != null)
      return {
        productId: l.productId,
        product: leanProduct(ctx.productsById[l.productId]),
        qty: l.qty,
        lastPrice: l.targetPriceHalalas ?? null,
        minShelfLifeMonths: l.minShelfLifeMonths ?? null,
        offers: prices.length,
        bestPrice: prices.length ? Math.min(...prices) : null,
      }
    }),
    offers: sorted,
  }
}

/* ----------------------------------------------------------------------------------------------------------------- */
/* New RFQ form                                                                                                       */
/* ----------------------------------------------------------------------------------------------------------------- */

export async function getNewRfqForm({ draftId = null, productId = null, qty = null, fromId = null, missing = null, providerId = null } = {}) {
  const ctx = await base()
  const last = lastPoPrices(ctx.pos)
  const products = ctx.products
    .map((p) => ({ ...leanProduct(p), lastPriceHalalas: last[p.id] ?? null }))
    .sort((a, b) => String(a.name?.ar ?? '').localeCompare(String(b.name?.ar ?? ''), 'ar'))
  const suppliers = ctx.providers
    .filter((p) => (p.relations ?? []).some((x) => x === 'supplier' || x === 'directory'))
    .map((p) => ({ id: p.id, name: p.name, city: p.city ?? null, rating: p.rating ?? null }))
  let draft = null
  let draftMissing = false
  if (draftId) {
    const r = ctx.rfqs.find((x) => x.id === draftId && x.direction === 'mine' && x.status === 'draft')
    if (r) {
      draft = {
        id: r.id, source: r.source ?? null, createdAt: r.createdAt ?? r.editedAt ?? null,
        lines: (r.lines ?? []).map((l) => ({ productId: l.productId, qty: l.qty ?? null, targetPriceHalalas: l.targetPriceHalalas ?? null, minShelfLifeMonths: l.minShelfLifeMonths ?? null })),
        branchId: r.branchId ?? null, deliverBy: r.deliverBy ?? null, closesAt: r.closesAt ?? null,
        paymentTerms: PAYMENT_VALUES.includes(r.paymentTerms) ? r.paymentTerms : 'net-30',
        scope: r.scope ?? 'market', invitedProviderIds: r.invitedProviderIds ?? [],
        note: typeof r.note === 'string' ? r.note : (r.note?.ar ?? r.note?.en ?? ''),
        noteText: r.note ?? null,
      }
    } else draftMissing = true
  }
  let prefill = !draft && productId && ctx.productsById[productId]
    ? [{ productId, qty: Number.parseInt(qty, 10) > 0 ? Number.parseInt(qty, 10) : null, targetPriceHalalas: last[productId] ?? null, minShelfLifeMonths: null }]
    : null
  // `?from=<rfqId>&missing=<ids>` (Compare › partial offer › request missing): copy those lines from the source RFQ.
  const src = !draft && !prefill && fromId ? ctx.rfqs.find((x) => x.id === fromId && x.direction === 'mine') : null
  if (src) {
    const want = new Set(String(missing ?? '').split(',').map((x) => x.trim()).filter(Boolean))
    const lines = (src.lines ?? []).filter((l) => !want.size || want.has(l.productId)).filter((l) => ctx.productsById[l.productId])
    if (lines.length) {
      prefill = lines.map((l) => ({ productId: l.productId, qty: l.qty ?? null, targetPriceHalalas: last[l.productId] ?? l.targetPriceHalalas ?? null, minShelfLifeMonths: l.minShelfLifeMonths ?? null }))
    }
  }
  return {
    today: ctx.today,
    currentBranchId: ctx.settings.currentBranchId,
    branches: branchList(ctx.org),
    products,
    suppliers,
    marketCount: suppliers.length,
    draft,
    draftMissing,
    prefill,
    // `?provider=<id>` (Providers › «اطلب أسعار منهم»): send to that provider only
    invite: !draft && providerId && suppliers.some((s) => s.id === providerId) ? [providerId] : null,
  }
}

/* ----------------------------------------------------------------------------------------------------------------- */
/* Writes                                                                                                             */
/* ----------------------------------------------------------------------------------------------------------------- */

/** Normalise the posted form (types only; rules live in validateRfqForm). */
function cleanForm(form = {}) {
  const int = (v) => (v === '' || v == null ? null : Number(v))
  return {
    lines: (Array.isArray(form.lines) ? form.lines : []).map((l) => ({
      productId: l?.productId || null,
      qty: int(l?.qty),
      targetPriceHalalas: int(l?.targetPriceHalalas),
      minShelfLifeMonths: int(l?.minShelfLifeMonths),
    })),
    branchId: form.branchId || null,
    deliverBy: form.deliverBy || null,
    closesAt: form.closesAt || null,
    paymentTerms: form.paymentTerms || 'net-30',
    scope: form.scope === 'selected' ? 'selected' : 'market',
    invitedProviderIds: form.scope === 'selected' && Array.isArray(form.invitedProviderIds) ? [...new Set(form.invitedProviderIds.map(String))] : [],
    note: typeof form.note === 'string' && form.note.trim() ? form.note.trim().slice(0, 1000) : null,
  }
}

/** Keep a draft's title only while its product set is unchanged; otherwise build it like a new RFQ's. */
function keepTitle(prev, lines, productsById) {
  const ids = (ls) => [...new Set((ls ?? []).map((l) => l.productId).filter(Boolean))].sort().join('|')
  return prev?.title && ids(prev.lines) === ids(lines) ? prev.title : draftTitle(lines, productsById)
}

function firstError(v) {
  const e = Object.values(v.errors)[0] ?? Object.values(Object.values(v.lines)[0] ?? {})[0]
  return new ActionError(e ?? 'invalidBody')
}

async function checkForm(form, mode, today) {
  const [products, org, providers] = await Promise.all([readCollection('products'), readCollection('org'), readCollection('providers')])
  const v = validateRfqForm(form, {
    today, mode,
    productIds: products.map((p) => p.id),
    branchIds: (org.branches ?? []).map((b) => b.id),
    providerIds: providers.map((p) => p.id),
  })
  if (!v.ok) throw firstError(v)
  return byId(products)
}

/** Draft row in the store for `draftId` (must be mine + draft), or null. */
async function existingDraft(draftId) {
  if (!draftId) return null
  const rfqs = await readCollection('rfqs')
  const r = rfqs.find((x) => x.id === draftId)
  if (!r || r.direction !== 'mine') throw new ActionError('notFound', 404)
  if (r.status !== 'draft') throw new ActionError('rfqNotDraft', 409)
  return r
}

/** Save draft (map §2.6 B): create or update a `draft` rfqs row. Returns { id }. */
export function saveDraft({ draftId = null, form, userId }) {
  return withStoreLock(async () => {
    const { today, at } = await businessNow()
    const f = cleanForm(form)
    f.lines = f.lines.filter((l) => l.productId || l.qty)
    const productsById = await checkForm(f, 'draft', today)
    const prev = await existingDraft(draftId)
    const id = prev?.id ?? (await allocateDocNoLocked('rfqs', 'RFQ', { today }))
    const lines = f.lines.filter((l) => l.productId)
    const row = {
      ...(prev ?? {}),
      id, direction: 'mine',
      title: keepTitle(prev, lines, productsById),
      lines, status: 'draft', branchId: f.branchId, paymentTerms: f.paymentTerms, pricesBeforeVat: true, scope: f.scope,
      invitedProviderIds: f.invitedProviderIds, awardedOfferId: null, poId: null,
      note: f.note ? { ar: f.note, en: f.note } : null,
      sentAt: null, closesAt: f.closesAt, deliverBy: f.deliverBy, viewedBy: 0,
      editedAt: at, createdAt: prev?.createdAt ?? at, createdBy: prev?.createdBy ?? userId,
      source: prev?.source ?? null, recommendationId: prev?.recommendationId ?? null,
    }
    await updateCollection('rfqs', (rows) => (prev ? rows.map((r) => (r.id === id ? row : r)) : [...rows, row]))
    return { id }
  })
}

/** Send (map §2.6 C): re-validate, then write the rfqs row as `sent`. A draft keeps its id. Returns { id }. */
export function sendRfq({ draftId = null, form, userId }) {
  return withStoreLock(async () => {
    const { today, at } = await businessNow()
    const f = cleanForm(form)
    f.lines = f.lines.filter((l) => l.productId || l.qty)
    const productsById = await checkForm(f, 'send', today)
    if (f.branchId) await assertModuleOnForBranch(f.branchId, 'rfq')
    const prev = await existingDraft(draftId)
    const id = prev?.id ?? (await allocateDocNoLocked('rfqs', 'RFQ', { today }))
    const row = {
      ...(prev ?? {}),
      id, direction: 'mine',
      title: keepTitle(prev, f.lines, productsById),
      lines: f.lines, status: 'sent', branchId: f.branchId, paymentTerms: f.paymentTerms, pricesBeforeVat: true,
      scope: f.scope, invitedProviderIds: f.invitedProviderIds, awardedOfferId: null, poId: null,
      note: f.note ? { ar: f.note, en: f.note } : null,
      sentAt: at, sentBy: userId, closesAt: f.closesAt, deliverBy: f.deliverBy, viewedBy: 0,
      editedAt: at, createdAt: prev?.createdAt ?? at, createdBy: prev?.createdBy ?? userId,
      source: prev?.source ?? null, recommendationId: prev?.recommendationId ?? null,
    }
    await updateCollection('rfqs', (rows) => (prev ? rows.map((r) => (r.id === id ? row : r)) : [...rows, row]))
    return { id }
  })
}

/** Close (map §2.6 D, not designed): sent / offers-in → closed. Offers stay as they are. */
export function closeRfq({ id, userId }) {
  return withStoreLock(async () => {
    const { at } = await businessNow()
    const rfqs = await readCollection('rfqs')
    const r = rfqs.find((x) => x.id === id)
    if (!r || r.direction !== 'mine') throw new ActionError('notFound', 404)
    if (r.status !== 'sent' && r.status !== 'offers-in') throw new ActionError('rfqNotOpen', 409)
    await updateCollection('rfqs', (rows) => rows.map((x) => (x.id === id ? { ...x, status: 'closed', closedAt: at, closedBy: userId } : x)))
    return { id }
  })
}

/**
 * Submit offer on an incoming RFQ (map §2.7 d): writes an rfqOffers row from us (providerId 'org', status submitted)
 * and sets the RFQ's myStatus 'submitted', myOfferId, offersCount + 1. No stock is reserved.
 */
export function submitOffer({ rfqId, offer, userId }) {
  return withStoreLock(async () => {
    const { today, at } = await businessNow()
    const [rfqs, batches, offers] = await Promise.all([readCollection('rfqs'), readCollection('batches'), readCollection('rfqOffers')])
    const r = rfqs.find((x) => x.id === rfqId)
    if (!r || r.direction !== 'incoming') throw new ActionError('notFound', 404)
    if (r.status !== 'open' || (r.myStatus && r.myStatus !== 'awaiting')) throw new ActionError('offerExists', 409)
    if (r.closesAt && r.closesAt < today) throw new ActionError('rfqClosed', 409)
    if (offers.some((o) => o.rfqId === rfqId && o.providerId === 'org')) throw new ActionError('offerExists', 409)
    const clean = {
      lines: (Array.isArray(offer?.lines) ? offer.lines : []).map((l) => ({
        productId: l?.productId, batchId: l?.batchId, qty: Number(l?.qty), priceHalalas: Number(l?.priceHalalas),
      })),
      deliveryDays: Number(offer?.deliveryDays),
      validUntil: offer?.validUntil ?? null,
    }
    const batchesById = byId(batches)
    // Only batches of the products asked for, held in a selling branch (sell !== false); anything else is a bad body.
    const org = await readCollection('org')
    const selling = new Set((org.branches ?? []).filter((b) => b.sell !== false).map((b) => b.id))
    const asked = new Set((r.lines ?? []).map((l) => l.productId))
    for (const l of clean.lines) {
      const b = batchesById[l.batchId]
      if (!asked.has(l.productId) || (b && (b.productId !== l.productId || !selling.has(b.branchId)))) throw new ActionError('invalidBody', 400)
    }
    const v = validateOffer(r, clean, { today, batchesById })
    if (!v.ok) throw firstError(v)
    const id = await allocateDocNoLocked('rfqOffers', 'OFR', { today })
    const lines = clean.lines.map((l) => ({ productId: l.productId, qty: l.qty, priceHalalas: l.priceHalalas, batchNo: l.batchId, expiry: batchesById[l.batchId]?.expiry ?? null }))
    const expiries = lines.map((l) => l.expiry).filter(Boolean).sort()
    const row = {
      id, rfqId, providerId: 'org', lines, deliveryDays: clean.deliveryDays, deliveryAt: addDays(today, clean.deliveryDays),
      paymentTerms: r.paymentTerms ?? null, expiry: expiries[0] ?? null, validUntil: clean.validUntil, note: null,
      status: 'submitted', receivedAt: at, createdBy: userId,
    }
    await updateCollection('rfqOffers', (rows) => [...rows, row])
    await updateCollection('rfqs', (rows) => rows.map((x) => (x.id === rfqId ? { ...x, myStatus: 'submitted', myOfferId: id, myRank: null, offersCount: (x.offersCount ?? 0) + 1 } : x)))
    return { id, total: linesNet(lines) }
  })
}

