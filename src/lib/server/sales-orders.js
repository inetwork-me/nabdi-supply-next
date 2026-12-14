import 'server-only'
import { readCollection } from './store'
import { getSession } from './session'
import { isModuleVisible } from '@/lib/domain/visibility'
import { nextShipmentNo, picksOf } from '@/lib/domain/sales-orders'
import { whatsappHref } from '@/lib/domain/purchase-orders'
import {
  TAB_STATUSES, TAB_STORED, buyerHistory, businessAt, declineReasonOf, detailLines, detailTotals, endAt, filterRows,
  invoiceOfSo, invoiceState, productsSummary, soActions, soKpis, soTotals, soViewStatus, sortRows, timeline,
} from '@/lib/domain/sales-orders-view'

/**
 * Sales orders reads (WAVE4_SCREEN_MAP §4). Plain, serialisable data for the client views; copy and formatting happen
 * in the components. Scope: the user's branches that sell (module on for the branch).
 */

async function base() {
  const [session, sos, providers, products, batches, listings, invoices, payments] = await Promise.all([
    getSession(),
    readCollection('salesOrders'),
    readCollection('providers'),
    readCollection('products'),
    readCollection('batches'),
    readCollection('listings'),
    readCollection('invoices'),
    readCollection('payments'),
  ])
  const { org, user, settings } = session
  const ids = user?.branchIds
  const mine = (org.branches ?? []).filter((b) => !Array.isArray(ids) || ids.includes(b.id))
  const selling = mine.filter((b) => isModuleVisible('sales-orders', { branch: b }))
  const branchIds = Array.isArray(ids) ? ids : null
  const byId = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]))
  const today = settings.today
  return {
    session, sos, providers, products, batches, listings, invoices, payments, org, settings, today,
    at: businessAt(settings),
    replyHours: settings.thresholds?.soReplyHours ?? 4,
    branchIds,
    branches: selling.map((b) => ({ id: b.id, name: b.name })),
    allBranches: (org.branches ?? []).map((b) => ({ id: b.id, name: b.name })),
    providersById: byId(providers),
    productsById: byId(products),
    batchesById: byId(batches),
  }
}

const product = (p) => (p ? { id: p.id, name: p.name, code: p.code, unit: p.unit } : null)

function toRow(so, b) {
  const buyer = b.providersById[so.buyerProviderId]
  return {
    id: so.id, status: so.status, branchId: so.branchId, buyerId: so.buyerProviderId, buyerName: buyer?.name ?? null,
    display: soViewStatus(so, { today: b.today, at: b.at, replyHours: b.replyHours }),
    products: productsSummary(so, b.productsById),
    totalHalalas: soTotals(so).total,
    createdAt: so.createdAt ?? null, dueAt: so.dueAt ?? null, acceptedAt: so.acceptedAt ?? null, readyAt: so.readyAt ?? null,
    shippedAt: so.shippedAt ?? null, expectedAt: so.shipping?.expectedAt ?? null, endAt: endAt(so),
    deliveredAt: so.deliveredAt ?? null, declinedAt: so.declinedAt ?? null, cancelledAt: so.cancelledAt ?? null,
    replyBy: so.replyBy ?? null, paymentTerms: so.paymentTerms ?? null,
    invoice: so.status === 'delivered' ? invoiceState(so, b.invoices, { payments: b.payments, today: b.today }) : null,
    declineReason: declineReasonOf(so),
    trackingNo: so.shipping?.trackingNo ?? null,
    whatsapp: whatsappHref(buyer?.orderContact?.whatsapp ?? buyer?.contact?.whatsapp ?? buyer?.contact?.phone),
    actions: soActions(so),
  }
}

/** Ship sheet data for one SO (accepted / preparing). */
function shipForm(so, b) {
  if (!so || !['accepted', 'preparing'].includes(so.status)) return null
  const buyer = b.providersById[so.buyerProviderId]
  const c = buyer?.orderContact ?? buyer?.contact ?? {}
  return {
    id: so.id, buyerName: buyer?.name ?? null, dueAt: so.dueAt ?? null,
    lines: so.lines.map((l) => ({
      productId: l.productId, product: product(b.productsById[l.productId]), qty: l.qty,
      picks: picksOf(l).map((p) => ({ batchId: p.batchId, qty: p.qty, expiry: b.batchesById[p.batchId]?.expiry ?? null })),
    })),
    trackingNo: nextShipmentNo(b.sos),
    drivers: (b.org.drivers ?? []).map((d) => ({ id: d.id, name: d.name })),
    contact: { whatsapp: c.whatsapp ?? c.phone ?? null, sms: c.phone ?? null, email: c.email ?? null },
    today: b.today,
  }
}

/** A list tab: rows (filtered, sorted), KPIs, branches, statuses; `ship` = the Ship sheet of ?ship=<id>. */
export async function getSoTab(tab, { q = '', branch = 'all', status = 'all', period = 'all', ship = null } = {}) {
  const b = await base()
  const scoped = b.sos.filter((s) => !b.branchIds || b.branchIds.includes(s.branchId))
  const inTab = scoped.filter((s) => TAB_STORED[tab].includes(s.status)).map((s) => toRow(s, b))
  const rows = sortRows(tab, filterRows(inTab, { q, branch, status, period, today: b.today, tab }))
  const shipSo = ship ? scoped.find((s) => s.id === ship) : null
  return {
    tab, rows, total: inTab.length,
    kpis: soKpis(b.sos, { batchesById: b.batchesById, today: b.today, at: b.at, replyHours: b.replyHours, branchIds: b.branchIds }),
    branches: b.branches,
    statuses: TAB_STATUSES[tab],
    today: b.today,
    ship: shipForm(shipSo, b),
    noSos: scoped.length === 0,
  }
}

/** The SO detail, or null when unknown / outside the user's branches. */
export async function getSoDetail(id) {
  const b = await base()
  const so = b.sos.find((s) => s.id === id)
  if (!so || (b.branchIds && !b.branchIds.includes(so.branchId))) return null
  const buyer = b.providersById[so.buyerProviderId] ?? null
  const lines = detailLines(so, { batches: b.batches, listings: b.listings, today: b.today }).map((l) => ({ ...l, product: product(b.productsById[l.productId]) }))
  const hist = buyerHistory(so, b.sos)
  const row = toRow(so, b)
  return {
    so: {
      id: so.id, status: so.status, branchId: so.branchId, createdAt: so.createdAt ?? null, dueAt: so.dueAt ?? null,
      acceptedAt: so.acceptedAt ?? null, readyAt: so.readyAt ?? null, shippedAt: so.shippedAt ?? null, deliveredAt: so.deliveredAt ?? null,
      paymentTerms: so.paymentTerms ?? null, deliverTo: so.deliverTo ?? null, shipping: so.shipping ?? null, sentVia: so.sentVia ?? null,
      replyBy: so.replyBy ?? null, rfqId: so.rfqId ?? null,
    },
    row,
    buyer: buyer && {
      id: buyer.id, name: buyer.name, rating: buyer.rating ?? null, ordersFulfilled: buyer.ordersFulfilled ?? 0, city: buyer.city ?? null, area: buyer.area ?? null,
    },
    buyerHistory: hist.last ? { count: hist.count, last: { ...hist.last, display: soViewStatus(b.sos.find((s) => s.id === hist.last.id), { today: b.today, at: b.at, replyHours: b.replyHours }) } } : hist,
    branch: b.allBranches.find((x) => x.id === so.branchId) ?? null,
    lines,
    short: lines.some((l) => l.shortfall > 0),
    totals: detailTotals(so, lines),
    timeline: timeline(so),
    replyHours: b.replyHours,
    today: b.today,
    at: b.at,
    ship: shipForm(so, b),
    invoice: (() => { const inv = invoiceOfSo(so, b.invoices); return inv && { id: inv.id, state: row.invoice } })(),
  }
}
