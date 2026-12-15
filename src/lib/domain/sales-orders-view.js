/**
 * Sales orders module: pure view helpers (WAVE4_SCREEN_MAP §4). Tabs, display status with the reply window, sorting,
 * filters, KPIs, the FEFO plan / picks table of the detail, totals and the order timeline. Money in halalas.
 * The shared rules (planSoPicks, picksOf, replyWindow, salesSummary, soNet) live in domain/sales-orders.js (lead).
 */
import { addDays, toHijri } from '@/lib/dates'
import { daysBetween } from '@/lib/format'
import { netFromGross, withVat } from '@/lib/money'
import { compareFefo, isExpired } from './fefo'
import { normalize } from './stock-views'
import { picksOf, planSoPicks, replyWindow, salesSummary, soNet } from './sales-orders'
import { invoiceDisplayStatus } from './invoices'
import { clockNow } from './clock'

export const SO_TABS = [
  { key: 'new', href: '/sales-orders' },
  { key: 'inProgress', href: '/sales-orders/in-progress' },
  { key: 'completed', href: '/sales-orders/completed' },
]
export const TAB_STORED = {
  new: ['new'],
  inProgress: ['accepted', 'preparing', 'shipped'],
  completed: ['delivered', 'declined', 'cancelled'],
}
/** Display statuses a tab can show (Status filter options), in this order. */
export const TAB_STATUSES = {
  new: ['replyLeft', 'awaiting', 'replyLate'],
  inProgress: ['ready', 'preparing', 'shipped', 'late'],
  completed: ['delivered', 'declined', 'cancelled'],
}
export const PAGE_SIZE = 4
export const PERIODS = ['30', '90', 'all']
export const DEFAULT_PERIOD = 'all'
export const DECLINE_REASONS = ['notEnough', 'cantDeliverByDate', 'outOfArea', 'priceChanged', 'other']
/** Reason key → message key under declineDialog.reasons (only notEnough is designed). */
export const reasonMessageKey = (k) => (k === 'notEnough' ? 'notEnough' : `${k}_proposed`)

/** Badge variant (soft) per display status (map §4.0). */
export const STATUS_TONE = {
  replyLeft: 'destructive', replyLate: 'outline', awaiting: 'warning', late: 'destructive', preparing: 'secondary',
  ready: 'primary', shipped: 'info', delivered: 'success', declined: 'outline', cancelled: 'outline',
}
/** Message key under status.* for a display status. */
export const STATUS_KEY = { replyLate: 'replyLate_proposed', late: 'late_proposed', cancelled: 'cancelled_proposed' }
export const statusMessageKey = (key) => STATUS_KEY[key] ?? key

/** Business "now" (the demo clock, domain/clock.js): what the reply window and KPIs read. */
export function businessAt(settings = {}) {
  return clockNow({ now: '00:00', ...settings })
}

/** Riyadh calendar date of an ISO datetime. */
export function riyadhDay(iso) {
  if (!iso) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  return new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(0, 10)
}

export function tabOf(status) {
  return Object.keys(TAB_STORED).find((k) => TAB_STORED[k].includes(status)) ?? null
}

/**
 * Display status of an SO (map §4.0): { key, hours? }. New: reply window (≤ 2 h left → replyLeft with hours rounded up;
 * past → replyLate; no auto-cancel in v1). Open after accepting: due date passed → late. accepted shows as preparing.
 */
export function soViewStatus(so, { today, at, replyHours = 4 } = {}) {
  if (so.status === 'new') {
    const w = replyWindow(so, { at, replyHours })
    if (w.late) return { key: 'replyLate' }
    if (w.minutesLeft != null && w.minutesLeft <= 120) return { key: 'replyLeft', hours: Math.max(1, Math.ceil(w.minutesLeft / 60)) }
    return { key: 'awaiting' }
  }
  if (['accepted', 'preparing', 'shipped'].includes(so.status) && so.dueAt && so.dueAt < today) return { key: 'late' }
  if (so.status === 'accepted') return { key: 'preparing' }
  if (so.status === 'preparing') return { key: so.readyAt ? 'ready' : 'preparing' }
  return { key: so.status }
}

/** Gross total of an SO (prices with VAT unless pricesIncludeVat, decision 6.2). */
export function soTotals(so) {
  const lines = soNet(so)
  const net = so.pricesIncludeVat ? netFromGross(lines) : lines
  const total = so.pricesIncludeVat ? lines : withVat(net)
  return { net, vat: total - net, total }
}

/** End date of a completed order. */
export const endAt = (so) => so.deliveredAt ?? so.declinedAt ?? so.cancelledAt ?? null

/** Sort per tab (map §4.1–4.3). */
export function sortRows(tab, rows) {
  const s = [...rows]
  const str = (v) => v ?? '9999'
  if (tab === 'new') return s.sort((a, b) => str(a.replyBy).localeCompare(str(b.replyBy)) || a.id.localeCompare(b.id))
  if (tab === 'inProgress') {
    const rank = (r) => (r.status === 'shipped' ? 2 : r.status === 'preparing' && r.readyAt ? 0 : 1)
    return s.sort((a, b) => rank(a) - rank(b)
      || (rank(a) === 2 ? str(a.shippedAt).localeCompare(str(b.shippedAt)) : str(a.dueAt).localeCompare(str(b.dueAt)) || str(a.acceptedAt).localeCompare(str(b.acceptedAt)))
      || a.id.localeCompare(b.id))
  }
  return s.sort((a, b) => (b.endAt ?? '').localeCompare(a.endAt ?? '') || b.id.localeCompare(a.id))
}

/** Start date (inclusive) of a period filter, or null for all. */
export function periodFrom(today, period) {
  const n = Number(period)
  return Number.isFinite(n) && n > 0 ? addDays(today, -n) : null
}

/**
 * Filter rows: q (SO id or buyer name in any language), branch, display status, period (Completed: end date).
 */
export function filterRows(rows, { q = '', branch = 'all', status = 'all', period = 'all', today, tab } = {}) {
  const needle = normalize(q)
  const from = tab === 'completed' ? periodFrom(today, period) : null
  return rows.filter((r) => {
    if (branch !== 'all' && r.branchId !== branch) return false
    if (status !== 'all' && r.display.key !== status) return false
    if (from && (riyadhDay(r.endAt) ?? '') < from) return false
    if (needle) {
      const hay = [r.id, r.buyerName?.ar, r.buyerName?.en].filter(Boolean).map(normalize)
      if (!hay.some((h) => h.includes(needle))) return false
    }
    return true
  })
}

/**
 * KPIs (same on every tab, map §4.0): new + urgent (≤ 2 h left), in progress + ready, sales last 30 days (the shared
 * salesSummary, Listings stat 2), average hours to accept over SOs accepted in the last 30 days.
 */
export function soKpis(sos, { batchesById = {}, today, at, replyHours = 4, branchIds = null } = {}) {
  const scoped = sos.filter((s) => !branchIds || branchIds.includes(s.branchId))
  const fresh = scoped.filter((s) => s.status === 'new')
  const urgent = fresh.filter((s) => {
    const w = replyWindow(s, { at, replyHours })
    return !w.late && w.minutesLeft != null && w.minutesLeft <= 120
  }).length
  const open = scoped.filter((s) => TAB_STORED.inProgress.includes(s.status))
  const ready = open.filter((s) => s.status === 'preparing' && s.readyAt).length
  const sales = salesSummary(sos, batchesById, { today, days: 30, branchIds })
  const from = addDays(today, -30)
  const accepted = scoped.filter((s) => s.acceptedAt && s.createdAt && riyadhDay(s.acceptedAt) > from && riyadhDay(s.acceptedAt) <= today)
  const hours = accepted.map((s) => (new Date(s.acceptedAt) - new Date(s.createdAt)) / 3600000).filter((h) => h >= 0)
  const avgAcceptHours = hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : null
  return { newCount: fresh.length, urgent, inProgress: open.length, ready, sales, avgAcceptHours, targetHours: replyHours }
}

/** Products cell: line count, Σ qty, the one unit when all lines share it, and the first two names. */
export function productsSummary(so, productsById = {}) {
  const lines = so.lines ?? []
  const prods = lines.map((l) => productsById[l.productId]).filter(Boolean)
  const units = new Set(prods.map((p) => p.unit?.en))
  return {
    count: lines.length,
    qty: lines.reduce((s, l) => s + l.qty, 0),
    unit: units.size === 1 ? prods[0]?.unit ?? null : null,
    names: prods.map((p) => p.shortName ?? p.name),
  }
}

/** The tax invoice of an SO, or null. */
export const invoiceOfSo = (so, invoices = []) =>
  invoices.find((i) => (so.invoiceId && i.id === so.invoiceId) || (i.orderRef?.type === 'salesOrder' && i.orderRef.id === so.id)) ?? null

/**
 * Invoice state of a delivered SO, derived like the Invoices page (decision 53):
 * pending (no invoice) | issued (not sent) | sent | partlyPaid | overdue | paid.
 */
export function invoiceState(so, invoices = [], { payments = [], today = null } = {}) {
  const inv = invoiceOfSo(so, invoices)
  if (!inv) return 'pending'
  const key = invoiceDisplayStatus(inv, payments, { today: today ?? '9999-12-31' }).key
  return { paid: 'paid', overdue: 'overdue', partlyPaid: 'partlyPaid', notSent: 'issued' }[key] ?? 'sent'
}

/** Decline reason for display: { key } (module keys), { text } (free text) or a seed {ar,en} label. */
export function declineReasonOf(so) {
  const r = so.declineReason
  if (!r) return null
  if (typeof r === 'string') return { text: r }
  if (r.key) return r.key === 'other' && r.text ? { text: r.text } : { key: r.key }
  return { label: r }
}

/** Buyer history for the Buyer card: earlier orders from this buyer (excluding this one) and the latest of them. */
export function buyerHistory(so, sos = []) {
  const earlier = sos.filter((s) => s.buyerProviderId === so.buyerProviderId && s.id !== so.id && (s.createdAt ?? '') < (so.createdAt ?? '9999'))
  const last = [...earlier].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))[0] ?? null
  return { count: earlier.length, last: last ? { id: last.id, status: last.status, date: endAt(last) ?? last.shippedAt ?? last.acceptedAt ?? last.createdAt } : null }
}

/**
 * Items of the detail (map §4.4): per line the batches it takes — the FEFO plan for a new order (nothing is reserved
 * yet), the stored picks after accepting — with expiry, cost and the sell-order badge, plus the qty sub-line.
 * batches: all batches; listings: all listings.
 */
export function detailLines(so, { batches = [], listings = [], today }) {
  const byId = Object.fromEntries(batches.map((b) => [b.id, b]))
  const planned = so.status === 'new'
  const plan = planned ? planSoPicks(so, { batches, listings, today }) : null
  return (so.lines ?? []).map((line, i) => {
    const picks = planned ? plan.lines[i].picks : picksOf(line)
    const shortfall = planned ? plan.lines[i].shortfall : 0
    // The product's first FEFO batch in the branch (live, with stock): "sells first" when picked and near expiry.
    const live = batches
      .filter((b) => b.productId === line.productId && b.branchId === so.branchId && b.status !== 'written-off' && !isExpired(b, today) && (b.qtyOnHand ?? 0) > 0)
      .sort(compareFefo)
    const first = live[0] ?? null
    const rows = picks.map((p) => {
      const b = byId[p.batchId]
      return { batchId: p.batchId, qty: p.qty, expiry: b?.expiry ?? null, costHalalas: b?.costHalalas ?? 0 }
    })
    const firstPick = rows[0]
    const near = (b) => b?.expiry != null && daysBetween(today, b.expiry) <= 90
    let order = 'available'
    if (shortfall > 0) order = 'short'
    else if (firstPick && first && firstPick.batchId === first.id && near(first)) order = 'sellsFirst'
    const listingId = planned ? plan.lines[i].listingId : line.listingId ?? null
    const listing = listingId ? listings.find((l) => l.id === listingId) : null
    // Qty sub-line: "of N listed" when bought from a listing; "last N of the first batch" when the pick empties it.
    let sub = null
    if (listing) sub = { kind: 'ofListed', qty: (listing.qtyListed ?? 0) + (planned ? line.qty : 0) }
    else if (planned && firstPick && first && firstPick.batchId === first.id && firstPick.qty >= Math.max(0, (first.qtyOnHand ?? 0) - (first.qtyReserved ?? 0))) {
      sub = { kind: 'lastOfBatch', qty: firstPick.qty }
    }
    return {
      key: `${line.productId}-${i}`, productId: line.productId, qty: line.qty, priceHalalas: line.priceHalalas,
      netHalalas: Math.round(line.qty * line.priceHalalas), picks: rows, shortfall, order, sub, listingId,
      costHalalas: rows.reduce((s, r) => s + r.qty * r.costHalalas, 0),
    }
  })
}

/** Detail totals: subtotal, VAT, total, cost of the batches (plan or picks), expected profit. */
export function detailTotals(so, lines) {
  const t = soTotals(so)
  const cost = lines.reduce((s, l) => s + l.costHalalas, 0)
  return { ...t, cost, profit: t.net - cost }
}

/** Order history (proposal, map §4.4): received → accepted → preparing → ready → shipped → delivered | declined | cancelled. */
export function timeline(so) {
  const ev = [{ kind: 'received', at: so.createdAt }]
  if (so.acceptedAt) ev.push({ kind: 'accepted', at: so.acceptedAt })
  const prep = (so.history ?? []).find((h) => h.status === 'preparing')
  if (prep) ev.push({ kind: 'preparing', at: prep.at })
  if (so.readyAt) ev.push({ kind: 'ready', at: so.readyAt })
  if (so.shippedAt) ev.push({ kind: 'shipped', at: so.shippedAt, tracking: so.shipping?.trackingNo ?? null })
  if (so.deliveredAt) ev.push({ kind: 'delivered', at: so.deliveredAt })
  if (so.declinedAt) ev.push({ kind: 'declined', at: so.declinedAt, reason: declineReasonOf(so) })
  if (so.cancelledAt) ev.push({ kind: 'cancelled', at: so.cancelledAt })
  return ev.filter((e) => e.at)
}

/** «03/1449» — Hijri month/year (expiry cells). */
export function hijriMonthYear(iso) {
  if (!iso) return '—'
  const h = toHijri(String(iso).slice(0, 10))
  return `${String(h.month).padStart(2, '0')}/${h.year}`
}

/** Actions available on an SO by its status (map §4.4 proposal table). */
export function soActions(so) {
  const ready = so.status === 'preparing' && !!so.readyAt
  return {
    accept: so.status === 'new',
    decline: so.status === 'new',
    markReady: (so.status === 'accepted' || so.status === 'preparing') && !ready,
    ship: ready,
    cancel: so.status === 'accepted' || so.status === 'preparing',
    print: ready || so.status === 'shipped',
    deliver: so.status === 'shipped',
  }
}
