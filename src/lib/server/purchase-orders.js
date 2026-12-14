import 'server-only'
import { cookies } from 'next/headers'
import { readCollection } from './store'
import { getSession } from './session'
import { poTotalWithVat } from '@/lib/domain/po-status'
import { linesTotal, vat } from '@/lib/money'
import {
  approvalKpis, approvalState, byIdDesc, completedKpis, displayStatus, filterRows, historyEvents, inProgressKpis, lateDays,
  lineStatus, outcome, poStage, productsSummary, TAB_STORED, TAB_STATUSES, endDate, day, whatsappHref,
} from '@/lib/domain/purchase-orders'
import { daysBetween } from '@/lib/format'
import { storedStatusFor } from '@/lib/domain/invoices'

/**
 * Purchase orders reads (WAVE3_SCREEN_MAP §4). Plain, serialisable data for the client views; copy and formatting
 * happen in the components. Data wins over Figma numbers.
 */

/** Dev-only "act as another user" cookie (to demo the finance manager's second approval). Ignored in production. */
export const ACT_AS_COOKIE = 'nabdi-dev-act-as'

const person = (u) => (u ? { id: u.id, name: u.name, title: u.title } : null)

/**
 * The user the PO pages act for: the session user, or (outside production) the user named by the act-as cookie.
 * Pass { session } from actionSession('purchase-orders') in action routes (role check); pages read getSession().
 * Returns { user, role, limitHalalas (role limit or null), secondApproverId, thresholds, today, users, roles }.
 */
export async function getActor({ session: given } = {}) {
  const session = given ?? (await getSession())
  const [users, roles] = await Promise.all([readCollection('users'), readCollection('roles')])
  let user = session.user
  if (process.env.NODE_ENV !== 'production') {
    const id = (await cookies()).get(ACT_AS_COOKIE)?.value
    const other = id && users.find((u) => u.id === id)
    if (other) user = other
  }
  const role = roles.find((r) => r.id === user?.roleId) ?? null
  const thresholds = session.settings?.thresholds ?? {}
  return {
    user, role, users, session,
    limitHalalas: role?.poLimitHalalas ?? null,
    secondApproverId: thresholds.secondApproverUserId ?? null,
    thresholds,
    today: session.settings?.today,
  }
}

async function base() {
  const [actor, pos, providers, products, receipts, invoices, org, payments, settings] = await Promise.all([
    getActor(),
    readCollection('purchaseOrders'),
    readCollection('providers'),
    readCollection('products'),
    readCollection('receipts'),
    readCollection('invoices'),
    readCollection('org'),
    readCollection('payments'),
    readCollection('settings'),
  ])
  const byId = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]))
  const receiptsByPo = {}
  // Draft receipts (a receive in progress) are not documents yet.
  for (const r of receipts) if (r.status !== 'draft') (receiptsByPo[r.poId] ??= []).push(r)
  return {
    actor, pos, org,
    providersById: byId(providers),
    productsById: byId(products),
    // stored status re-derived (a bank transfer settles on the next business day, decision 55)
    invoicesById: byId(invoices.map((i) => ({ ...i, status: storedStatusFor(i, payments, { today: settings.today }) }))),
    usersById: byId(actor.users),
    receiptsByPo,
    branches: (org.branches ?? []).map((b) => ({ id: b.id, name: b.name, shortName: b.shortName ?? b.name })),
  }
}

function approvalFor(po, b) {
  const { actor, usersById } = b
  const s = approvalState(po, { userId: actor.user?.id, limitHalalas: actor.limitHalalas, secondApproverId: actor.secondApproverId })
  return {
    canApprove: s.mine,
    overLimit: s.overLimit,
    awaitingSecond: s.awaitingSecond,
    secondApprover: person(usersById[actor.secondApproverId]),
    pending: s.pendingUserIds.map((id) => person(usersById[id])).filter(Boolean),
  }
}

/** One list row (every tab uses the same shape). */
function rowOf(po, b) {
  const { actor, providersById, productsById, receiptsByPo, invoicesById } = b
  const receipts = receiptsByPo[po.id] ?? []
  const provider = providersById[po.providerId]
  const today = actor.today
  return {
    id: po.id,
    status: po.status,
    display: displayStatus(po, { userId: actor.user?.id, limitHalalas: actor.limitHalalas, secondApproverId: actor.secondApproverId, receipts }),
    providerId: po.providerId,
    provider: provider?.name ?? null,
    branchId: po.branchId,
    title: po.title ?? null,
    source: po.source ?? 'manual',
    rfqId: po.rfqId ?? null,
    createdAt: po.createdAt,
    expectedAt: day(po.expectedAt),
    relDays: po.expectedAt ? daysBetween(today, day(po.expectedAt)) : null,
    deliversIn: po.deliveryDays ?? provider?.deliveryDays ?? (po.expectedAt ? Math.max(0, daysBetween(today, day(po.expectedAt))) : null),
    endAt: endDate(po),
    lateDays: lateDays(po),
    totalHalalas: poTotalWithVat(po),
    paymentTerms: po.paymentTerms ?? null,
    firstLine: po.lines?.[0] ? { productId: po.lines[0].productId, qty: po.lines[0].qty } : null,
    products: productsSummary(po, productsById),
    outcome: TAB_STORED.completed.includes(po.status) ? outcome(po, { receipts, invoice: invoicesById[po.invoiceId] ?? null }) : null,
    approval: po.status === 'pending-approval' ? approvalFor(po, b) : null,
  }
}

/**
 * A tab of the list: { tab, rows (filtered, newest first; the client pages them), kpis, branches, statuses, empty, total }.
 * filters: { q, branch, status, period } from the URL.
 */
export async function getPoTab(tab, filters = {}) {
  const b = await base()
  const { actor, pos } = b
  const all = pos.filter((p) => TAB_STORED[tab].includes(p.status)).map((p) => rowOf(p, b)).sort(byIdDesc)
  const rows = filterRows(all, { ...filters, today: actor.today })
  let kpis
  if (tab === 'inProgress') kpis = inProgressKpis(pos, { today: actor.today })
  else if (tab === 'approval')
    kpis = approvalKpis(pos, {
      today: actor.today, userId: actor.user?.id, limitHalalas: actor.limitHalalas, secondApproverId: actor.secondApproverId,
      fallbackLimitHalalas: actor.thresholds.autoApprovePoUnderHalalas ?? null,
    })
  else kpis = completedKpis(pos, { today: actor.today, receiptsByPo: b.receiptsByPo })
  return {
    tab, rows, kpis,
    total: all.length,
    empty: pos.length === 0,
    branches: b.branches,
    statuses: TAB_STATUSES[tab],
    limitHalalas: actor.limitHalalas ?? actor.thresholds.autoApprovePoUnderHalalas ?? null,
    secondApprover: person(b.usersById[actor.secondApproverId]),
    actor: person(actor.user),
  }
}

/** The PO detail page, or null when the id is unknown. */
export async function getPoDetail(id) {
  const b = await base()
  const po = b.pos.find((p) => p.id === id)
  if (!po) return null
  const { providersById, productsById, usersById, receiptsByPo, invoicesById, org, actor } = b
  const provider = providersById[po.providerId] ?? null
  const contact = provider?.orderContact ?? provider?.contact ?? null
  const receipts = receiptsByPo[po.id] ?? []
  const receiptLines = receipts.flatMap((r) => r.lines ?? [])
  const net = linesTotal(po.lines.map((l) => ({ qty: l.qty, unit: l.priceHalalas })))
  const branch = (org.branches ?? []).find((x) => x.id === po.branchId) ?? null
  const store = po.deliverTo ? { ar: String(po.deliverTo.ar ?? '').split('·').pop().trim(), en: String(po.deliverTo.en ?? '').split('·').pop().trim() } : null
  const invoice = po.invoiceId ? (invoicesById[po.invoiceId] ?? { id: po.invoiceId }) : null
  return {
    row: rowOf(po, b),
    branches: b.branches,
    po: {
      id: po.id, status: po.status, source: po.source ?? 'manual', rfqId: po.rfqId ?? null, title: po.title ?? null,
      createdAt: po.createdAt, expectedAt: day(po.expectedAt), expectedBy: po.expectedBy ?? null,
      shippedAt: po.shippedAt ?? null, deliveredAt: po.deliveredAt ?? null, trackingNo: po.trackingNo ?? null,
      paymentTerms: po.paymentTerms ?? null, receiptIds: po.receiptIds ?? [], cancelReason: po.cancelReason ?? null,
      acceptedAt: (po.history ?? []).find((h) => h.status === 'accepted')?.at ?? null,
    },
    today: actor.today,
    stage: poStage(po.status),
    creator: person(usersById[po.createdBy]),
    branch: branch ? { id: branch.id, name: branch.name } : null,
    store,
    provider: provider && {
      id: provider.id, name: provider.name, city: provider.city, rating: provider.rating, ordersFulfilled: provider.ordersFulfilled,
      contact: contact && { name: contact.name, phone: contact.phone },
      whatsapp: whatsappHref(contact?.whatsapp ?? contact?.phone),
      repliesWithinHour: !!po.contactReplies,
    },
    lines: po.lines.map((l, i) => {
      const p = productsById[l.productId]
      // After receiving, the batch the goods went into (receipt line) stands in for a batch the PO didn't name.
      const got = receiptLines.find((r) => r.productId === l.productId && r.batchId && (r.qtyReceived ?? 0) > 0)
      return {
        key: `${l.productId}-${i}`, productId: l.productId, name: p?.name ?? null, code: p?.code ?? null, unit: p?.unit ?? null,
        qty: l.qty, priceHalalas: l.priceHalalas, totalHalalas: Math.round(l.qty * l.priceHalalas),
        batchNo: l.batchNo ?? got?.batchId ?? null, expiry: l.expiry ?? got?.expiry ?? null, status: lineStatus(po, l, receiptLines),
      }
    }),
    batchesSet: po.lines.some((l) => l.batchNo) || receiptLines.some((r) => r.batchId),
    totals: { netHalalas: net, vatHalalas: vat(net), totalHalalas: net + vat(net) },
    invoice: invoice && { id: invoice.id, status: invoice.status ?? null },
    history: historyEvents(po).map((e) => ({ ...e, user: person(usersById[e.userId]) })),
    approval: po.status === 'pending-approval' ? approvalFor(po, b) : null,
    limitHalalas: actor.limitHalalas ?? actor.thresholds.autoApprovePoUnderHalalas ?? null,
  }
}
