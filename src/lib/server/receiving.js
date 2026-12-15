import 'server-only'
import { readCollection, updateCollection, withStoreLock } from './store'
import { ActionError } from './http'
import { receiveIntoBatchLocked, holdForReturnLocked, releaseReturnHoldLocked, collectReturnLocked } from './stock-actions'
import { advancePoLocked, allocateDocNoLocked, businessNow } from './procurement'
import { recordPurchaseInvoiceLocked } from './invoices-core'
import { matches } from '@/lib/domain/stock-views'
import { listedByBatch } from '@/lib/domain/assistant'
import { poTotalWithVat } from '@/lib/domain/po-status'
import { nextDocNo } from '@/lib/domain/ids'
import { toHijri } from '@/lib/dates'
import { providerContact } from '@/lib/domain/purchase-orders'
import {
  RECEIVABLE, CONDITIONS, RETURN_REASONS, COMPENSATIONS, RETURN_STATUSES, OPEN_RETURN, AWAITING_STATUSES,
  awaitingStatus, arrivalCaption, sortAwaiting, linesSummary, awaitingKpis, receivingTimeKpi, discrepancies30,
  receiptValue, receiptsKpis, returnValue, returnsKpis, returnableQty, periodFrom, lineOutcome, receiveTotals,
  validateReceive, returnLinesFromReceive, newBatchPrice, durationMinutes, shortName,
} from '@/lib/domain/receiving'
import ar from '../../../messages/ar/receiving.json'
import en from '../../../messages/en/receiving.json'

/**
 * Receiving & returns: reads for the three tabs and the receive page, and the writes (receive, draft, return).
 * Every function returns plain serialisable data; copy and formatting happen in the components. Data beats Figma.
 */

const branchIdOf = (v) => (v && v !== 'all' ? v : null)
const both = (t) => (t == null ? [] : typeof t === 'string' ? [t] : [t.ar, t.en].filter(Boolean))
const leanProduct = (p) => (p ? { id: p.id, name: p.name, code: p.code, unit: p.unit } : null)
const isLive = (b) => b.status !== 'written-off' && b.status !== 'sold-out' && (b.qtyOnHand ?? 0) > 0

async function base() {
  const [settings, org, products, providers, users, pos, receipts, returns, batches] = await Promise.all([
    readCollection('settings'), readCollection('org'), readCollection('products'), readCollection('providers'),
    readCollection('users'), readCollection('purchaseOrders'), readCollection('receipts'), readCollection('returns'),
    readCollection('batches'),
  ])
  const byId = (xs) => Object.fromEntries(xs.map((x) => [x.id, x]))
  return {
    today: settings.today, settings, org,
    branches: (org.branches ?? []).map((b) => ({ id: b.id, name: b.name, shortName: b.shortName ?? b.name })),
    productsById: byId(products), providersById: byId(providers), usersById: byId(users), posById: byId(pos), batchesById: byId(batches),
    pos, receipts: receipts.filter((r) => r.status !== 'draft'), drafts: receipts.filter((r) => r.status === 'draft'), returns, batches,
  }
}

const providerName = (s, id) => s.providersById[id]?.name ?? null
/** The provider's order desk for «تواصل مع المزوّد» (WhatsApp / email / call), or null. */
const contactOf = (s, id) => providerContact(s.providersById[id], { order: true })

/** Data of the return sheet (all tabs): receipts newest first with their returnable lines. */
async function returnForm(s) {
  const listings = await readCollection('listings')
  const held = listedByBatch(s.batches, listings)
  const free = (id) => {
    const b = s.batchesById[id]
    if (!b || !isLive(b)) return 0
    return Math.max(0, b.qtyOnHand - (b.qtyReserved ?? 0) - (held.get(id) ?? 0))
  }
  const receipts = [...s.receipts]
    .sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)))
    .map((r) => {
      const po = s.posById[r.poId]
      const price = Object.fromEntries((po?.lines ?? []).map((l) => [l.productId, l.priceHalalas]))
      return {
        id: r.id, providerName: providerName(s, r.providerId),
        lines: r.lines
          .filter((l) => (l.qtyReceived ?? 0) > 0 && l.batchId)
          .map((l) => ({
            productId: l.productId, product: leanProduct(s.productsById[l.productId]), batchId: l.batchId, qtyReceived: l.qtyReceived,
            max: returnableQty({ grnId: r.id, batchId: l.batchId, qtyReceived: l.qtyReceived, returns: s.returns, free: free(l.batchId) }),
            priceHalalas: price[l.productId] ?? s.batchesById[l.batchId]?.costHalalas ?? 0,
          })),
      }
    })
  return { receipts }
}

/** KPIs shared by the Awaiting tab (receiving time + discrepancies). */
function shared(s) {
  const t = receivingTimeKpi(s.receipts, s.today)
  return { minutes: t.minutes, minutesDelta: t.delta, discrepancies: discrepancies30(s.receipts, s.today) }
}

// ── Awaiting receipt ─────────────────────────────────────────────────────────────────────────────────────────

export async function getAwaitingTab({ branch = 'all', q = '', status = 'all' } = {}) {
  const s = await base()
  const open = s.pos.filter((p) => RECEIVABLE.includes(p.status))
  const draftPo = new Set(s.drafts.map((d) => d.poId))
  const rows = sortAwaiting(open)
    .filter((p) => !branchIdOf(branch) || p.branchId === branch)
    .filter((p) => status === 'all' || awaitingStatus(p) === status)
    .filter((p) => matches(q, [p.id, p.trackingNo ?? '', ...both(providerName(s, p.providerId))]))
    .map((p) => ({
      id: p.id, providerName: providerName(s, p.providerId), contact: contactOf(s, p.providerId), branchId: p.branchId, status: awaitingStatus(p),
      ...linesSummary(p.lines, s.productsById), trackingNo: p.trackingNo ?? null, shipped: p.status === 'shipped',
      expectedAt: p.expectedAt ?? null, arrival: arrivalCaption(p, s.today), totalHalalas: poTotalWithVat(p), hasDraft: draftPo.has(p.id),
    }))
  return {
    today: s.today, branches: s.branches, statuses: AWAITING_STATUSES, rows,
    kpis: { ...awaitingKpis(open, s.today), ...shared(s) },
    empty: open.length === 0,
    returnForm: await returnForm(s),
  }
}

// ── Receipts ─────────────────────────────────────────────────────────────────────────────────────────────────

function receiptRow(s, r) {
  const sumR = linesSummary(r.lines, s.productsById, 'qtyReceived')
  const ordered = r.lines.reduce((n, l) => n + (l.qtyOrdered ?? 0), 0)
  const issueLine = r.lines.find((l) => (l.qtyDamaged ?? 0) > 0) ?? r.lines.find((l) => (l.qtyOrdered ?? 0) > (l.qtyReceived ?? 0))
  const issue = issueLine
    ? (() => {
        const damaged = issueLine.qtyDamaged ?? 0
        const qty = damaged > 0 ? damaged : (issueLine.qtyOrdered ?? 0) - (issueLine.qtyReceived ?? 0)
        return { kind: damaged > 0 ? 'damaged' : 'short', qty, product: leanProduct(s.productsById[issueLine.productId]) }
      })()
    : null
  return {
    id: r.id, poId: r.poId, providerName: providerName(s, r.providerId), branchId: r.branchId,
    count: sumR.count, qtyReceived: sumR.qty, unit: sumR.unit, qtyOrdered: ordered,
    batchCount: new Set(r.lines.filter((l) => (l.qtyReceived ?? 0) > 0 && l.batchId).map((l) => l.batchId)).size,
    issue, receivedAt: r.receivedAt, byName: s.usersById[r.byUserId]?.name ?? null, status: r.status,
    valueHalalas: receiptValue(r, s.posById[r.poId]),
  }
}

function receiptDetail(s, id) {
  const r = s.receipts.find((x) => x.id === id)
  if (!r) return null
  const po = s.posById[r.poId]
  const price = Object.fromEntries((po?.lines ?? []).map((l) => [l.productId, l.priceHalalas]))
  return {
    ...receiptRow(s, r), note: r.note ?? null, invoiceId: r.invoiceId ?? s.posById[r.poId]?.invoiceId ?? null,
    lines: r.lines.map((l) => ({
      productId: l.productId, product: leanProduct(s.productsById[l.productId]), qtyOrdered: l.qtyOrdered, qtyReceived: l.qtyReceived,
      qtyDamaged: l.qtyDamaged ?? 0, qtyShort: Math.max(0, (l.qtyOrdered ?? 0) - (l.qtyReceived ?? 0) - (l.qtyDamaged ?? 0)),
      batchId: l.batchId, expiry: l.expiry ?? null, condition: l.condition ?? 'good', issue: l.issue ?? null, priceHalalas: price[l.productId] ?? null,
    })),
    returnIds: s.returns.filter((x) => x.grnId === r.id).map((x) => x.id),
  }
}

const inPeriod = (iso, from) => !from || String(iso ?? '').slice(0, 10) >= from

export async function getReceiptsTab({ branch = 'all', q = '', status = 'all', period = '90', grn = null } = {}) {
  const s = await base()
  const valueOf = (r) => receiptValue(r, s.posById[r.poId])
  const from = periodFrom(s.today, period)
  const rows = [...s.receipts]
    .sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)) || String(b.id).localeCompare(String(a.id)))
    .filter((r) => !branchIdOf(branch) || r.branchId === branch)
    .filter((r) => status === 'all' || r.status === status)
    .filter((r) => inPeriod(r.receivedAt, from))
    .filter((r) => matches(q, [r.id, r.poId, ...both(providerName(s, r.providerId))]))
    .map((r) => receiptRow(s, r))
  return {
    today: s.today, branches: s.branches, rows,
    kpis: receiptsKpis(s.receipts, s.today, valueOf),
    empty: s.receipts.length === 0,
    detail: grn ? receiptDetail(s, grn) : null,
    returnForm: await returnForm(s),
  }
}

// ── Returns ──────────────────────────────────────────────────────────────────────────────────────────────────

function returnRow(s, r) {
  const l = r.lines[0]
  const p = leanProduct(s.productsById[l?.productId])
  return {
    id: r.id, providerName: providerName(s, r.providerId), contact: contactOf(s, r.providerId), grnId: r.grnId ?? null, poId: r.poId ?? null,
    product: p, qty: l?.qty ?? 0, reason: l?.reason ?? null, lineCount: r.lines.length, createdAt: r.createdAt, status: r.status,
    cancellable: r.status === 'awaiting-provider' && !r.fromReceipt, qtyHeld: r.lines.reduce((n, x) => n + (x.qtyHeld ?? 0), 0),
    branchId: s.posById[r.poId]?.branchId ?? null,
    valueHalalas: returnValue(r, s.posById[r.poId], s.batchesById),
  }
}

function returnDetail(s, id) {
  const r = s.returns.find((x) => x.id === id)
  if (!r) return null
  return {
    ...returnRow(s, r), compensation: r.compensation ?? null, details: r.details ?? null, resolvedAt: r.resolvedAt ?? null, offer: r.offer ?? null,
    lines: r.lines.map((l) => ({ productId: l.productId, product: leanProduct(s.productsById[l.productId]), batchId: l.batchId, qty: l.qty, qtyHeld: l.qtyHeld ?? 0, reason: l.reason ?? null })),
    cancellable: r.status === 'awaiting-provider' && !r.fromReceipt,
  }
}

export async function getReturnsTab({ branch = 'all', q = '', status = 'all', period = '90', ret = null } = {}) {
  const s = await base()
  const valueOf = (r) => returnValue(r, s.posById[r.poId], s.batchesById)
  const from = periodFrom(s.today, period)
  const all = [...s.returns].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || String(b.id).localeCompare(String(a.id)))
  const rows = all
    .filter((r) => !branchIdOf(branch) || s.posById[r.poId]?.branchId === branch)
    .filter((r) => status === 'all' || r.status === status)
    // A highlighted return (?ret=) stays in the list whatever the period.
    .filter((r) => r.id === ret || inPeriod(r.createdAt, from))
    .filter((r) => matches(q, [r.id, r.grnId ?? '', r.poId ?? '', ...both(providerName(s, r.providerId))]))
    .map((r) => returnRow(s, r))
  return {
    today: s.today, branches: s.branches, statuses: RETURN_STATUSES, rows,
    kpis: returnsKpis(s.returns, s.today, valueOf),
    empty: s.returns.length === 0,
    detail: ret ? returnDetail(s, ret) : null,
    returnForm: await returnForm(s),
  }
}

/** Users who may receive this PO (the receive page's «المستلم» list; confirmReceipt accepts only these). */
function receiversFor(po, users, roles) {
  return users.filter((u) => {
    const role = roles.find((r) => r.id === u.roleId)
    const ok = ['role-admin', 'role-stock'].includes(u.roleId) || role?.modules === '*'
    const branchOk = u.branchIds === 'all' || (Array.isArray(u.branchIds) && u.branchIds.includes(po.branchId))
    return ok && branchOk && u.status === 'active'
  })
}

// ── Receive page ─────────────────────────────────────────────────────────────────────────────────────────────

/** null = unknown PO; { redirect } when the PO is not waiting on a receipt; else the form data. */
export async function getReceivePage(poId) {
  const s = await base()
  const po = s.posById[poId]
  if (!po) return null
  if (!RECEIVABLE.includes(po.status)) return { redirect: `/purchase-orders/${po.id}` }
  const draft = s.drafts.find((d) => d.poId === po.id) ?? null
  const noExpiryOf = (productId) => {
    const bs = s.batches.filter((b) => b.productId === productId)
    return bs.length > 0 && bs.every((b) => b.expiry == null)
  }
  const users = receiversFor(po, Object.values(s.usersById), await readCollection('roles')).map((u) => ({ id: u.id, name: u.name }))
  const year = toHijri(s.today).year
  const draftLine = (productId) => draft?.lines.find((l) => l.productId === productId)
  return {
    today: s.today,
    po: {
      id: po.id, providerName: providerName(s, po.providerId), trackingNo: po.trackingNo ?? null, arrivedAt: po.arrivedAt ?? null,
      expectedAt: po.expectedAt ?? null, branchId: po.branchId, branch: s.branches.find((b) => b.id === po.branchId) ?? null, status: po.status,
    },
    lines: po.lines.map((l) => {
      const d = draftLine(l.productId)
      return {
        productId: l.productId, product: leanProduct(s.productsById[l.productId]), ordered: l.qty, priceHalalas: l.priceHalalas,
        received: d?.qtyReceived ?? l.qty, batchId: d?.batchId ?? l.batchNo ?? '', expiry: d?.expiry ?? l.expiry ?? null,
        condition: d?.condition ?? 'good', noExpiry: noExpiryOf(l.productId),
      }
    }),
    users,
    receiver: {
      byUserId: draft?.byUserId ?? (users.some((u) => u.id === s.settings.currentUserId) ? s.settings.currentUserId : users[0]?.id ?? null),
      receivedOn: draft?.receivedOn ?? s.today,
      note: draft?.note ?? '',
      openReturn: draft?.openReturn ?? true,
    },
    hasDraft: !!draft,
    preview: {
      grn: nextDocNo(s.receipts.map((r) => r.id), 'GRN', year),
      ret: nextDocNo(s.returns.map((r) => r.id), 'RET', year),
    },
  }
}

// ── Writes ───────────────────────────────────────────────────────────────────────────────────────────────────

const REASON = {
  damaged: { ar: ar.returnSheet.damagedOnArrival, en: en.returnSheet.damagedOnArrival },
  short: { ar: ar.returnSheet.shortOnArrival, en: en.returnSheet.shortOnArrival },
  'wrong-item': { ar: ar.returnSheet.wrongOnArrival, en: en.returnSheet.wrongOnArrival },
}
const SHEET_REASON = {
  damaged: { ar: ar.returnSheet.reasons.damaged, en: en.returnSheet.reasons.damaged },
  'wrong-item': { ar: ar.returnSheet.reasons.wrongItem_proposed, en: en.returnSheet.reasons.wrongItem_proposed },
  'near-expiry': { ar: ar.returnSheet.reasons.nearExpiry_proposed, en: en.returnSheet.reasons.nearExpiry_proposed },
  other: { ar: ar.returnSheet.reasons.other_proposed, en: en.returnSheet.reasons.other_proposed },
}

/** «{qty} {unit} {product} تالفة» → filled and single-spaced (messages read at write time, like Stock write-off). */
const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')).replace(/\s+/g, ' ').trim()

const isIso = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
const text = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Body lines → the PO's lines in PO order, with the receive fields; refuses unknown / missing / repeated products. */
function formLines(po, bodyLines, productsById, batches) {
  if (!Array.isArray(bodyLines) || bodyLines.length !== po.lines.length) throw new ActionError('invalidBody')
  const byProduct = new Map()
  for (const l of bodyLines) {
    if (!l || typeof l !== 'object' || byProduct.has(l.productId)) throw new ActionError('invalidBody')
    byProduct.set(l.productId, l)
  }
  return po.lines.map((pl) => {
    const l = byProduct.get(pl.productId)
    if (!l) throw new ActionError('invalidBody')
    const condition = CONDITIONS.includes(l.condition) ? l.condition : 'good'
    const bs = batches.filter((b) => b.productId === pl.productId)
    return {
      productId: pl.productId, ordered: pl.qty, priceHalalas: pl.priceHalalas, received: l.received, condition,
      batchId: String(l.batchId ?? '').trim().toUpperCase(), expiry: l.expiry || null,
      noExpiry: !!productsById[pl.productId] && bs.length > 0 && bs.every((b) => b.expiry == null),
    }
  })
}

/**
 * Confirm a receive (map §5.6, lead decisions). One withStoreLock:
 * checks everything first (PO receivable, lines, batch clashes), then: PO → delivered (+ receiptIds), the GRN with every
 * line (ordered / received / damaged / short, batch, expiry, issue) and payableHalalas, receiveIntoBatchLocked per good
 * line (top-up or new batch + `receive` movement), and — when asked and anything was damaged or short — a RET with no
 * movement (refused goods never entered stock). Returns { grnId, returnId, batchIds, branchId, payableHalalas }.
 */
export function confirmReceipt(body, userId) {
  return withStoreLock(async () => {
    const { today, at } = await businessNow()
    const [pos, products, users, batches, settings, roles] = await Promise.all([
      readCollection('purchaseOrders'), readCollection('products'), readCollection('users'), readCollection('batches'), readCollection('settings'),
      readCollection('roles'),
    ])
    const po = pos.find((p) => p.id === body.poId)
    if (!po) throw new ActionError('poNotFound', 404)
    if (!RECEIVABLE.includes(po.status)) throw new ActionError('poTransition', 409)
    const productsById = Object.fromEntries(products.map((p) => [p.id, p]))
    const lines = formLines(po, body.lines, productsById, batches)
    const receivedOn = body.receivedOn ?? today
    if (!isIso(receivedOn)) throw new ActionError('invalidBody')
    const errs = validateReceive({ lines, receivedOn, today })
    if (errs.length) throw new ActionError(errs[0].code)
    const by = receiversFor(po, users, roles).find((u) => u.id === (body.byUserId ?? userId))
    if (!by) throw new ActionError('invalidBody')

    // Batch clashes before any write (the shared helper would throw half-way).
    for (const l of lines) {
      if (l.received <= 0) continue
      const b = batches.find((x) => x.id === l.batchId)
      if (!b) continue
      if (b.productId !== l.productId || b.branchId !== po.branchId) throw new ActionError('batchOtherProduct', 409)
      if ((b.expiry ?? null) !== (l.expiry ?? null) || b.costHalalas !== l.priceHalalas) throw new ActionError('batchMismatch', 409)
    }

    const grnId = await allocateDocNoLocked('receipts', 'GRN', { today })
    const time = at.slice(11)
    const receivedAt = `${receivedOn}T${time}`
    const totals = receiveTotals(lines)
    const retLines = body.openReturn === false ? [] : returnLinesFromReceive(lines)
    const returnId = retLines.length ? await allocateDocNoLocked('returns', 'RET', { today }) : null

    await advancePoLocked(po.id, 'deliver', { userId, patch: { receiptIds: [...(po.receiptIds ?? []), grnId], deliveredAt: receivedAt } })

    const latestPrice = {}
    for (const b of [...batches].sort((a, z) => String(a.receivedAt ?? '').localeCompare(String(z.receivedAt ?? '')))) {
      if (isLive(b) && b.priceHalalas) latestPrice[b.productId] = b.priceHalalas
    }
    const batchIds = []
    for (const l of lines) {
      if (l.received <= 0) continue
      const stored = await receiveIntoBatchLocked({
        batchId: l.batchId, productId: l.productId, branchId: po.branchId, qty: l.received, costHalalas: l.priceHalalas,
        priceHalalas: newBatchPrice({ costHalalas: l.priceHalalas, latestPriceHalalas: latestPrice[l.productId], minMarginPct: productsById[l.productId]?.minMarginPct ?? settings.thresholds?.minMarginPct }),
        expiry: l.expiry, grnId, providerId: po.providerId, userId: by.id,
      })
      if (!batchIds.includes(stored.id)) batchIds.push(stored.id)
    }

    const issueOf = (o, product) => {
      const kind = o.damaged > 0 ? 'damaged' : o.short > 0 ? 'short' : null
      if (!kind) return null
      const vars = (loc) => ({ qty: kind === 'damaged' ? o.damaged : o.short, unit: product?.unit?.[loc] ?? '', product: shortName(product?.name?.[loc] ?? '') })
      return { ar: fill(ar.issue_proposed[kind], vars('ar')), en: fill(en.issue_proposed[kind], vars('en')) }
    }
    const receipt = {
      id: grnId, poId: po.id, providerId: po.providerId, branchId: po.branchId, receivedAt, byUserId: by.id,
      lines: lines.map((l) => {
        const o = lineOutcome(l)
        return {
          productId: l.productId, qtyOrdered: o.ordered, qtyReceived: o.good, qtyDamaged: o.damaged, qtyShort: o.short,
          batchId: l.batchId || null, expiry: l.expiry ?? null, condition: o.damaged > 0 ? l.condition : o.short > 0 ? 'short' : 'good',
          issue: issueOf(o, productsById[l.productId]),
        }
      }),
      status: totals.status,
      durationMin: durationMinutes(po.arrivedAt, at),
      note: text(body.note) || null,
      netHalalas: totals.net, vatHalalas: totals.vat, payableHalalas: totals.payable,
      invoiceId: po.invoiceId ?? null, returnId, confirmedAt: at,
    }
    await updateCollection('receipts', (rows) => [...rows.filter((r) => !(r.status === 'draft' && r.poId === po.id)), receipt])
    // The provider's invoice for what arrived good (decision 54); a PO billed on dispatch keeps its invoice.
    if (!po.invoiceId) await recordPurchaseInvoiceLocked(po.id, { at: receivedAt })

    if (returnId) {
      await updateCollection('returns', (rows) => [
        ...rows,
        {
          id: returnId, providerId: po.providerId, poId: po.id, grnId,
          lines: retLines.map((l) => ({ productId: l.productId, batchId: l.batchId, qty: l.qty, reason: REASON[l.reasonKey], reasonKey: l.reasonKey })),
          compensation: 'credit', details: text(body.note) || null, status: 'awaiting-provider', createdAt: at, resolvedAt: null,
          fromReceipt: true, createdBy: userId ?? null,
        },
      ])
    }
    return { grnId, returnId, batchIds, branchId: po.branchId, payableHalalas: totals.payable }
  })
}

/** Save the receive form as a draft receipt (no stock, PO unchanged; one draft per PO, replaced on each save). */
export function saveReceiptDraft(body, userId) {
  return withStoreLock(async () => {
    const { at } = await businessNow()
    const [pos, products, batches] = await Promise.all([readCollection('purchaseOrders'), readCollection('products'), readCollection('batches')])
    const po = pos.find((p) => p.id === body.poId)
    if (!po) throw new ActionError('poNotFound', 404)
    if (!RECEIVABLE.includes(po.status)) throw new ActionError('poTransition', 409)
    const productsById = Object.fromEntries(products.map((p) => [p.id, p]))
    const lines = formLines(po, body.lines, productsById, batches)
    const draft = {
      id: `DRAFT-${po.id}`, poId: po.id, providerId: po.providerId, branchId: po.branchId, status: 'draft', savedAt: at, savedBy: userId ?? null,
      byUserId: typeof body.byUserId === 'string' ? body.byUserId : null, receivedOn: isIso(body.receivedOn) ? body.receivedOn : null,
      note: text(body.note), openReturn: body.openReturn !== false,
      lines: lines.map((l) => ({
        productId: l.productId, qtyReceived: Number.isInteger(l.received) && l.received >= 0 ? Math.min(l.received, l.ordered) : l.ordered,
        batchId: l.batchId, expiry: isIso(l.expiry) ? l.expiry : null, condition: l.condition,
      })),
    }
    await updateCollection('receipts', (rows) => [...rows.filter((r) => r.id !== draft.id), draft])
    return { draftId: draft.id }
  })
}

/**
 * Return request from a receipt (map §5.9; Figma: goods leave stock when the provider collects them): the units are
 * held on the batch (qtyReserved += qty, no movement yet) and a RET row is written with status awaiting-provider.
 */
export function createReturn(body, userId) {
  return withStoreLock(async () => {
    const { today, at } = await businessNow()
    const [receipts, returns] = await Promise.all([readCollection('receipts'), readCollection('returns')])
    const r = receipts.find((x) => x.id === body.grnId && x.status !== 'draft')
    if (!r) throw new ActionError('receiptNotFound', 404)
    const line = r.lines.find((l) => l.batchId === body.batchId && (l.qtyReceived ?? 0) > 0 && (!body.productId || l.productId === body.productId))
    if (!line) throw new ActionError('receiptNotFound', 404)
    if (!RETURN_REASONS.includes(body.reasonKey) || !COMPENSATIONS.includes(body.compensation)) throw new ActionError('invalidBody')
    const qty = body.qty
    if (typeof qty !== 'number' || !Number.isInteger(qty) || qty < 1) throw new ActionError('qtyInvalid')
    if (qty > returnableQty({ grnId: r.id, batchId: line.batchId, qtyReceived: line.qtyReceived, returns })) throw new ActionError('returnQtyTooHigh')
    const id = await allocateDocNoLocked('returns', 'RET', { today })
    await holdForReturnLocked({ batchId: line.batchId, qty })
    const row = {
      id, providerId: r.providerId, poId: r.poId, grnId: r.id,
      lines: [{ productId: line.productId, batchId: line.batchId, qty, qtyHeld: qty, reason: SHEET_REASON[body.reasonKey], reasonKey: body.reasonKey }],
      compensation: body.compensation, details: text(body.details) || null, status: 'awaiting-provider', createdAt: at, resolvedAt: null,
      fromReceipt: false, createdBy: userId ?? null,
    }
    await updateCollection('returns', (rows) => [...rows, row])
    return { returnId: id }
  })
}

/**
 * Cancel a return request the user sent from a receipt (awaiting-provider, not opened by the receive itself):
 * every line's held qty goes back to free stock, status → cancelled. No movement (nothing left the stock).
 */
export function cancelReturn(body, userId) {
  return withStoreLock(async () => {
    const { at } = await businessNow()
    const returns = await readCollection('returns')
    const r = returns.find((x) => x.id === body?.returnId)
    if (!r) throw new ActionError('returnNotFound', 404)
    if (r.status !== 'awaiting-provider' || r.fromReceipt) throw new ActionError('returnNotCancellable', 409)
    for (const l of r.lines) if ((l.qtyHeld ?? 0) > 0) await releaseReturnHoldLocked({ batchId: l.batchId, qty: l.qtyHeld })
    const row = { ...r, status: 'cancelled', resolvedAt: at, cancelledBy: userId ?? null, lines: r.lines.map((l) => ({ ...l, qtyHeld: 0 })) }
    await updateCollection('returns', (rows) => rows.map((x) => (x.id === r.id ? row : x)))
    return { returnId: r.id, status: row.status }
  })
}

/**
 * Dev-only stand-in for the provider collecting a held return (no provider side yet): per line collectReturnLocked
 * (release the hold + negative `return` movement), status → collected.
 */
export function collectReturn(body, userId) {
  return withStoreLock(async () => {
    const { at } = await businessNow()
    const returns = await readCollection('returns')
    const r = returns.find((x) => x.id === body?.returnId)
    if (!r) throw new ActionError('returnNotFound', 404)
    if (!OPEN_RETURN.includes(r.status) || r.fromReceipt || !r.lines.some((l) => (l.qtyHeld ?? 0) > 0)) throw new ActionError('returnNotCollectable', 409)
    for (const l of r.lines) {
      if ((l.qtyHeld ?? 0) > 0) await collectReturnLocked({ batchId: l.batchId, qty: l.qtyHeld, returnId: r.id, providerId: r.providerId, userId })
    }
    const row = { ...r, status: 'collected', collectedAt: at, lines: r.lines.map((l) => ({ ...l, qtyHeld: 0 })) }
    await updateCollection('returns', (rows) => rows.map((x) => (x.id === r.id ? row : x)))
    return { returnId: r.id, status: row.status }
  })
}

/** Old Dashboard links: is the PO known? (receive redirects resolve on the receive page itself). */
export async function poExists(id) {
  const pos = await readCollection('purchaseOrders')
  return pos.some((p) => p.id === id)
}

export { OPEN_RETURN }
