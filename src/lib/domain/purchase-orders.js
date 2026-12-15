/**
 * Purchase orders module view logic (pure; client- and server-safe). WAVE3_SCREEN_MAP §4.
 * Display status (badge), tab membership, stepper stage, products cell, KPIs, history events and filters.
 * `today` (settings.today) is always passed in; never new Date().
 */
import { poTotalWithVat, stepIndex } from './po-status'
import { matches } from './stock-views'
import { addDays, fromHijri, toHijri } from '@/lib/dates'
import { daysBetween } from '@/lib/format'

export const PAGE_SIZE = 10
export const PERIODS = ['30', '90', 'year']
export const DEFAULT_PERIOD = '90'

/** Stored statuses per tab. */
export const TAB_STORED = {
  inProgress: ['approved', 'accepted', 'preparing', 'shipped'],
  approval: ['draft', 'pending-approval'],
  completed: ['delivered', 'closed', 'cancelled'],
}
export const TABS = [
  { key: 'inProgress', href: '/purchase-orders' },
  { key: 'approval', href: '/purchase-orders/approval' },
  { key: 'completed', href: '/purchase-orders/completed' },
]

/** Display statuses per tab (Status filter options), in the map's order. */
export const TAB_STATUSES = {
  inProgress: ['approved', 'accepted', 'preparing', 'shipped'],
  approval: ['draft', 'pendingApproval', 'overLimit', 'awaitingFinance'],
  completed: ['delivered', 'deliveredShort', 'closed', 'cancelled'],
}

/** Badge variant (Style Soft) per display status (map §4.0). */
export const STATUS_TONE = {
  draft: 'secondary', pendingApproval: 'warning', overLimit: 'warning', awaitingFinance: 'secondary',
  approved: 'warning', accepted: 'secondary', preparing: 'secondary', shipped: 'primary',
  delivered: 'success', deliveredShort: 'warning', closed: 'secondary', cancelled: 'destructive',
}

export function tabOf(status) {
  return Object.keys(TAB_STORED).find((k) => TAB_STORED[k].includes(status)) ?? null
}

/**
 * Where the PO's approvals stand for one user.
 * mine: the user has a pending entry (they can approve or send back now); step: that entry's step (1 | 2).
 * overLimit: the user's step-1 approval would need a second approver (same rule as applyApproval).
 * awaitingSecond: step 1 is approved and a step-2 entry is still pending; secondUserId: that approver.
 */
export function approvalState(po, { userId, limitHalalas = null, secondApproverId = null } = {}) {
  const list = po?.approvals ?? []
  const pending = po?.status === 'pending-approval'
  const minePending = pending ? list.find((a) => a.userId === userId && a.decision === 'pending') : null
  const step2 = list.find((a) => a.step === 2)
  const awaitingSecond = pending && step2?.decision === 'pending' && list.some((a) => a.decision === 'approved' && a.step !== 2)
  const step = minePending ? (minePending.step ?? 1) : null
  const overLimit =
    step === 1 && !step2 && limitHalalas != null && poTotalWithVat(po) >= limitHalalas && !!secondApproverId && secondApproverId !== userId
  return {
    mine: !!minePending,
    step,
    overLimit,
    awaitingSecond: !!awaitingSecond,
    secondUserId: step2?.decision === 'pending' ? step2.userId : null,
    pendingUserIds: pending ? list.filter((a) => a.decision === 'pending').map((a) => a.userId) : [],
  }
}

/** Badge key for a PO as one user sees it. receipts: the PO's GRNs (status matched | discrepancy). */
export function displayStatus(po, { userId, limitHalalas = null, secondApproverId = null, receipts = [] } = {}) {
  switch (po?.status) {
    case 'pending-approval': {
      const s = approvalState(po, { userId, limitHalalas, secondApproverId })
      if (s.awaitingSecond && !(s.mine && s.step === 2)) return 'awaitingFinance'
      if (s.overLimit) return 'overLimit'
      return 'pendingApproval'
    }
    case 'delivered':
      return receipts.some((r) => r.status === 'discrepancy') ? 'deliveredShort' : 'delivered'
    default:
      return po?.status ?? 'draft'
  }
}

/**
 * Stepper stage of the 5 Figma steps (Approved · Accepted · Preparing · Shipped · Received) from STEPS / stepIndex:
 * index of the current step; 5 = all done (delivered, closed); -1 = cancelled (no current step).
 */
export function poStage(status) {
  if (status === 'delivered' || status === 'closed') return 5
  if (status === 'pending-approval') return 0 // stepIndex puts it on 'approved' (still current) = Figma stage 0
  const i = stepIndex(status) // draft 0 · approved 1 · accepted 2 · preparing 3 · shipped 4
  if (i < 0) return -1
  return [0, 1, 2, 2, 3][i]
}

/** Products cell: line count, Σ qty, the shared unit (null when mixed) and the single line when there is one. */
export function productsSummary(po, productsById = {}) {
  const lines = po?.lines ?? []
  const units = lines.map((l) => productsById[l.productId]?.unit).filter(Boolean)
  const same = units.length === lines.length && units.every((u) => u.en === units[0].en)
  const first = lines[0]
  return {
    count: lines.length,
    qty: lines.reduce((s, l) => s + l.qty, 0),
    unit: same ? units[0] : null,
    single: lines.length === 1 ? { name: po.title ?? productsById[first.productId]?.name ?? null, qty: first.qty, unit: productsById[first.productId]?.unit ?? null } : null,
  }
}

/** Date part of an ISO date or datetime. */
export const day = (iso) => (iso ? String(iso).slice(0, 10) : null)

/** The date a completed PO ended (received or cancelled). */
export const endDate = (po) => day(po?.deliveredAt ?? po?.cancelledAt ?? po?.closedAt)

/** Days late (0 = on time) for a received PO; null when not received. */
export function lateDays(po) {
  if (!po?.deliveredAt || !po?.expectedAt) return null
  return Math.max(0, daysBetween(day(po.expectedAt), day(po.deliveredAt)))
}

/** First day of a period preset ('30' | '90' | 'year' = the current Hijri year). */
export function periodStart(today, period = DEFAULT_PERIOD) {
  if (period === 'year') return fromHijri(toHijri(today).year, 1, 1)
  const n = Number(period)
  return addDays(today, -(Number.isFinite(n) && n > 0 ? n : 90))
}

/** List filters: search (id, provider names, RFQ id), branch, display status, period (on endAt for completed rows, else createdAt). */
export function filterRows(rows, { q = '', branch = 'all', status = 'all', period = DEFAULT_PERIOD, today } = {}) {
  const from = today ? periodStart(today, period) : null
  return rows
    .filter((r) => branch === 'all' || r.branchId === branch)
    .filter((r) => status === 'all' || r.display === status)
    .filter((r) => !from || day(r.endAt ?? r.createdAt) > from)
    .filter((r) => matches(q, [r.id, r.rfqId ?? '', r.provider?.ar ?? '', r.provider?.en ?? '']))
}

/** Newest document first (ids grow with time). */
export const byIdDesc = (a, b) => String(b.id).localeCompare(String(a.id), 'en', { numeric: true })

const inWindow = (d, from, to) => d != null && d > from && d <= to
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null)
const onTime = (po) => lateDays(po) === 0

/** In progress KPIs. */
export function inProgressKpis(pos, { today }) {
  const live = pos.filter((p) => TAB_STORED.inProgress.includes(p.status))
  const arriving = live.filter((p) => ['accepted', 'preparing', 'shipped'].includes(p.status) && day(p.expectedAt) === today)
  const done = (from, to) => pos.filter((p) => ['delivered', 'closed'].includes(p.status) && inWindow(day(p.deliveredAt), from, to))
  const cur = done(addDays(today, -90), today)
  const prev = done(addDays(today, -180), addDays(today, -90))
  const curPct = pct(cur.filter(onTime).length, cur.length)
  const prevPct = pct(prev.filter(onTime).length, prev.length)
  return {
    count: live.length,
    shipped: live.filter((p) => p.status === 'shipped').length,
    valueHalalas: live.reduce((s, p) => s + poTotalWithVat(p), 0),
    arriving: arriving.length,
    arrivingBranchIds: [...new Set(arriving.map((p) => p.branchId))],
    onTimePct: curPct,
    onTimeDelta: curPct != null && prevPct != null ? curPct - prevPct : null,
  }
}

/** Awaiting approval KPIs for one user. */
export function approvalKpis(pos, { today, userId, limitHalalas = null, secondApproverId = null, fallbackLimitHalalas = null }) {
  const rows = pos.filter((p) => TAB_STORED.approval.includes(p.status))
  const over = rows.filter((p) => approvalState(p, { userId, limitHalalas, secondApproverId }).overLimit)
  const pending = rows.filter((p) => p.status === 'pending-approval')
  let oldest = null
  for (const p of pending) {
    const d = daysBetween(day(p.createdAt), today)
    if (!oldest || d > oldest.days) oldest = { id: p.id, days: d }
  }
  return {
    count: rows.length,
    overLimit: over.length,
    valueHalalas: rows.reduce((s, p) => s + poTotalWithVat(p), 0),
    limitHalalas: limitHalalas ?? fallbackLimitHalalas,
    oldest,
  }
}

/** Completed KPIs over the last 90 days, with deltas vs the 90 days before. receiptsByPo: { poId: [receipts] }. */
export function completedKpis(pos, { today, receiptsByPo = {} }) {
  const win = (from, to) => pos.filter((p) => TAB_STORED.completed.includes(p.status) && inWindow(endDate(p), from, to))
  const cur = win(addDays(today, -90), today)
  const prev = win(addDays(today, -180), addDays(today, -90))
  const received = (list) => list.filter((p) => p.status !== 'cancelled')
  const value = (list) => received(list).reduce((s, p) => s + poTotalWithVat(p), 0)
  const v = value(cur)
  const pv = value(prev)
  const on = received(cur).filter(onTime).length
  const all = received(cur).length
  const curPct = pct(on, all)
  const prevPct = pct(received(prev).filter(onTime).length, received(prev).length)
  return {
    count: cur.length,
    countDelta: cur.length - prev.length,
    valueHalalas: v,
    valueDeltaPct: pv ? Math.round(((v - pv) / pv) * 100) : null,
    onTimePct: curPct,
    onTimeDelta: curPct != null && prevPct != null ? curPct - prevPct : null,
    onTime: on,
    received: all,
    withNotes: cur.filter((p) => (receiptsByPo[p.id] ?? []).some((r) => r.status === 'discrepancy')).length,
  }
}

/**
 * Completed row outcome (Products 2nd line): cancelled → reason; closed with a paid invoice → invoice paid;
 * a GRN line with an issue → the issue text; else the receipt id.
 */
export function outcome(po, { receipts = [], invoice = null } = {}) {
  if (po.status === 'cancelled') return { kind: 'cancelled', reason: po.cancelReason ?? null }
  if (po.status === 'closed' && invoice?.status === 'paid') return { kind: 'invoicePaid' }
  const issue = receipts.flatMap((r) => r.lines ?? []).find((l) => l.issue)?.issue
  if (issue) return { kind: 'issue', text: issue }
  if (po.receiptIds?.[0]) return { kind: 'receipt', id: po.receiptIds[0] }
  return { kind: null }
}

/**
 * Order history, newest first: { kind, at, userId?, … }. Kinds: created (+source, rfqId), submitted, firstApproval,
 * approvedBy, autoApproved, sentBack, accepted, preparing, shipped, delivered (+receiptId), closed, cancelled (+reason),
 * awaiting (a pending approval; no time). A submit at the same time as the creation is folded into "created".
 */
export function historyEvents(po) {
  const out = []
  const h = po?.history ?? []
  h.forEach((e, i) => {
    const prev = h[i - 1]
    const base = { at: e.at, userId: e.byUserId ?? null }
    if (e.status === 'draft') out.push(i === 0 ? { ...base, kind: 'created', source: po.source, rfqId: po.rfqId ?? null, userId: e.byUserId ?? po.createdBy } : { ...base, kind: 'sentBack' })
    else if (e.status === 'pending-approval') {
      if (prev?.status === 'draft') {
        if (!(i === 1 && prev.at === e.at)) out.push({ ...base, kind: 'submitted' })
      } else out.push({ ...base, kind: 'firstApproval' })
    } else if (e.status === 'approved') out.push({ ...base, kind: e.byUserId ? 'approvedBy' : 'autoApproved' })
    else if (e.status === 'delivered') out.push({ ...base, kind: 'delivered', receiptId: po.receiptIds?.[0] ?? null })
    else if (e.status === 'cancelled') out.push({ ...base, kind: 'cancelled', reason: po.cancelReason ?? null })
    else out.push({ ...base, kind: e.status })
  })
  out.reverse()
  if (po?.status === 'pending-approval') {
    const waiting = (po.approvals ?? []).filter((a) => a.decision === 'pending').map((a) => ({ kind: 'awaiting', at: null, userId: a.userId }))
    out.unshift(...waiting)
  }
  return out
}

/**
 * Item line status on the detail: shipped → shipped; received → received, or the issues from the GRN lines
 * (qtyReceived counts good units only; damaged = Σ qtyDamaged; short = Σ qtyShort when given, else
 * ordered − Σ qtyReceived − Σ qtyDamaged); cancelled → cancelled; earlier → notShipped.
 * Returns { key: 'received' | 'issues' | …, damaged, short }.
 */
export function lineStatus(po, line, receiptLines = []) {
  if (po.status === 'shipped') return { key: 'shipped' }
  if (po.status === 'cancelled') return { key: 'cancelled' }
  if (po.status === 'delivered' || po.status === 'closed') {
    const rl = receiptLines.filter((r) => r.productId === line.productId)
    if (!rl.length) return { key: 'received' }
    const sum = (k) => rl.reduce((t, r) => t + (r[k] ?? 0), 0)
    const received = sum('qtyReceived')
    const damaged = sum('qtyDamaged')
    const short = rl.some((r) => r.qtyShort != null) ? sum('qtyShort') : Math.max(0, line.qty - received - damaged)
    return damaged > 0 || short > 0 ? { key: 'issues', damaged, short } : { key: 'received' }
  }
  return { key: 'notShipped' }
}

/** Only the RFQ whose award produced this PO (rfqs.poId) reopens when the PO is cancelled. */
export function rfqToReopen(rfqs, poId) {
  return (rfqs ?? []).find((r) => r.poId === poId && r.direction !== 'incoming') ?? null
}

/** The RFQ and its offers after the awarded PO is cancelled: open for award again (Compare can award it anew). */
export function reopenRfq(rfq, offers) {
  return {
    rfq: { ...rfq, status: 'offers-in', poId: null, awardedOfferId: null, awardedAt: null, awardedBy: null },
    offers: offers.map((o) => (o.rfqId === rfq.id && ['awarded', 'declined'].includes(o.status) ? { ...o, status: 'received' } : o)),
  }
}

/** The 768 / tablet "receive now" rule: the goods can be received from these statuses (Receiving's route). */
export const RECEIVABLE = ['accepted', 'preparing', 'shipped']

/** WhatsApp deep link from a Saudi mobile ("055 000 1201" → https://wa.me/966550001201). */
export function whatsappHref(phone) {
  const d = String(phone ?? '').replace(/\D/g, '')
  if (!d) return null
  const intl = d.startsWith('966') ? d : d.startsWith('0') ? `966${d.slice(1)}` : d
  return `https://wa.me/${intl}`
}

/**
 * How to reach a provider outside the app: { name, title, phone, email, whatsapp (wa.me link), tel (tel: link) } or null.
 * `order: true` prefers the order desk (orderContact) over the sales contact, for questions about an order or a return.
 */
export function providerContact(provider, { order = false } = {}) {
  const c = (order ? provider?.orderContact ?? provider?.contact : provider?.contact ?? provider?.orderContact) ?? null
  if (!c) return null
  return {
    name: c.name ?? null, title: c.title ?? null, phone: c.phone ?? null, email: c.email ?? null,
    whatsapp: whatsappHref(c.whatsapp ?? c.phone), tel: c.phone ? `tel:${String(c.phone).replace(/[^\d+]/g, '')}` : null,
  }
}
