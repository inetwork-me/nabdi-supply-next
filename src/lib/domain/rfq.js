/**
 * RFQ module logic (pure; client- and server-safe). WAVE3_SCREEN_MAP §2.
 * Money in integer halalas. `today` is always passed in (settings.today), never read from the clock.
 */
import { addDays, parseISO } from '@/lib/dates'
import { matches } from '@/lib/domain/stock-views'
import { daysToExpiry, isExpired, availableQty, sortFefo } from '@/lib/domain/fefo'

export const PAGE_SIZE = 8
export const MINE_STATUSES = ['draft', 'sent', 'offers-in', 'awarded', 'closed']
export const INCOMING_STATUSES = ['awaiting', 'submitted', 'ended']
export const PERIODS = ['d30', 'd90', 'all']
export const DEFAULT_PERIOD = 'd90'
export const SHELF_LIFE_OPTIONS = [null, 3, 6, 9, 12, 18, 24]
export const DELIVERY_DAYS = [1, 2, 3, 5, 7]
/** Data value → message key under options.paymentTerms. */
export const PAYMENT_TERMS = [
  { value: 'cod', key: 'cash' },
  { value: 'net-30', key: 'net30' },
  { value: 'net-60', key: 'net60' },
  { value: 'net-90', key: 'net90' },
]
export const PAYMENT_VALUES = PAYMENT_TERMS.map((p) => p.value)

/** Data status → message key («offers-in» → offersIn). */
export const statusKey = (s) => (s === 'offers-in' ? 'offersIn' : s)
/** RFQ stepper index: draft 0 … closed 4. */
export const stepIndex = (s) => Math.max(0, MINE_STATUSES.indexOf(s))

export const isInt = (v) => typeof v === 'number' && Number.isInteger(v)
export const isQty = (v) => isInt(v) && v >= 1 && v <= 1_000_000
export const isPrice = (v) => isInt(v) && v > 0 && v <= 100_000_000
const isIsoDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parseISO(v).getTime())

/** Whole days from today to an ISO date (negative when past). */
export function daysFrom(today, iso) {
  if (!iso) return null
  return Math.round((parseISO(String(iso).slice(0, 10)) - parseISO(today)) / 86400000)
}

/** Add whole months to an ISO date (day clamped to the month end). */
export function addMonths(iso, months) {
  const d = parseISO(iso)
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth() + months
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  const out = new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last)))
  return out.toISOString().slice(0, 10)
}

/** Σ qty × price over lines [{ qty, priceHalalas }]. */
export const linesNet = (lines = []) => lines.reduce((s, l) => s + (l.qty ?? 0) * (l.priceHalalas ?? 0), 0)

/**
 * Estimated value of an RFQ: Σ qty × target price; a line without a target uses the fallback price
 * (last PO price) when given, else it is left out (map §2.4 Estimate).
 */
export function estimate(lines = [], fallback = {}) {
  return lines.reduce((s, l) => {
    const p = l.targetPriceHalalas ?? fallback[l.productId] ?? null
    return p && l.qty ? s + l.qty * p : s
  }, 0)
}

/** Period start (inclusive) for the period filter, or null for all. */
export function periodFrom(today, period) {
  if (period === 'd30') return addDays(today, -30)
  if (period === 'd90' || !PERIODS.includes(period)) return addDays(today, -90)
  return null
}

/** Date used by the period filter: sent date, else the last edit / creation. */
export const rfqDate = (r) => String(r.sentAt ?? r.editedAt ?? r.createdAt ?? r.closesAt ?? '').slice(0, 10)

/** Search texts of an RFQ: id, title (both languages), product names, codes and aliases. */
export function searchTexts(r, productsById = {}) {
  const both = (t) => (t == null ? [] : typeof t === 'string' ? [t] : [t.ar, t.en].filter(Boolean))
  return [
    r.id,
    ...both(r.title),
    ...(r.lines ?? []).flatMap((l) => {
      const p = productsById[l.productId]
      return p ? [...both(p.name), p.code, ...(p.aliases ?? [])] : []
    }),
  ]
}

/**
 * My RFQs filter + default sort (map §2.1): open/sent by closesAt ↑, then drafts by edit ↓, then awarded/closed by date ↓.
 */
export function filterMine(rows, { q = '', branch = 'all', period = DEFAULT_PERIOD, status = 'all', today, productsById = {} } = {}) {
  const from = periodFrom(today, period)
  const group = (r) => (r.status === 'offers-in' || r.status === 'sent' ? 0 : r.status === 'draft' ? 1 : 2)
  return rows
    .filter((r) => r.direction === 'mine')
    .filter((r) => branch === 'all' || r.branchId === branch)
    .filter((r) => status === 'all' || r.status === status)
    .filter((r) => !from || !rfqDate(r) || rfqDate(r) >= from)
    .filter((r) => matches(q, searchTexts(r, productsById)))
    .sort((a, b) => {
      const g = group(a) - group(b)
      if (g) return g
      if (group(a) === 0) return String(a.closesAt).localeCompare(String(b.closesAt)) || a.id.localeCompare(b.id)
      if (group(a) === 1) return String(b.editedAt ?? b.createdAt ?? '').localeCompare(String(a.editedAt ?? a.createdAt ?? ''))
      return String(b.closesAt ?? '').localeCompare(String(a.closesAt ?? '')) || b.id.localeCompare(a.id)
    })
}

/** One rule for "open" (My RFQs KPI, Dashboard): sent or offers-in and the offer window not past. */
export const isRfqOpen = (r, today) =>
  (r?.status === 'sent' || r?.status === 'offers-in') && !!r.closesAt && (!today || String(r.closesAt).slice(0, 10) >= today)

/** One rule for "awaiting my offer" (Incoming, sidebar badge): open, awaiting me and the deadline not past. */
export const isIncomingOpen = (r, today) =>
  r?.direction !== 'mine' && r?.status === 'open' && (r.myStatus ?? 'awaiting') === 'awaiting' &&
  (!today || !r.closesAt || String(r.closesAt).slice(0, 10) >= today)

/**
 * Incoming status group for the filter / badge: awaiting · submitted · ended (won / lost / closed, or the deadline
 * passed without my offer).
 */
export function incomingGroup(r, today) {
  if (r.status === 'closed' || r.myStatus === 'won' || r.myStatus === 'lost') return 'ended'
  if (r.myStatus === 'submitted') return 'submitted'
  return today && !isIncomingOpen(r, today) ? 'ended' : 'awaiting'
}

export function filterIncoming(rows, { q = '', branch = 'all', period = DEFAULT_PERIOD, status = 'all', today, productsById = {}, buyersById = {} } = {}) {
  const from = periodFrom(today, period)
  const rank = { awaiting: 0, submitted: 1, ended: 2 }
  return rows
    .filter((r) => r.direction === 'incoming')
    .filter((r) => branch === 'all' || (r.coverBranches ?? []).includes(branch))
    .filter((r) => status === 'all' || incomingGroup(r, today) === status)
    .filter((r) => !from || !rfqDate(r) || rfqDate(r) >= from)
    .filter((r) => matches(q, [...searchTexts(r, productsById), ...Object.values(buyersById[r.buyerProviderId]?.name ?? {})]))
    .sort((a, b) => {
      const g = rank[incomingGroup(a, today)] - rank[incomingGroup(b, today)]
      if (g) return g
      const c = String(a.closesAt).localeCompare(String(b.closesAt))
      return incomingGroup(a, today) === 'ended' ? -c : c
    })
}

/**
 * Live batches that may fill an RFQ line, FEFO order: not written off / sold out, not expired, free qty > 0,
 * expiry ≥ today + min shelf life months (no expiry passes). Optional branchId.
 */
export function eligibleBatches(batches, line, { today, branchId } = {}) {
  const minExpiry = line.minShelfLifeMonths ? addMonths(today, line.minShelfLifeMonths) : today
  return sortFefo(
    batches.filter(
      (b) =>
        b.productId === line.productId &&
        b.status !== 'written-off' &&
        b.status !== 'sold-out' &&
        !isExpired(b, today) &&
        availableQty(b) > 0 &&
        (!b.expiry || String(b.expiry).slice(0, 10) >= minExpiry) &&
        (!branchId || b.branchId === branchId),
    ),
  )
}

/**
 * "You can supply" (map §2.2): a line is coverable when the free qty of its eligible batches ≥ line qty.
 * Returns { have, total, missing: [productId…], coverBranches: [branchId…] (branches that alone cover ≥ 1 line) }.
 */
export function canSupply(rfq, batches, { today, branchIds = [] } = {}) {
  const lines = rfq.lines ?? []
  const free = (bs) => bs.reduce((s, b) => s + availableQty(b), 0)
  const missing = []
  let have = 0
  for (const l of lines) {
    if (free(eligibleBatches(batches, l, { today })) >= l.qty) have += 1
    else missing.push(l.productId)
  }
  const coverBranches = branchIds.filter((br) => lines.some((l) => free(eligibleBatches(batches, l, { today, branchId: br })) >= l.qty))
  return { have, total: lines.length, missing, coverBranches }
}

/** Mean of numbers (null when empty). */
export const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

/**
 * Validate the New RFQ form for Send (map §2.6 C). Returns { ok, errors: { field: code }, lines: { i: { field: code } } }.
 * form = { lines:[{productId, qty, targetPriceHalalas, minShelfLifeMonths}], branchId, deliverBy, closesAt, paymentTerms,
 *          scope, invitedProviderIds }. `mode: 'draft'` only checks what a draft needs.
 */
export function validateRfqForm(form, { today, mode = 'send', productIds, branchIds, providerIds } = {}) {
  const errors = {}
  const lineErrors = {}
  const lines = Array.isArray(form?.lines) ? form.lines : []
  const seen = new Set()
  lines.forEach((l, i) => {
    const e = {}
    if (!l?.productId) {
      if (mode === 'send') e.productId = 'productRequired'
    } else if (productIds && !productIds.includes(l.productId)) e.productId = 'productRequired'
    else if (seen.has(l.productId)) e.productId = 'duplicateProduct'
    if (l?.productId) seen.add(l.productId)
    if (l?.qty != null || mode === 'send') if (!isQty(l?.qty)) e.qty = 'qtyInvalid'
    if (l?.targetPriceHalalas != null && !isPrice(l.targetPriceHalalas)) e.targetPriceHalalas = 'priceInvalid'
    if (l?.minShelfLifeMonths != null && !SHELF_LIFE_OPTIONS.includes(l.minShelfLifeMonths)) e.minShelfLifeMonths = 'invalidBody'
    if (Object.keys(e).length) lineErrors[i] = e
  })
  if (!lines.some((l) => l?.productId)) errors.lines = 'linesRequired'
  if (form?.branchId && branchIds && !branchIds.includes(form.branchId)) errors.branchId = 'branchNotFound'
  if (form?.paymentTerms && !PAYMENT_VALUES.includes(form.paymentTerms)) errors.paymentTerms = 'invalidBody'
  if (form?.scope && !['market', 'selected'].includes(form.scope)) errors.scope = 'invalidBody'
  for (const k of ['deliverBy', 'closesAt']) if (form?.[k] != null && !isIsoDate(form[k])) errors[k] = 'invalidBody'
  if (mode === 'send') {
    if (!form?.branchId) errors.branchId = 'branchNotFound'
    if (!form?.deliverBy) errors.deliverBy = 'deliverByRequired'
    else if (!errors.deliverBy && form.deliverBy <= today) errors.deliverBy = 'deliverByPast'
    if (!form?.closesAt) errors.closesAt = 'closesRequired'
    else if (!errors.closesAt && form.closesAt < today) errors.closesAt = 'closesInPast'
    else if (!errors.closesAt && form.deliverBy && form.closesAt >= form.deliverBy) errors.closesAt = 'closesAfterDelivery'
    if (form?.scope === 'selected') {
      const ids = Array.isArray(form.invitedProviderIds) ? form.invitedProviderIds : []
      if (!ids.length || (providerIds && ids.some((id) => !providerIds.includes(id)))) errors.invitedProviderIds = 'chooseProviders'
    }
  }
  return { ok: !Object.keys(errors).length && !Object.keys(lineErrors).length, errors, lines: lineErrors }
}

/**
 * Validate one offer (Submit offer sheet, map §2.7 d). offer = { lines:[{productId, qty, priceHalalas, batchId}], deliveryDays, validUntil }.
 * batchesById: live batch records. Returns { ok, errors, lines }.
 */
export function validateOffer(rfq, offer, { today, batchesById = {} } = {}) {
  const errors = {}
  const lineErrors = {}
  const lines = Array.isArray(offer?.lines) ? offer.lines : []
  if (!lines.length) errors.lines = 'noLinesToOffer'
  const seen = new Set()
  lines.forEach((l, i) => {
    const e = {}
    const req = (rfq.lines ?? []).find((x) => x.productId === l?.productId)
    if (!req || seen.has(l.productId)) e.productId = 'invalidBody'
    else seen.add(l.productId)
    const b = batchesById[l?.batchId]
    if (!b || b.productId !== l?.productId || b.status === 'written-off' || isExpired(b, today)) e.batchId = 'batchRequired'
    else if (req?.minShelfLifeMonths && b.expiry && String(b.expiry).slice(0, 10) < addMonths(today, req.minShelfLifeMonths)) e.batchId = 'batchShelfLife'
    if (!isQty(l?.qty)) e.qty = 'qtyInvalid'
    else if (req && l.qty > req.qty) e.qty = 'qtyOverRequested'
    else if (b && l.qty > availableQty(b)) e.qty = 'qtyOverStock'
    if (!isPrice(l?.priceHalalas)) e.priceHalalas = 'priceInvalid'
    if (Object.keys(e).length) lineErrors[i] = e
  })
  if (!DELIVERY_DAYS.includes(offer?.deliveryDays)) errors.deliveryDays = 'invalidBody'
  if (!isIsoDate(offer?.validUntil ?? '')) errors.validUntil = 'validUntilPast'
  else if (offer.validUntil < today) errors.validUntil = 'validUntilPast'
  return { ok: !Object.keys(errors).length && !Object.keys(lineErrors).length, errors, lines: lineErrors }
}

/** Days until a batch expires (re-export for the sheet captions). */
export { daysToExpiry }

/** Draft title: first product name + «+{n}» for the rest (map §2.6 B proposal). */
export function draftTitle(lines, productsById) {
  const names = lines.map((l) => productsById[l.productId]?.name).filter(Boolean)
  if (!names.length) return null
  const first = names[0]
  const more = names.length - 1
  const short = (s) => String(s).replace(/\s*\([^)]*\)\s*$/, '')
  return { ar: `${short(first.ar)}${more ? ` +${more}` : ''}`, en: `${short(first.en)}${more ? ` +${more}` : ''}` }
}
