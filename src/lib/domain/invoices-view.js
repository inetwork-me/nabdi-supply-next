/**
 * Invoices & payments view helpers (WAVE5_SCREEN_MAP §2). Pure: no IO, no React, client- and server-safe.
 * Statuses come from domain/invoices.js (decision 53); this file only shapes rows, filters and form defaults.
 * Money in halalas; dates ISO; "today" is always settings.today (never new Date()).
 */
/** Tabs are routes (map §2.0). */
export const INVOICE_TABS = [
  { key: 'sales', href: '/invoices' },
  { key: 'purchases', href: '/invoices/purchases' },
  { key: 'payments', href: '/invoices/payments' },
]

/** Figma: «عرض 1 إلى 4 من 38 فاتورة» at both widths. */
export const PAGE_SIZE = 4
export const PERIODS = ['d30', 'd90', 'year', 'all']
export const DEFAULT_PERIOD = 'd90'
export const SALES_STATUSES = ['due', 'notSent', 'partlyPaid', 'overdue', 'paid']
export const PURCHASE_STATUSES = ['awaiting', 'dueSoon', 'overdue', 'transferring', 'paid']
export const DIRECTIONS = ['in', 'out']

/** Badge variant per display status (Soft; notSent is the Outline badge). */
export const STATUS_TONE = {
  paid: 'success', overdue: 'destructive', partlyPaid: 'warning', notSent: 'outline', due: 'info',
  transferring: 'info', dueSoon: 'warning', awaiting: 'secondary',
}

/** Period message key (`filters.period.*`): 90 is designed, the rest are proposals. */
export const periodKey = (p) => (p === 'd90' ? 'd90' : `${p}_proposed`)

/** Calendar day in Riyadh of an ISO datetime (dates pass through). */
export function riyadhDay(iso) {
  if (!iso) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  return new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(0, 10)
}

export const inWindow = (iso, w) => {
  if (!w) return true
  const d = riyadhDay(iso)
  return !!d && d >= w.from && d <= w.to
}

const norm = (s) => String(s ?? '').toLowerCase().trim()
const textOf = (v) => (v == null ? '' : typeof v === 'string' ? v : `${v.ar ?? ''} ${v.en ?? ''}`)

/** Invoice rows (sales / purchases): q (id, provider number, order id, party name AR/EN), branch, status, window by issuedAt. */
export function filterInvoiceRows(rows, { q = '', branch = 'all', status = 'all', window = null } = {}) {
  const needle = norm(q)
  return rows
    .filter((r) => branch === 'all' || r.branchId === branch)
    .filter((r) => status === 'all' || r.display.key === status)
    .filter((r) => inWindow(r.issuedAt, window))
    .filter((r) => !needle || [r.id, r.number, r.orderId, textOf(r.partyName)].some((s) => norm(s).includes(needle)))
    .sort((a, b) => String(b.issuedAt).localeCompare(String(a.issuedAt)) || String(b.id).localeCompare(String(a.id)))
}

/** Payment rows: q (payment id, ref, invoice id, party), branch (the invoice's), direction, window by `at`. */
export function filterPaymentRows(rows, { q = '', branch = 'all', status = 'all', window = null } = {}) {
  const needle = norm(q)
  return rows
    .filter((r) => branch === 'all' || r.branchId === branch)
    .filter((r) => status === 'all' || r.direction === status)
    .filter((r) => inWindow(r.at, window))
    .filter((r) => !needle || [r.id, r.ref, r.invoiceId, r.invoiceNumber, textOf(r.partyName)].some((s) => norm(s).includes(needle)))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)) || String(b.id).localeCompare(String(a.id)))
}

/** The invoice's first line for the Order cell: { productId, qty, more } (more = other lines). */
export function lineSummary(inv) {
  const lines = inv?.lines ?? []
  if (!lines.length) return null
  return { productId: lines[0].productId, qty: lines[0].qty, more: lines.length - 1 }
}

/** 'net-30' → 30; anything else (cash, null) → null. */
export function termsDays(paymentTerms) {
  const m = String(paymentTerms ?? '').match(/^net-(\d+)$/)
  return m ? Number(m[1]) : null
}

/**
 * Record dialog default (lead decision): the oldest overdue invoice (earliest due date), else the nearest due.
 * options: [{ id, dueAt, balance }] (balance > 0).
 */
export function defaultRecordInvoice(options = [], today) {
  const open = options.filter((o) => o.balance > 0)
  if (!open.length) return null
  const byDue = [...open].sort((a, b) => String(a.dueAt).localeCompare(String(b.dueAt)) || String(a.id).localeCompare(String(b.id)))
  const late = byDue.find((o) => riyadhDay(o.dueAt) < today)
  return (late ?? byDue.find((o) => riyadhDay(o.dueAt) >= today) ?? byDue[0]).id
}

/**
 * Amount text → integer halalas, or null when not a positive amount with ≤ 2 decimals.
 * Accepts "846.40", "1,234.5", "1234". Latin digits only (the field is Latin by rule).
 */
export function parseAmount(text) {
  const s = String(text ?? '').replace(/,/g, '').trim()
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  const [whole, frac = ''] = s.split('.')
  const h = Number(whole) * 100 + Number(frac.padEnd(2, '0'))
  return Number.isSafeInteger(h) && h > 0 ? h : null
}

/** Halalas → "846.40" for an amount field (no grouping: the user edits it). */
export const amountText = (halalas) => (halalas == null ? '' : (halalas / 100).toFixed(2))

/** Payment date rules for money in (decision 55): not after today, not before the invoice. Returns an error key or null. */
export function recordDateError(date, { today, issuedAt }) {
  if (!date) return 'invalidBody'
  if (date > today) return 'dateInFuture'
  if (issuedAt && date < riyadhDay(issuedAt)) return 'dateBeforeInvoice'
  return null
}

/** Amount rules (Record / Pay): > 0 and ≤ balance. Returns an error key or null. */
export function amountError(halalas, balance) {
  if (halalas == null) return 'amountInvalid'
  if (halalas > balance) return 'amountTooHigh'
  return null
}

/**
 * Send sheet default channels: those used last time for this party (latest sent invoice), else WhatsApp + Email
 * (Figma). Only channels with an address are pre-checked; print stays off by default.
 */
export function defaultChannels(lastSentVia, contact = {}) {
  const used = lastSentVia && ['whatsapp', 'sms', 'email'].filter((k) => lastSentVia[k])
  const pick = used?.length ? used : ['whatsapp', 'email']
  return {
    whatsapp: pick.includes('whatsapp') && !!contact.whatsapp,
    sms: pick.includes('sms') && !!contact.sms,
    email: pick.includes('email') && !!contact.email,
    print: !!lastSentVia?.printed && !used?.length,
  }
}

/** "Where it was sent" lines: whatsapp / email / sms always (Figma), printed only when printed (proposal). */
export function sentLines(sentVia = {}) {
  const v = sentVia ?? {}
  const line = (key) => {
    const x = v[key]
    if (!x) return { key, state: 'notSent', at: null }
    if (x.openedAt) return { key, state: 'opened', at: x.openedAt }
    return { key, state: 'sent', at: x.at ?? null }
  }
  const out = [line('whatsapp'), line('email'), line('sms')]
  if (v.printed) out.push({ key: 'print', state: 'printed', at: null })
  return out
}

/** Payment display for the Payments tab: in · out · pending out (Info «قيد التحويل»). */
export function paymentDisplay(p) {
  if (p.direction === 'in') return { key: 'in', tone: 'success' }
  if ((p.status ?? 'settled') === 'pending') return { key: 'transferring', tone: 'info' }
  return { key: 'out', tone: 'secondary' }
}

/** Method message key (`methods.*`). */
export const methodKey = (m) => ({ 'bank-transfer': 'bankTransfer', mada: 'mada', cash: 'cash_proposed' })[m] ?? 'bankTransfer'

/** Days from today to the due date for the Payment status subtitle (≥ 0) or null when late. */
export function daysLeft(dueAt, today) {
  if (!dueAt) return null
  return Math.round((Date.parse(riyadhDay(dueAt)) - Date.parse(today)) / 86400000)
}

