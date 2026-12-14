import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { businessNow, allocateDocNoLocked } from './procurement'
import { isRealIsoDate } from './stock-actions'
import { sendToPartyLocked } from './outbound'
import { assertBranchAccess } from './access'
import { picksOf } from '@/lib/domain/sales-orders'
import {
  buildSalesInvoice, buildPurchaseInvoice, nextProviderInvoiceNo, invoiceBalance, storedStatusFor, paymentStatus, termsDaysOf,
} from '@/lib/domain/invoices'

/**
 * Shared invoice and payment writes (Invoices, Sales orders, Receiving, Providers). Lead-owned. Every `…Locked`
 * function runs inside withStoreLock (all-or-nothing). Decisions 53–55: display status is derived (domain/invoices.js);
 * stored `status` is kept in step after every write. Money in halalas; ids INV-/PAY- from the collections.
 * Credit (Wave 4 Q14, Q18): a purchase invoice on net terms takes org.creditAvailableHalalas and remembers it in
 * invoice.creditTakenHalalas; a settled payment out gives back at most what that invoice took (seed invoices took none).
 * Prepaid market POs (card / bank, Wave 4 Q11) get their invoice already paid: a settled payment out, no credit.
 */

export const PAYMENT_METHODS_IN = ['bank-transfer', 'mada', 'cash']
export const PAYMENT_METHODS_OUT = ['bank-transfer', 'mada']
const MAX_AMOUNT = 100_000_000
const isAmount = (v) => Number.isInteger(v) && v > 0 && v <= MAX_AMOUNT
const onTerms = (po) => String(po?.paymentTerms ?? '').startsWith('net')
const PREPAID = { card: 'mada', bank: 'bank-transfer' }

async function loadInvoice(id, userId) {
  if (typeof id !== 'string' || !id) throw new ActionError('invoiceNotFound', 404)
  const inv = (await readCollection('invoices')).find((i) => i.id === id)
  if (!inv) throw new ActionError('invoiceNotFound', 404)
  if (inv.branchId) await assertBranchAccess(userId, inv.branchId)
  return inv
}

async function adjustCredit(delta) {
  if (!delta) return
  await updateCollection('org', (o) => ({ ...o, creditAvailableHalalas: (o.creditAvailableHalalas ?? 0) + delta }))
}

/** Re-store invoice.status from its payments (decision 53) and return the updated row. */
async function syncStatus(invoiceId) {
  const payments = await readCollection('payments')
  let updated
  await updateCollection('invoices', (rows) => rows.map((i) => (i.id !== invoiceId ? i : (updated = { ...i, status: storedStatusFor(i, payments) }))))
  return updated
}

/**
 * The sales tax invoice of a delivered SO (decision 54). Called inside deliverSoLocked. Idempotent: an SO that already
 * has an invoice returns it. ZATCA reporting is mocked (zatcaReportedAt = now).
 */
export async function issueSalesInvoiceLocked(soId, { at } = {}) {
  const now = at ?? (await businessNow()).at
  const so = (await readCollection('salesOrders')).find((s) => s.id === soId)
  if (!so) throw new ActionError('soNotFound', 404)
  if (so.invoiceId) return { invoice: (await readCollection('invoices')).find((i) => i.id === so.invoiceId) ?? null }
  const [org, today] = [await readCollection('org'), (await businessNow()).today]
  const id = await allocateDocNoLocked('invoices', 'INV', { today })
  const invoice = buildSalesInvoice({ ...so, deliveredAt: so.deliveredAt ?? now }, {
    id, at: now, termsDays: termsDaysOf(so.paymentTerms, org.paymentMethods?.termsDays ?? 30),
    pricesIncludeVat: so.pricesIncludeVat ?? org.paymentMethods?.pricesIncludeVat ?? false, vatRatePct: org.vatRatePct ?? 15, picksOf,
  })
  await updateCollection('invoices', (rows) => [...rows, invoice])
  await updateCollection('salesOrders', (rows) => rows.map((s) => (s.id === soId ? { ...s, invoiceId: id } : s)))
  const next = Number(id.slice(-4)) + 1
  await updateCollection('org', (o) => ({ ...o, nextInvoiceNo: String(next).padStart(4, '0') }))
  return { invoice }
}

/**
 * The provider's invoice for a received PO (decision 54): good quantities × PO price, numbered in the provider's own
 * series (mocked), due after the provider's pay days. Called from confirmReceipt when the PO has none. Idempotent.
 */
export async function recordPurchaseInvoiceLocked(poId, { at } = {}) {
  const now = at ?? (await businessNow()).at
  const [pos, receipts, invoices, providers, org] = await Promise.all([
    readCollection('purchaseOrders'), readCollection('receipts'), readCollection('invoices'), readCollection('providers'), readCollection('org'),
  ])
  const po = pos.find((p) => p.id === poId)
  if (!po) throw new ActionError('poNotFound', 404)
  if (po.invoiceId) return { invoice: invoices.find((i) => i.id === po.invoiceId) ?? null }
  const mine = receipts.filter((r) => r.poId === poId && r.status !== 'draft')
  if (!mine.length) throw new ActionError('poNotDelivered', 409)
  const provider = providers.find((p) => p.id === po.providerId)
  const code = String(po.providerId).replace(/^prv-/, '').split('-').map((w) => w[0]).join('').toUpperCase().slice(0, 3) || 'PRV'
  const number = nextProviderInvoiceNo(invoices, po.providerId, code)
  const built = buildPurchaseInvoice(po, mine, { number, at: now, payDays: provider?.payDays ?? 30, vatRatePct: org.vatRatePct ?? 15 })
  if (!built.lines.length) return { invoice: null }
  const invoice = { ...built, creditTakenHalalas: onTerms(po) ? built.total : 0 }
  await updateCollection('invoices', (rows) => [...rows, invoice])
  await updateCollection('purchaseOrders', (rows) => rows.map((p) => (p.id === poId ? { ...p, invoiceId: number } : p)))
  await updateCollection('receipts', (rows) => rows.map((r) => (r.poId === poId && r.status !== 'draft' ? { ...r, invoiceId: number } : r)))
  if (invoice.creditTakenHalalas) await adjustCredit(-invoice.creditTakenHalalas)
  if (PREPAID[po.paymentTerms]) {
    // paid at checkout (card) / before dispatch (bank): the invoice arrives already settled
    const { today } = await businessNow()
    const id = await allocateDocNoLocked('payments', 'PAY', { today })
    await updateCollection('payments', (rows) => [...rows, {
      id, invoiceId: number, direction: 'out', method: PREPAID[po.paymentTerms], at: po.createdAt ?? now, ref: null, amount: invoice.total,
      status: 'settled', byUserId: po.createdBy ?? null, note: null, prepaid: true,
    }])
    return { invoice: await syncStatus(number) }
  }
  return { invoice }
}

/**
 * Send (or remind about) a sales invoice on the chosen channels (never app-only). Channels with no address are
 * skipped; nothing sent at all → 409 'notSent'. sentVia merges per channel (older openedAt kept).
 */
export async function sendInvoiceLocked(invoiceId, { channels, message = null, reminder = false, userId } = {}) {
  const { at } = await businessNow()
  const inv = await loadInvoice(invoiceId, userId)
  if (inv.kind !== 'sales') throw new ActionError('notSalesInvoice')
  if (message != null && !(typeof message === 'string' && message.length <= 500)) throw new ActionError('invalidBody')
  const { balance } = invoiceBalance(inv, await readCollection('payments'))
  if (reminder && balance <= 0) throw new ActionError('alreadyPaid', 409)
  const { sentVia, skipped } = await sendToPartyLocked({
    partyId: inv.counterpartyId, channels, template: reminder ? 'invoice-reminder' : 'invoice',
    params: { id: inv.id, total: inv.total, due: inv.dueAt, message }, ref: { type: 'invoice', id: inv.id }, at, kind: 'general',
  })
  if (!sentVia.printed && !sentVia.whatsapp && !sentVia.sms && !sentVia.email) throw new ActionError('notSent', 409)
  const old = inv.sentVia ?? {}
  const merged = { whatsapp: old.whatsapp ?? null, sms: old.sms ?? null, email: old.email ?? null, printed: !!old.printed }
  for (const ch of ['whatsapp', 'sms', 'email']) if (sentVia[ch]) merged[ch] = { ...(old[ch] ?? {}), at }
  if (sentVia.printed) merged.printed = true
  let updated
  await updateCollection('invoices', (rows) => rows.map((i) => (i.id !== inv.id ? i : (updated = {
    ...i, sentVia: merged, ...(reminder ? { remindersSent: (i.remindersSent ?? 0) + 1, lastReminderAt: at } : {}),
  }))))
  await syncStatus(inv.id)
  return { invoice: { ...updated, status: storedStatusFor(updated, await readCollection('payments')) }, sentVia, skipped }
}

function checkDate(date, inv, today) {
  if (!isRealIsoDate(date)) throw new ActionError('invalidBody')
  if (date > today) throw new ActionError('dateInFuture')
  if (date < String(inv.issuedAt).slice(0, 10)) throw new ActionError('dateBeforeInvoice')
}

/** Money in for a sales invoice (Record payment dialog). Partial payments allowed; full → paid. */
export async function recordPaymentLocked({ invoiceId, amountHalalas, date, method, ref = null, note = null, userId }) {
  const { at, today } = await businessNow()
  await settlePendingTransfersLocked()
  const inv = await loadInvoice(invoiceId, userId)
  if (inv.kind !== 'sales') throw new ActionError('notSalesInvoice')
  const { balance } = invoiceBalance(inv, await readCollection('payments'))
  if (balance <= 0) throw new ActionError('alreadyPaid', 409)
  if (!isAmount(amountHalalas)) throw new ActionError('amountInvalid')
  if (amountHalalas > balance) throw new ActionError('amountTooHigh')
  if (!PAYMENT_METHODS_IN.includes(method)) throw new ActionError('methodInvalid')
  const day = date ?? today
  checkDate(day, inv, today)
  if (ref != null && !(typeof ref === 'string' && ref.trim().length <= 40)) throw new ActionError('invalidBody')
  if (note != null && !(typeof note === 'string' && note.length <= 500)) throw new ActionError('invalidBody')
  const id = await allocateDocNoLocked('payments', 'PAY', { today })
  const payment = {
    id, invoiceId: inv.id, direction: 'in', method, at: day === today ? at : `${day}T12:00:00+03:00`, ref: ref?.trim() || null,
    amount: amountHalalas, status: 'settled', byUserId: userId ?? null, note: note || null,
  }
  await updateCollection('payments', (rows) => [...rows, payment])
  const invoice = await syncStatus(inv.id)
  await notify({ kind: 'payment-received', type: 'payments', ref: { type: 'invoice', id: inv.id }, at, params: { providerId: inv.counterpartyId, branchId: inv.branchId ?? null, amountHalalas, paymentId: id } })
  return { payment, invoice, balanceHalalas: balance - amountHalalas }
}

/**
 * Money out for a purchase invoice (Pay sheet). A bank transfer stays 'pending' until the provider confirms
 * (confirmPaymentOutLocked); mada settles at once (decision 55). The provider is told by WhatsApp + email.
 * One pending payment at a time (409 'paymentPending').
 */
export async function payPurchaseInvoiceLocked({ invoiceId, amountHalalas, method, date = null, fromAccount = null, userId }) {
  const { at, today } = await businessNow()
  await settlePendingTransfersLocked()
  const inv = await loadInvoice(invoiceId, userId)
  if (inv.kind !== 'purchase') throw new ActionError('notPurchaseInvoice')
  const payments = await readCollection('payments')
  const { balance, pending } = invoiceBalance(inv, payments, { today })
  if (balance <= 0) throw new ActionError('alreadyPaid', 409)
  if (pending > 0) throw new ActionError('paymentPending', 409)
  if (!isAmount(amountHalalas)) throw new ActionError('amountInvalid')
  if (amountHalalas > balance) throw new ActionError('amountTooHigh')
  if (!PAYMENT_METHODS_OUT.includes(method)) throw new ActionError('methodInvalid')
  if (date != null && date !== today) throw new ActionError('dateNotToday')
  if (fromAccount != null && typeof fromAccount !== 'string') throw new ActionError('invalidBody')
  const id = await allocateDocNoLocked('payments', 'PAY', { today })
  const status = method === 'mada' ? 'settled' : 'pending'
  const payment = {
    id, invoiceId: inv.id, direction: 'out', method, at, ref: `TRX-${id.slice(-4)}${today.replaceAll('-', '').slice(2)}`, amount: amountHalalas,
    status, byUserId: userId ?? null, note: null, fromAccount: method === 'mada' ? null : fromAccount,
  }
  await updateCollection('payments', (rows) => [...rows, payment])
  const notice = await sendToPartyLocked({
    partyId: inv.counterpartyId, channels: ['whatsapp', 'email'], template: 'payment-sent',
    params: { invoice: inv.number ?? inv.id, amount: amountHalalas, ref: payment.ref }, ref: { type: 'payment', id }, at, kind: 'general',
  })
  await updateCollection('payments', (rows) => rows.map((p) => (p.id === id ? { ...p, sentVia: notice.sentVia } : p)))
  if (status === 'settled') await giveBackCredit(inv.id, amountHalalas)
  const invoice = await syncStatus(inv.id)
  return { payment: { ...payment, sentVia: notice.sentVia }, invoice }
}

/** Give back credit for a settled payment out: at most what the invoice still holds (creditTakenHalalas). */
async function giveBackCredit(invoiceId, amount) {
  const inv = (await readCollection('invoices')).find((i) => i.id === invoiceId)
  const back = Math.min(amount, inv?.creditTakenHalalas ?? 0)
  if (back <= 0) return
  await updateCollection('invoices', (rows) => rows.map((i) => (i.id === invoiceId ? { ...i, creditTakenHalalas: i.creditTakenHalalas - back } : i)))
  await adjustCredit(back)
}

async function notify({ kind, type, ref, at, params }) {
  const rows = await readCollection('notifications')
  const n = rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, '')) || 0), 0) + 1
  await updateCollection('notifications', (all) => [...all, { id: `ntf-${String(n).padStart(3, '0')}`, at, type, kind, ref, params, read: false }])
}

/**
 * Write down transfers out whose next business day has come (decision 55): pending → settled, credit back, invoice
 * status re-stored. Runs at the start of payment writes (reads already treat them as settled via paymentStatus).
 */
export async function settlePendingTransfersLocked() {
  const { today, at } = await businessNow()
  const due = (await readCollection('payments')).filter((p) => p.direction === 'out' && p.status === 'pending' && paymentStatus(p, today) === 'settled')
  for (const p of due) {
    await updateCollection('payments', (rows) => rows.map((x) => (x.id === p.id ? { ...x, status: 'settled', confirmedAt: at, confirmedBy: 'bank' } : x)))
    await giveBackCredit(p.invoiceId, p.amount)
    await syncStatus(p.invoiceId)
  }
  return { settled: due.map((p) => p.id) }
}

/** Mock of the provider confirming a transfer: pending → settled; the invoice closes when nothing is left. */
export async function confirmPaymentOutLocked(paymentId, { userId } = {}) {
  const { at } = await businessNow()
  const p = (await readCollection('payments')).find((x) => x.id === paymentId)
  if (!p) throw new ActionError('paymentNotFound', 404)
  if (p.direction !== 'out' || paymentStatus(p) !== 'pending') throw new ActionError('paymentTransition', 409)
  const inv = await loadInvoice(p.invoiceId, userId)
  await updateCollection('payments', (rows) => rows.map((x) => (x.id === paymentId ? { ...x, status: 'settled', confirmedAt: at } : x)))
  await giveBackCredit(inv.id, p.amount)
  const invoice = await syncStatus(inv.id)
  await notify({ kind: 'payment-confirmed', type: 'payments', ref: { type: 'invoice', id: inv.id }, at, params: { providerId: inv.counterpartyId, branchId: inv.branchId ?? null, amountHalalas: p.amount, paymentId } })
  return { payment: { ...p, status: 'settled', confirmedAt: at }, invoice }
}
