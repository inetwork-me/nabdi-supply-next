/**
 * Invoices & payments: pure rules shared by Invoices, Providers, Sales orders, Purchase orders and the server writes.
 * Decision 53: the status shown is always DERIVED here from payments, dueAt and the app's today; the stored
 * invoices.status is kept in step for old readers but never trusted for display. Money in halalas.
 */
import { parseISO } from '../dates'

const DAY = 86400000
const dateOf = (iso) => String(iso ?? '').slice(0, 10)
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / DAY)

/** The next Saudi business day after an ISO date (Friday and Saturday off). */
export function nextBusinessDay(iso) {
  let t = parseISO(dateOf(iso)).getTime() + DAY
  while ([5, 6].includes(new Date(t).getUTCDay())) t += DAY
  return new Date(t).toISOString().slice(0, 10)
}

/**
 * Payment status (decision 55): stored 'pending' | 'settled' (old rows without one are settled). A transfer out still
 * pending once its next business day has come (on `today`) counts as settled: the bank has delivered it even if the
 * provider's confirmation never reached us. settlePendingTransfersLocked writes that down.
 */
export function paymentStatus(p, today = null) {
  const s = p.status ?? 'settled'
  if (s === 'pending' && today && p.at && nextBusinessDay(p.at) <= today) return 'settled'
  return s
}

/** Payments of an invoice, oldest first. */
export const paymentsOf = (inv, payments = []) =>
  payments.filter((p) => p.invoiceId === inv.id).sort((a, b) => String(a.at).localeCompare(String(b.at)))

/**
 * { total, paid, pending, balance, lastPaidAt }: paid = settled payments, pending = unconfirmed transfers out,
 * balance = total − paid (what is still owed; a pending transfer does not lower it).
 */
export function invoiceBalance(inv, payments = [], { today = null } = {}) {
  const mine = paymentsOf(inv, payments)
  const settled = mine.filter((p) => paymentStatus(p, today) === 'settled')
  const paid = settled.reduce((s, p) => s + (p.amount ?? 0), 0)
  const pending = mine.filter((p) => paymentStatus(p, today) === 'pending').reduce((s, p) => s + (p.amount ?? 0), 0)
  const total = inv.total ?? 0
  return { total, paid, pending, balance: Math.max(0, total - paid), lastPaidAt: settled.at(-1)?.at ?? null }
}

/** Days past due (> 0 only when late), or 0. */
export const daysLate = (inv, today) => (inv.dueAt && dateOf(inv.dueAt) < today ? daysBetween(dateOf(inv.dueAt), today) : 0)
/** Days until due (negative when late), or null without a due date. */
export const daysToDue = (inv, today) => (inv.dueAt ? daysBetween(today, dateOf(inv.dueAt)) : null)

const wasSent = (inv) => {
  const v = inv.sentVia ?? {}
  return !!(v.whatsapp || v.sms || v.email || v.printed)
}

export const DUE_SOON_DAYS = 7

/**
 * Display status (first match wins; map §2.1 / §2.2):
 *  sales    paid · overdue{days} · partlyPaid · notSent · due
 *  purchase paid · transferring · overdue{days} · dueSoon{days} · awaiting
 * @returns {{key:string, days?:number}}
 */
export function invoiceDisplayStatus(inv, payments = [], { today } = {}) {
  const { paid, pending, balance } = invoiceBalance(inv, payments, { today })
  if (balance <= 0) return { key: 'paid' }
  if (inv.kind === 'purchase') {
    if (pending > 0 && pending >= balance) return { key: 'transferring' }
    const late = daysLate(inv, today)
    if (late > 0) return { key: 'overdue', days: late }
    const left = daysToDue(inv, today)
    if (left != null && left <= DUE_SOON_DAYS) return { key: 'dueSoon', days: Math.max(0, left) }
    return { key: 'awaiting' }
  }
  const late = daysLate(inv, today)
  if (late > 0) return { key: 'overdue', days: late }
  if (paid > 0) return { key: 'partlyPaid' }
  if (!wasSent(inv)) return { key: 'notSent' }
  return { key: 'due' }
}

/** The stored status that matches the balance (kept in step on every write, decision 53). */
export function storedStatusFor(inv, payments = [], { today = null } = {}) {
  const { paid, balance } = invoiceBalance(inv, payments, { today })
  if (balance <= 0) return 'paid'
  if (paid > 0) return 'partly-paid'
  return inv.kind === 'sales' ? (wasSent(inv) ? 'sent' : 'issued') : 'awaiting-payment'
}

/**
 * Invoices page stats (both directions), for invoices in the given branches (an invoice's branch = its order's,
 * resolved by the caller into inv.branchId; null = all):
 *  owedToYou  sales balance outstanding (count) · overdue part of it (count, oldestLateDays)
 *  youOwe     purchase balance outstanding, pending transfers excluded (count, nearestDueDays: < 0 when late)
 *  received   money in over the last `days` days
 */
export function invoicesKpis(invoices = [], payments = [], { today, days = 30, branchIds = null } = {}) {
  const scope = invoices.filter((i) => !branchIds || !i.branchId || branchIds.includes(i.branchId))
  const out = { owedToYou: 0, owedCount: 0, overdue: 0, overdueCount: 0, youOwe: 0, oweCount: 0, dueSoon: 0, dueSoonCount: 0, received: 0, receivedCount: 0, oldestLateDays: null, nearestDueDays: null }
  for (const inv of scope) {
    const b = invoiceBalance(inv, payments, { today })
    if (b.balance <= 0) continue
    if (inv.kind === 'sales') {
      out.owedToYou += b.balance
      out.owedCount += 1
      const late = daysLate(inv, today)
      if (late > 0) { out.overdue += b.balance; out.overdueCount += 1; out.oldestLateDays = Math.max(out.oldestLateDays ?? 0, late) }
    } else {
      const left = Math.max(0, b.balance - b.pending)
      if (left <= 0) continue
      out.youOwe += left
      out.oweCount += 1
      const d = daysToDue(inv, today)
      if (d != null) out.nearestDueDays = out.nearestDueDays == null ? d : Math.min(out.nearestDueDays, d)
      if (d != null && d <= DUE_SOON_DAYS) { out.dueSoon += left; out.dueSoonCount += 1 }
    }
  }
  const ids = new Set(scope.map((i) => i.id))
  const from = parseISO(today).getTime() - (days - 1) * DAY
  for (const p of payments) {
    if (p.direction !== 'in' || paymentStatus(p, today) !== 'settled' || !ids.has(p.invoiceId)) continue
    const t = parseISO(dateOf(p.at)).getTime()
    if (t >= from && dateOf(p.at) <= today) { out.received += p.amount ?? 0; out.receivedCount += 1 }
  }
  return out
}

// ── building invoices (shared by the server writes and the seed backfill; decision 54) ──

const EMPTY_SENT = () => ({ whatsapp: null, sms: null, email: null, printed: false })
const addDaysIso = (iso, n) => new Date(parseISO(dateOf(iso)).getTime() + n * DAY).toISOString().slice(0, 10)

/** VAT of a set of lines: net (exclusive prices) or carved out of the gross (inclusive prices, decision 6.2). */
export function invoiceTotalsOf(lines, { pricesIncludeVat = false, vatRatePct = 15 } = {}) {
  const sum = lines.reduce((s, l) => s + Math.round(l.qty * l.priceHalalas), 0)
  if (pricesIncludeVat) {
    const v = Math.round((sum * vatRatePct) / (100 + vatRatePct))
    return { subtotal: sum - v, vat: v, total: sum }
  }
  const v = Math.round((sum * vatRatePct) / 100)
  return { subtotal: sum, vat: v, total: sum + v }
}

/**
 * The tax invoice of a delivered sales order: issued at delivery (supplyDate = delivery date), due after the org's
 * terms, reported to ZATCA (mocked) at issue. Lines carry the batches they were picked from.
 */
/** Days of credit in payment terms like 'net-30' (else the fallback). */
export const termsDaysOf = (terms, fallback = 30) => Number(String(terms ?? '').match(/^net-(\d+)$/)?.[1] ?? fallback)

export function buildSalesInvoice(so, { id, at, termsDays = termsDaysOf(so.paymentTerms), pricesIncludeVat = so.pricesIncludeVat ?? false, vatRatePct = 15, picksOf = (l) => (l.batchId ? [{ batchId: l.batchId }] : []) }) {
  const issuedAt = so.deliveredAt ?? at
  const lines = (so.lines ?? []).map((l) => ({ productId: l.productId, qty: l.qty, priceHalalas: l.priceHalalas, batchIds: [...new Set(picksOf(l).map((p) => p.batchId))] }))
  return {
    id, number: id, kind: 'sales', orderRef: { type: 'salesOrder', id: so.id }, issuedAt, dueAt: addDaysIso(issuedAt, termsDays),
    status: 'issued', supplyDate: dateOf(issuedAt), zatcaReportedAt: at, sentVia: EMPTY_SENT(), counterpartyId: so.buyerProviderId,
    branchId: so.branchId ?? null, lines, ...invoiceTotalsOf(lines, { pricesIncludeVat, vatRatePct }),
  }
}

/** Good units received per product over the PO's receipts (lines[].qtyReceived is the good count; damaged is apart, decision 46). */
export function goodQtyByProduct(receipts = []) {
  const out = new Map()
  for (const r of receipts) {
    if (r.status === 'draft') continue
    for (const l of r.lines ?? []) out.set(l.productId, (out.get(l.productId) ?? 0) + Math.max(0, l.qtyReceived ?? 0))
  }
  return out
}

/** The provider's invoice for a received PO: good quantities × PO price, due after the provider's pay days. */
export function buildPurchaseInvoice(po, receipts, { number, at, payDays = 30, vatRatePct = 15 }) {
  const good = goodQtyByProduct(receipts)
  const lines = (po.lines ?? []).map((l) => ({ productId: l.productId, qty: good.get(l.productId) ?? 0, priceHalalas: l.priceHalalas })).filter((l) => l.qty > 0)
  return {
    id: number, number, kind: 'purchase', orderRef: { type: 'purchaseOrder', id: po.id }, issuedAt: at, dueAt: addDaysIso(at, payDays),
    status: 'awaiting-payment', counterpartyId: po.providerId, branchId: po.branchId ?? null, lines, ...invoiceTotalsOf(lines, { vatRatePct }),
  }
}

/** Next invoice number in the provider's own series (e.g. WH-INV-20931 → WH-INV-20932); a new provider starts at INV-1001. */
export function nextProviderInvoiceNo(invoices = [], providerId, providerCode = 'PRV') {
  const mine = invoices.filter((i) => i.kind === 'purchase' && i.counterpartyId === providerId).map((i) => String(i.number ?? i.id))
  let best = null
  for (const n of mine) {
    const m = n.match(/^(.*?)(\d+)$/)
    if (m && (!best || Number(m[2]) > best.n)) best = { prefix: m[1], n: Number(m[2]), width: m[2].length }
  }
  const taken = new Set(invoices.map((i) => i.id))
  let next = best ? `${best.prefix}${String(best.n + 1).padStart(best.width, '0')}` : `${providerCode}-INV-1001`
  while (taken.has(next)) {
    const m = next.match(/^(.*?)(\d+)$/)
    next = `${m[1]}${String(Number(m[2]) + 1).padStart(m[2].length, '0')}`
  }
  return next
}
