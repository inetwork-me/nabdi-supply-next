import 'server-only'
import { readCollection } from './store'
import { getSession } from './session'
import { invoiceBalance, invoiceDisplayStatus, invoicesKpis, paymentsOf, paymentStatus } from '@/lib/domain/invoices'
import { windowOf } from '@/lib/domain/reports'
import { picksOf } from '@/lib/domain/sales-orders'
import {
  DEFAULT_PERIOD, PERIODS, PURCHASE_STATUSES, SALES_STATUSES, DIRECTIONS, defaultChannels, filterInvoiceRows,
  filterPaymentRows, lineSummary, termsDays,
} from '@/lib/domain/invoices-view'

/**
 * Invoices & payments reads (WAVE5_SCREEN_MAP §2). Plain serialisable data for the client views; copy and formatting
 * happen in the components. Scope: invoices of the user's branches (invoice.branchId = its order's branch).
 */

async function base() {
  const [session, invoices, payments, providers, products, batches, salesOrders, purchaseOrders, receipts] = await Promise.all([
    getSession(),
    readCollection('invoices'),
    readCollection('payments'),
    readCollection('providers'),
    readCollection('products'),
    readCollection('batches'),
    readCollection('salesOrders'),
    readCollection('purchaseOrders'),
    readCollection('receipts'),
  ])
  const { org, user, settings } = session
  const ids = Array.isArray(user?.branchIds) ? user.branchIds : null
  const byId = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]))
  const mine = (org.branches ?? []).filter((b) => !ids || ids.includes(b.id))
  const inScope = (inv) => !ids || !inv.branchId || ids.includes(inv.branchId)
  return {
    session, org, settings, today: settings.today, branchIds: ids,
    invoices: invoices.filter(inScope), payments, providersById: byId(providers), productsById: byId(products),
    batchesById: byId(batches), sosById: byId(salesOrders), posById: byId(purchaseOrders), receipts,
    branches: mine.map((b) => ({ id: b.id, name: b.name })),
    branchesById: byId(org.branches ?? []),
  }
}

const one = (v, fallback) => (v == null || v === '' ? fallback : v)

/** Filters from the URL, validated (unknown values fall back to the defaults). */
export function normFilters(tab, f = {}) {
  const statuses = tab === 'payments' ? DIRECTIONS : tab === 'purchases' ? PURCHASE_STATUSES : SALES_STATUSES
  const period = PERIODS.includes(f.period) ? f.period : DEFAULT_PERIOD
  const status = statuses.includes(f.status) ? f.status : 'all'
  return { q: String(one(f.q, '')).slice(0, 80), branch: one(f.branch, 'all'), period, status }
}

const contactOf = (p) => {
  const c = p?.contact ?? {}
  return { whatsapp: c.whatsapp ?? c.phone ?? null, sms: c.phone ?? null, email: c.email ?? null }
}

/** The party's most recent invoice that was sent (Send sheet defaults). */
function lastSentVia(b, partyId, exceptId) {
  const sent = b.invoices
    .filter((i) => i.counterpartyId === partyId && i.id !== exceptId && i.sentVia && ['whatsapp', 'sms', 'email'].some((k) => i.sentVia[k]))
    .sort((x, y) => String(y.issuedAt).localeCompare(String(x.issuedAt)))
  return sent[0]?.sentVia ?? null
}

function invoiceRow(inv, b) {
  const party = b.providersById[inv.counterpartyId]
  const bal = invoiceBalance(inv, b.payments)
  const ls = lineSummary(inv)
  const po = inv.kind === 'purchase' ? b.posById[inv.orderRef?.id] : null
  return {
    id: inv.id, number: inv.number ?? inv.id, kind: inv.kind, branchId: inv.branchId ?? null,
    partyId: inv.counterpartyId, partyName: party?.name ?? null,
    orderId: inv.orderRef?.id ?? null, orderTitle: po?.title ?? null,
    line: ls && { ...ls, unit: b.productsById[ls.productId]?.unit ?? null, name: b.productsById[ls.productId]?.name ?? null },
    issuedAt: inv.issuedAt, dueAt: inv.dueAt ?? null, paidAt: bal.balance <= 0 ? bal.lastPaidAt : null,
    total: inv.total ?? 0, balance: bal.balance, pending: bal.pending,
    pendingPaymentId: bal.pending > 0 ? paymentsOf(inv, b.payments).find((p) => p.direction === 'out' && paymentStatus(p) === 'pending')?.id ?? null : null,
    display: invoiceDisplayStatus(inv, b.payments, { today: b.today }),
  }
}

function paymentRow(p, b, invoicesById) {
  const inv = invoicesById[p.invoiceId]
  const party = inv && b.providersById[inv.counterpartyId]
  return {
    id: p.id, invoiceId: p.invoiceId, invoiceNumber: inv?.number ?? p.invoiceId, invoiceKind: inv?.kind ?? null,
    branchId: inv?.branchId ?? null, partyName: party?.name ?? null, method: p.method, at: p.at, ref: p.ref ?? null,
    direction: p.direction, status: paymentStatus(p), amount: p.amount ?? 0,
  }
}

/** Send sheet data for a sales invoice (null otherwise). */
function sendForm(inv, b) {
  if (!inv || inv.kind !== 'sales') return null
  const party = b.providersById[inv.counterpartyId]
  const contact = contactOf(party)
  const bal = invoiceBalance(inv, b.payments)
  return {
    id: inv.id, partyName: party?.name ?? null, total: inv.total ?? 0, balance: bal.balance, orderId: inv.orderRef?.id ?? null,
    dueAt: inv.dueAt ?? null, contact, defaults: defaultChannels(inv.sentVia && ['whatsapp', 'sms', 'email'].some((k) => inv.sentVia[k]) ? inv.sentVia : lastSentVia(b, inv.counterpartyId, inv.id), contact),
  }
}

/** Record dialog option for a sales invoice with a balance. */
function recordOption(inv, b) {
  const bal = invoiceBalance(inv, b.payments)
  return { id: inv.id, partyName: b.providersById[inv.counterpartyId]?.name ?? null, balance: bal.balance, issuedAt: inv.issuedAt, dueAt: inv.dueAt ?? null }
}

/** Pay sheet data for a purchase invoice (null otherwise). */
function payForm(inv, b) {
  if (!inv || inv.kind !== 'purchase') return null
  const bal = invoiceBalance(inv, b.payments)
  const po = b.posById[inv.orderRef?.id]
  const received = !!po && (['delivered', 'closed'].includes(po.status) || b.receipts.some((r) => r.poId === po.id && r.status !== 'draft'))
  return {
    id: inv.id, number: inv.number ?? inv.id, partyName: b.providersById[inv.counterpartyId]?.name ?? null, dueAt: inv.dueAt ?? null,
    poId: inv.orderRef?.id ?? null, subtotal: inv.subtotal ?? 0, vat: inv.vat ?? 0, total: inv.total ?? 0, paid: bal.paid,
    balance: bal.balance, pending: bal.pending, vatRatePct: b.org.vatRatePct ?? 15, payoutLabel: b.org.bank?.payoutLabel ?? null,
    received, today: b.today,
  }
}

const recordOptions = (b) =>
  b.invoices.filter((i) => i.kind === 'sales').map((i) => recordOption(i, b)).filter((o) => o.balance > 0)

/**
 * One list tab. tab: 'sales' | 'purchases' | 'payments'. filters: { q, branch, period, status }.
 * overlay: { send, pay } invoice ids from the URL (forms built for them, whatever the filters).
 */
export async function getInvoicesTab(tab, filters = {}, overlay = {}) {
  const b = await base()
  const f = normFilters(tab, filters)
  const window = windowOf(f.period, b.today)
  const kpis = invoicesKpis(b.invoices, b.payments, { today: b.today, branchIds: b.branchIds })
  let rows
  let total
  if (tab === 'payments') {
    const invoicesById = Object.fromEntries(b.invoices.map((i) => [i.id, i]))
    const all = b.payments.filter((p) => invoicesById[p.invoiceId]).map((p) => paymentRow(p, b, invoicesById))
    total = all.length
    rows = filterPaymentRows(all, { ...f, window })
  } else {
    const kind = tab === 'purchases' ? 'purchase' : 'sales'
    const all = b.invoices.filter((i) => i.kind === kind).map((i) => invoiceRow(i, b))
    total = all.length
    rows = filterInvoiceRows(all, { ...f, window })
  }
  const find = (id) => (id ? b.invoices.find((i) => i.id === id) : null)
  return {
    tab, today: b.today, filters: f, kpis, rows, total, branches: b.branches,
    recordOptions: recordOptions(b),
    send: sendForm(find(overlay.send), b),
    pay: payForm(find(overlay.pay), b),
  }
}

/** Invoice lines with product and batches (sales: the picks; purchase: the GRN batches of that PO). */
function detailLines(inv, b) {
  const so = inv.kind === 'sales' ? b.sosById[inv.orderRef?.id] : null
  const grnBatches = (productId) =>
    b.receipts
      .filter((r) => r.poId === inv.orderRef?.id && r.status !== 'draft')
      .flatMap((r) => r.lines ?? [])
      .filter((l) => l.productId === productId && l.batchId)
      .map((l) => l.batchId)
  return (inv.lines ?? []).map((l, i) => {
    let ids = l.batchIds
    if (!ids?.length && so) {
      const sl = so.lines?.find((x) => x.productId === l.productId)
      ids = sl ? picksOf(sl).map((p) => p.batchId) : []
    }
    if (!ids?.length && inv.kind === 'purchase') ids = grnBatches(l.productId)
    const p = b.productsById[l.productId]
    return {
      key: `${l.productId}-${i}`, productId: l.productId, product: p ? { name: p.name, code: p.code, unit: p.unit } : null,
      qty: l.qty, priceHalalas: l.priceHalalas, net: Math.round(l.qty * l.priceHalalas),
      batches: [...new Set(ids ?? [])].map((id) => ({ id, expiry: b.batchesById[id]?.expiry ?? null })),
    }
  })
}

const partyCard = (p, extra) =>
  p ? { name: p.name, extra: extra ?? null, vatNo: p.vatNo ?? null, cr: p.cr ?? null, address: [p.city, p.area].filter(Boolean) } : null

/** Invoice detail (sales designed; purchase reuses the layout, map §2.4 note). null when unknown / out of scope. */
export async function getInvoiceDetail(id) {
  const b = await base()
  const inv = b.invoices.find((i) => i.id === id)
  if (!inv) return null
  const party = b.providersById[inv.counterpartyId]
  const branch = b.branchesById[inv.branchId]
  const order = inv.kind === 'sales' ? b.sosById[inv.orderRef?.id] : b.posById[inv.orderRef?.id]
  const ours = {
    name: b.org.shortName ?? b.org.name, extra: branch?.name ?? null, vatNo: b.org.vatNo ?? null, cr: b.org.cr ?? null,
    address: [branch?.area ?? b.org.city].filter(Boolean), fullName: b.org.name ?? null,
    // Settings › Company: the logo prints when «اطبع الشعار» is on
    logo: b.org.documents?.printLogo !== false ? b.org.logo ?? null : null,
  }
  const them = partyCard(party, inv.kind === 'sales' ? order?.deliverTo ?? null : null)
  const bal = invoiceBalance(inv, b.payments)
  const pays = paymentsOf(inv, b.payments).map((p) => ({ id: p.id, at: p.at, amount: p.amount, status: paymentStatus(p), method: p.method, direction: p.direction }))
  return {
    today: b.today,
    invoice: {
      id: inv.id, number: inv.number ?? inv.id, kind: inv.kind, orderId: inv.orderRef?.id ?? null, issuedAt: inv.issuedAt,
      supplyDate: inv.supplyDate ?? inv.issuedAt, dueAt: inv.dueAt ?? null, zatcaReportedAt: inv.kind === 'sales' ? inv.zatcaReportedAt ?? null : null,
      subtotal: inv.subtotal ?? 0, vat: inv.vat ?? 0, total: inv.total ?? 0, sentVia: inv.sentVia ?? null,
    },
    partyName: party?.name ?? null,
    seller: inv.kind === 'sales' ? ours : them,
    buyer: inv.kind === 'sales' ? them : ours,
    termsDays: termsDays(order?.paymentTerms),
    vatRatePct: b.org.vatRatePct ?? 15,
    eInvoiceQr: b.org.paymentMethods?.eInvoiceQr !== false,
    lines: detailLines(inv, b),
    balance: bal,
    display: invoiceDisplayStatus(inv, b.payments, { today: b.today }),
    payments: pays,
    pendingPaymentId: pays.find((p) => p.direction === 'out' && p.status === 'pending')?.id ?? null,
    send: sendForm(inv, b),
    pay: payForm(inv, b),
    record: inv.kind === 'sales' && bal.balance > 0 ? recordOption(inv, b) : null,
  }
}
