/**
 * Providers module: pure view helpers (WAVE5_SCREEN_MAP §4, §5.1 E). Who is on which tab, the row cells, the four stat
 * cards of each tab, filters and the provider detail (supplier / buyer / directory variants). Money in halalas.
 * Sales figures come from the Reports ledger (pnlEvents → ledgerRows → rollUp) so «مبيعاتك آخر 6 أشهر» equals the
 * Reports P&L sales of the same window, and Σ per buyer = the total. Invoice states come from domain/invoices.js.
 */
import { invoiceBalance, invoiceDisplayStatus, daysLate, invoiceTotalsOf } from './invoices'
import { ledgerRows, rollUp, previousWindow, windowOf } from './reports'
import { riyadhDate } from './dashboard'
import { normalize } from './stock-views'
import { addDays, parseISO, toHijri } from '../dates'

export const PROVIDER_TABS = [
  { key: 'suppliers', href: '/providers' },
  { key: 'buyers', href: '/providers/buyers' },
  { key: 'directory', href: '/providers/directory' },
]
export const PAGE_SIZE = 4
export const HISTORY_PAGE_SIZE = 4
export const PERIODS = ['m6', 'year', 'all']
export const DEFAULT_PERIOD = 'm6'
export const SUPPLIER_STATUSES = ['preferred', 'active', 'watch']
export const BUYER_STATUSES = ['regular', 'active', 'late']
/** Badge variant (soft) per status. */
export const STATUS_TONE = { preferred: 'primary', active: 'success', watch: 'warning', regular: 'primary', late: 'destructive' }
/** Watch rule (map §4.1 proposal): on-time under 75% or a Nabdi rating under 4.0. */
export const WATCH_ON_TIME = 75
export const WATCH_RATING = 4
/** A buyer with this many delivered orders is «مشتري دائم» (map §4.2 proposal). */
export const REGULAR_ORDERS = 5
/** «قريبين منك»: same city and delivering within this many days. */
export const NEAR_DAYS = 2

const DAY = 86400000
const dateOf = (iso) => riyadhDate(iso)
const inWin = (iso, w) => {
  const d = dateOf(iso)
  return !!d && d >= w.from && d <= w.to
}
const daysBetweenDates = (a, b) => Math.round((parseISO(b) - parseISO(a)) / DAY)
const sum = (rows, f) => rows.reduce((s, r) => s + (f(r) ?? 0), 0)
const round1 = (v) => Math.round(v * 10) / 10
const byNewest = (field) => (a, b) => String(b[field] ?? '').localeCompare(String(a[field] ?? '')) || String(b.id).localeCompare(String(a.id))

export const DELIVERED_PO = ['delivered', 'closed']
export const COUNTED_SO = (s) => !['declined', 'cancelled'].includes(s.status)
const countedPo = (p) => p.status !== 'draft'

/** The window of a period key (m6 | year | all), ending at today. */
export const periodWindow = (period, today) => windowOf(PERIODS.includes(period) ? period : DEFAULT_PERIOD, today)

// ── who is on which tab ─────────────────────────────────────────────────────

export const isSupplier = (p, pos = []) => (p.relations ?? []).includes('supplier') || pos.some((o) => o.providerId === p.id && countedPo(o))
export const isBuyer = (p, sos = []) => (p.relations ?? []).includes('buyer') || sos.some((s) => s.buyerProviderId === p.id && COUNTED_SO(s))
/** Directory = on Nabdi and not already a provider we buy from. */
export const isDirectory = (p, pos = []) => (p.relations ?? []).includes('directory') && !isSupplier(p, pos)

/** Which detail variant a provider gets: supplier (designed) → buyer → directory. */
export function detailVariant(p, { pos = [], sos = [] } = {}) {
  if (isSupplier(p, pos)) return 'supplier'
  if (isBuyer(p, sos)) return 'buyer'
  return 'directory'
}

// ── suppliers («أشتري منهم») ────────────────────────────────────────────────

export function supplierStatus(p) {
  if (p.status === 'preferred') return 'preferred'
  if (p.status === 'under-watch' || (p.onTimePct != null && p.onTimePct < WATCH_ON_TIME) || (p.rating != null && p.rating < WATCH_RATING)) return 'watch'
  return 'active'
}

const purchaseInvoicesOf = (providerId, invoices) => invoices.filter((i) => i.kind === 'purchase' && i.counterpartyId === providerId)

/** One supplier row. window = purchases window. */
export function supplierRow(p, { pos = [], invoices = [], window }) {
  const mine = pos.filter((o) => o.providerId === p.id && countedPo(o)).sort(byNewest('createdAt'))
  return {
    id: p.id, name: p.name, city: p.city ?? null, type: p.type ?? null,
    poCount: mine.length, lastPoId: mine[0]?.id ?? null,
    rating: p.rating ?? null, onTimePct: p.onTimePct ?? null,
    status: supplierStatus(p), preferred: p.status === 'preferred',
    purchasesHalalas: sum(purchaseInvoicesOf(p.id, invoices).filter((i) => inWin(i.issuedAt, window)), (i) => i.total),
  }
}

/** On-time of delivered POs: delivered (date) on or before expectedAt. */
export const poOnTime = (po) => !!po.deliveredAt && (!po.expectedAt || dateOf(po.deliveredAt) <= po.expectedAt)
export const poLateDays = (po) => (po.deliveredAt && po.expectedAt ? Math.max(0, daysBetweenDates(po.expectedAt, dateOf(po.deliveredAt))) : 0)

/**
 * «أشتري منهم» stats: count + preferred · purchases in the window (+ top-2 share) · on-time of POs delivered in the
 * window · our average rating (all our ratings).
 */
export function supplierKpis(rows, { pos = [], invoices = [], ratings = [], orgId, window }) {
  const inv = invoices.filter((i) => i.kind === 'purchase' && inWin(i.issuedAt, window))
  const purchases = sum(inv, (i) => i.total)
  const byProvider = new Map()
  for (const i of inv) byProvider.set(i.counterpartyId, (byProvider.get(i.counterpartyId) ?? 0) + (i.total ?? 0))
  const top2 = [...byProvider.values()].sort((a, b) => b - a).slice(0, 2).reduce((s, v) => s + v, 0)
  const delivered = pos.filter((o) => DELIVERED_PO.includes(o.status) && inWin(o.deliveredAt, window))
  const onTime = delivered.filter(poOnTime).length
  const ours = ratings.filter((r) => !orgId || r.byOrgId === orgId)
  return {
    count: rows.length, preferred: rows.filter((r) => r.preferred).length,
    purchases, topTwoPct: purchases ? Math.round((top2 / purchases) * 100) : null,
    shipments: delivered.length, onTimePct: delivered.length ? Math.round((onTime / delivered.length) * 100) : null,
    ratingsCount: ours.length, avgRating: ours.length ? round1(sum(ours, (r) => r.overall) / ours.length) : null,
  }
}

// ── buyers («يشترون مني») ───────────────────────────────────────────────────

/** Days to pay of a fully paid sales invoice: last settled payment − issue date. */
export function payDaysOf(inv, payments) {
  const b = invoiceBalance(inv, payments)
  if (b.balance > 0 || !b.lastPaidAt) return null
  return Math.max(0, daysBetweenDates(dateOf(inv.issuedAt), dateOf(b.lastPaidAt)))
}

/** Sales revenue (net, as Reports) per buyer from the ledger events of one window. */
export function salesByBuyer(events, batches) {
  const groups = new Map()
  for (const e of events.sales) {
    if (!groups.has(e.buyerId)) groups.set(e.buyerId, [])
    groups.get(e.buyerId).push(e)
  }
  const out = new Map()
  for (const [buyer, sales] of groups) out.set(buyer, rollUp(ledgerRows({ sales, writeOffs: [] }, batches)).revenue)
  return out
}
/** Total sales of the window = Reports P&L «المبيعات» (rollUp of all batch rows). */
export const salesTotal = (events, batches) => rollUp(ledgerRows({ sales: events.sales, writeOffs: [] }, batches)).revenue

export function buyerStatus({ overdueCount, deliveredCount }) {
  if (overdueCount > 0) return 'late'
  if (deliveredCount >= REGULAR_ORDERS) return 'regular'
  return 'active'
}

/** Overdue sales invoices of a buyer: count, the oldest lateness, the balance still owed on them. */
export function overdueOf(providerId, invoices, payments, today) {
  const late = invoices
    .filter((i) => i.kind === 'sales' && i.counterpartyId === providerId)
    .filter((i) => invoiceDisplayStatus(i, payments, { today }).key === 'overdue')
  return {
    count: late.length,
    days: late.reduce((m, i) => Math.max(m, daysLate(i, today)), 0),
    balance: sum(late, (i) => invoiceBalance(i, payments).balance),
  }
}

/** One buyer row. sales = Map buyerId → net sales of the window. */
export function buyerRow(p, { sos = [], invoices = [], payments = [], sales = new Map(), today }) {
  const mine = sos.filter((s) => s.buyerProviderId === p.id && COUNTED_SO(s)).sort(byNewest('createdAt'))
  const delivered = mine.filter((s) => s.status === 'delivered' || s.deliveredAt)
  const paid = invoices.filter((i) => i.kind === 'sales' && i.counterpartyId === p.id).map((i) => payDaysOf(i, payments)).filter((d) => d != null)
  const overdue = overdueOf(p.id, invoices, payments, today)
  return {
    id: p.id, name: p.name, city: p.city ?? null, type: p.type ?? null,
    soCount: mine.length, lastSoId: mine[0]?.id ?? null, deliveredCount: delivered.length,
    avgPayDays: paid.length ? Math.round(sum(paid, (d) => d) / paid.length) : null,
    overdue, status: buyerStatus({ overdueCount: overdue.count, deliveredCount: delivered.length }),
    salesHalalas: sales.get(p.id) ?? 0,
  }
}

/**
 * «يشترون مني» stats: buyers + new this Hijri month · sales of the window vs the window before (Reports) ·
 * returning buyers (≥ 2 delivered orders) · average days to pay over paid sales invoices.
 */
export function buyerKpis(rows, { sos = [], invoices = [], payments = [], salesNow = 0, salesBefore = null, today, termsDays = 30 }) {
  const monthFrom = windowOf('month', today).from
  const ids = new Set(rows.map((r) => r.id))
  const firstDelivered = new Map()
  for (const s of sos) {
    if (!s.deliveredAt || !ids.has(s.buyerProviderId)) continue
    const d = dateOf(s.deliveredAt)
    const cur = firstDelivered.get(s.buyerProviderId)
    if (!cur || d < cur) firstDelivered.set(s.buyerProviderId, d)
  }
  const withDelivered = rows.filter((r) => r.deliveredCount > 0)
  const returning = rows.filter((r) => r.deliveredCount >= 2).length
  const paid = invoices.filter((i) => i.kind === 'sales' && ids.has(i.counterpartyId)).map((i) => payDaysOf(i, payments)).filter((d) => d != null)
  return {
    count: rows.length,
    newThisMonth: [...firstDelivered.values()].filter((d) => d >= monthFrom).length,
    sales: salesNow,
    deltaPct: salesBefore ? Math.round(((salesNow - salesBefore) / salesBefore) * 100) : null,
    returning, returningPct: withDelivered.length ? Math.round((returning / withDelivered.length) * 100) : null,
    avgPayDays: paid.length ? round1(sum(paid, (d) => d) / paid.length) : null, paidInvoices: paid.length,
    termsDays,
  }
}

// ── directory («دليل نبضي») ─────────────────────────────────────────────────

export function directoryRow(p) {
  return {
    id: p.id, name: p.name, city: p.city ?? null, type: p.type ?? null, sells: p.sells ?? p.type ?? null,
    covers: p.coversMyProducts ?? 0, rating: p.rating ?? null, ratingsCount: p.ratingsCount ?? 0,
    deliveryDays: p.deliveryDays ?? null, verified: p.verified === true, listedCount: p.listedCount ?? 0,
  }
}

/** Directory stats: on Nabdi (+ cities) · cover our products · verified (+ %) · near (same city, ≤ 2 days). */
export function directoryKpis(rows, { orgCity } = {}) {
  const cityKey = (c) => c?.en ?? c?.ar ?? c
  const verified = rows.filter((r) => r.verified).length
  return {
    count: rows.length,
    cities: new Set(rows.map((r) => cityKey(r.city)).filter(Boolean)).size,
    cover: rows.filter((r) => r.covers > 0).length,
    verified, verifiedPct: rows.length ? Math.round((verified / rows.length) * 100) : null,
    near: rows.filter((r) => orgCity && cityKey(r.city) === cityKey(orgCity) && r.deliveryDays != null && r.deliveryDays <= NEAR_DAYS).length,
    nearDays: NEAR_DAYS,
  }
}

// ── filters ─────────────────────────────────────────────────────────────────

/** Distinct cities of rows ({ar,en}), sorted by the locale's name. */
export function citiesOf(rows, locale = 'ar') {
  const seen = new Map()
  for (const r of rows) if (r.city) seen.set(r.city.en ?? r.city.ar, r.city)
  return [...seen.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => String(a.label[locale] ?? '').localeCompare(String(b.label[locale] ?? ''), locale))
}

const text = (v) => (v == null ? '' : typeof v === 'string' ? v : `${v.ar ?? ''} ${v.en ?? ''}`)

/** Search (name, and `sells` for the directory) · city · status · covers my products. */
export function filterRows(rows, { q = '', city = 'all', status = 'all', covers = false, searchSells = false } = {}) {
  const needle = normalize(q ?? '')
  return rows.filter((r) => {
    if (needle) {
      const hay = normalize(`${text(r.name)} ${searchSells ? text(r.sells) : ''}`)
      if (!hay.includes(needle)) return false
    }
    if (city && city !== 'all' && (r.city?.en ?? r.city?.ar) !== city) return false
    if (status && status !== 'all' && r.status !== status) return false
    if (covers && !(r.covers > 0)) return false
    return true
  })
}

/** Default order: suppliers / buyers by money in the window (then name); directory by products covered, then rating. */
export function sortRows(tab, rows, locale = 'ar') {
  const name = (r) => String(r.name?.[locale] ?? r.name?.ar ?? '')
  const out = [...rows]
  if (tab === 'suppliers') out.sort((a, b) => (b.preferred - a.preferred) || b.purchasesHalalas - a.purchasesHalalas || name(a).localeCompare(name(b), locale))
  else if (tab === 'buyers') out.sort((a, b) => b.salesHalalas - a.salesHalalas || b.soCount - a.soCount || name(a).localeCompare(name(b), locale))
  else out.sort((a, b) => b.covers - a.covers || (b.rating ?? 0) - (a.rating ?? 0) || name(a).localeCompare(name(b), locale))
  return out
}

// ── detail ──────────────────────────────────────────────────────────────────

/** Hijri year the provider joined Nabdi («على نبضي من 1445»). */
export const joinedYear = (p) => (p.joinedAt ? toHijri(dateOf(p.joinedAt)).year : null)

/** Last dealing date with a provider: POs (not drafts), SOs, invoices, payments on their invoices. */
export function lastDealing(providerId, { pos = [], sos = [], invoices = [], payments = [] }) {
  const dates = []
  for (const o of pos) if (o.providerId === providerId && countedPo(o)) dates.push(o.deliveredAt, o.shippedAt, o.createdAt)
  for (const s of sos) if (s.buyerProviderId === providerId && COUNTED_SO(s)) dates.push(s.deliveredAt, s.shippedAt, s.acceptedAt, s.createdAt)
  const mine = invoices.filter((i) => i.counterpartyId === providerId)
  const ids = new Set(mine.map((i) => i.id))
  for (const i of mine) dates.push(i.issuedAt)
  for (const p of payments) if (ids.has(p.invoiceId)) dates.push(p.at)
  const days = dates.filter(Boolean).map(dateOf).sort()
  return days.at(-1) ?? null
}

/** «اليوم» / «أمس» / a date. */
export function relativeDay(date, today) {
  if (!date) return null
  if (date === today) return 'today'
  if (date === addDays(today, -1)) return 'yesterday'
  return 'date'
}

/** Arrival cell of a PO: arrived (on time / late N days) · on the way (expected) · none. */
export function arrivalOf(po) {
  if (po.deliveredAt) return { kind: 'arrived', date: dateOf(po.deliveredAt), lateDays: poLateDays(po) }
  if (['shipped', 'accepted', 'preparing', 'approved'].includes(po.status) && po.expectedAt) return { kind: 'onTheWay', date: po.expectedAt }
  return { kind: 'none' }
}

const ratable = (po) => DELIVERED_PO.includes(po.status)

/** Supplier history rows: our POs (no drafts) newest first, with invoice state and our rating. */
export function supplierHistory(p, { pos = [], invoices = [], payments = [], ratings = [], today, vatRatePct = 15 }) {
  const invById = new Map(invoices.map((i) => [i.id, i]))
  const ratingByPo = new Map(ratings.map((r) => [r.poId, r]))
  return pos
    .filter((o) => o.providerId === p.id && countedPo(o))
    .sort(byNewest('createdAt'))
    .map((o) => {
      const inv = o.invoiceId ? invById.get(o.invoiceId) : null
      const r = ratingByPo.get(o.id) ?? (o.ratingId ? ratings.find((x) => x.id === o.ratingId) : null)
      return {
        id: o.id, title: o.title ?? null, status: o.status, createdAt: o.createdAt ?? null,
        arrival: arrivalOf(o),
        invoice: inv ? { id: inv.id, number: inv.number ?? inv.id, display: invoiceDisplayStatus(inv, payments, { today }), paidAt: dateOf(invoiceBalance(inv, payments).lastPaidAt) } : null,
        rating: r ? r.overall : null,
        ratable: !r && ratable(o),
        totalHalalas: inv ? inv.total : invoiceTotalsOf(o.lines ?? [], { vatRatePct }).total,
      }
    })
}

/** Supplier detail stats. */
export function supplierDetailStats(p, history, { invoices = [], ratings = [], orgId, window }) {
  const ours = ratings.filter((r) => r.providerId === p.id && (!orgId || r.byOrgId === orgId))
  const delivered = history.filter((h) => h.arrival.kind === 'arrived')
  return {
    poCount: history.length,
    poInWindow: history.filter((h) => inWin(h.createdAt, window)).length,
    purchasesHalalas: sum(purchaseInvoicesOf(p.id, invoices).filter((i) => inWin(i.issuedAt, window)), (i) => i.total),
    onTimePct: p.onTimePct ?? null,
    ourDelivered: delivered.length, ourOnTime: delivered.filter((h) => h.arrival.lateDays === 0).length,
    rating: p.rating ?? null, ratingsCount: p.ratingsCount ?? 0, mine: ours.length,
  }
}

/** Buyer history rows: their SOs (not declined / cancelled) newest first, with invoice state. */
export function buyerHistory(p, { sos = [], invoices = [], payments = [], today, vatRatePct = 15 }) {
  const invById = new Map(invoices.map((i) => [i.id, i]))
  return sos
    .filter((s) => s.buyerProviderId === p.id && COUNTED_SO(s))
    .sort(byNewest('createdAt'))
    .map((s) => {
      const inv = s.invoiceId ? invById.get(s.invoiceId) : invoices.find((i) => i.orderRef?.id === s.id) ?? null
      const lines = (s.lines ?? []).map((l) => ({ qty: l.qty, priceHalalas: l.priceHalalas }))
      return {
        id: s.id, status: s.status, createdAt: s.createdAt ?? null, deliveredAt: s.deliveredAt ? dateOf(s.deliveredAt) : null, dueAt: s.dueAt ?? null,
        lineCount: (s.lines ?? []).length,
        invoice: inv ? { id: inv.id, number: inv.number ?? inv.id, display: invoiceDisplayStatus(inv, payments, { today }), balance: invoiceBalance(inv, payments).balance, paidAt: dateOf(invoiceBalance(inv, payments).lastPaidAt) } : null,
        totalHalalas: inv ? inv.total : invoiceTotalsOf(lines, { pricesIncludeVat: !!s.pricesIncludeVat, vatRatePct }).total,
      }
    })
}

/** Buyer detail stats: orders (+ in window), sales in the window (Reports), average days to pay, what they owe. */
export function buyerDetailStats(p, history, { invoices = [], payments = [], salesHalalas = 0, today, window }) {
  const mine = invoices.filter((i) => i.kind === 'sales' && i.counterpartyId === p.id)
  const paid = mine.map((i) => payDaysOf(i, payments)).filter((d) => d != null)
  return {
    soCount: history.length,
    soInWindow: history.filter((h) => inWin(h.createdAt, window)).length,
    salesHalalas,
    avgPayDays: paid.length ? Math.round(sum(paid, (d) => d) / paid.length) : null,
    owedHalalas: sum(mine, (i) => invoiceBalance(i, payments).balance),
    overdue: overdueOf(p.id, invoices, payments, today),
  }
}

export { previousWindow }
