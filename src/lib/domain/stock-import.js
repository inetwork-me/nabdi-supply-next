/**
 * Stock › Upload Excel (v1.3 gaps, brief §6). Pure rules shared by the import dialog's Check step (browser) and the
 * POST /api/actions/stock/import route (which validates again). The browser parses the file (.xlsx with
 * read-excel-file, .csv with parseCsv here), turns the sheet into rows with sheetToRows(), and sends only
 * { fileName, rows }. No file is ever uploaded or stored.
 *
 * Columns (template order, Figma 208:25149): code · batchNo · branch · qty · unitCost · sellingPrice · expiry. All seven
 * must exist as columns (matched by name in Arabic or English, ignoring case, spaces and «ـ»; extra columns ignored);
 * a row may leave sellingPrice and expiry empty.
 */
import { fromHijri, hijriMonthLength } from '@/lib/dates'

export const IMPORT_COLUMNS = ['code', 'batchNo', 'branch', 'qty', 'unitCost', 'sellingPrice', 'expiry']

/** Template header names per language (Figma columns note: «كود المنتج · رقم التشغيلة · …»). */
export const COLUMN_TITLES = {
  ar: { code: 'كود المنتج', batchNo: 'رقم التشغيلة', branch: 'الفرع', qty: 'الكمية', unitCost: 'تكلفة الوحدة', sellingPrice: 'سعر البيع', expiry: 'تاريخ الانتهاء' },
  en: { code: 'Product code', batchNo: 'Batch number', branch: 'Branch', qty: 'Quantity', unitCost: 'Unit cost', sellingPrice: 'Selling price', expiry: 'Expiry date' },
}

/** Other header spellings accepted on import (normalised with normHeader). */
const ALIASES = {
  code: ['code', 'productcode', 'sku', 'كود', 'الكود', 'رمزالمنتج'],
  batchNo: ['batch', 'batchno', 'batchnumber', 'lot', 'lotno', 'التشغيلة', 'رقمالتشغيله'],
  branch: ['branchname', 'branchid', 'فرع'],
  qty: ['qty', 'quantity', 'كمية'],
  unitCost: ['cost', 'unitcost', 'التكلفة', 'تكلفةالوحده'],
  sellingPrice: ['price', 'sellingprice', 'saleprice', 'سعرالبيع'],
  expiry: ['expiry', 'expirydate', 'expires', 'exp', 'الانتهاء', 'تاريخالانتهاء'],
}

/** Row reasons in the order they are checked (brief §6 · Row rules); each failing row gets the first one. */
export const IMPORT_REASONS = [
  'productNotFound',
  'branchNotFound',
  'batchNoInvalid',
  'batchExists',
  'qtyInvalid',
  'costInvalid',
  'priceInvalid',
  'priceBelowCost',
  'expiryUnclear',
  'expiryPast',
  'duplicateInFile',
]

const MAX_QTY = 1_000_000
const MAX_HALALAS = 100_000_000
const BATCH_NO = /^B-\d{2}(0[1-9]|1[0-2])-\d{4}$/

/** Arabic-Indic and Persian digits → Latin; Arabic decimal / thousands separators → "." / "". */
export function latinDigits(s) {
  return String(s ?? '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/٬/g, '')
}

/** Header key: lower-case, no spaces, no «ـ», no bidi marks or punctuation; alef / taa-marbuta / yaa forms folded. */
export function normHeader(s) {
  return latinDigits(s)
    .toLowerCase()
    .replace(/[‎‏‪-‮⁦-⁩﻿]/g, '')
    .replace(/ـ/g, '')
    .replace(/[\s._\-()/\\:#]+/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
}

const HEADER_INDEX = (() => {
  const m = new Map()
  for (const key of IMPORT_COLUMNS) {
    for (const n of [COLUMN_TITLES.ar[key], COLUMN_TITLES.en[key], ...ALIASES[key]]) m.set(normHeader(n), key)
  }
  return m
})()

/** Header row → { index: { key: column }, missing: [keys] }. The first column that matches a key wins. */
export function matchHeaders(headerRow = []) {
  const index = {}
  headerRow.forEach((cell, i) => {
    const key = HEADER_INDEX.get(normHeader(cell))
    if (key && index[key] == null) index[key] = i
  })
  return { index, missing: IMPORT_COLUMNS.filter((k) => index[k] == null) }
}

const isBlank = (v) => v == null || (typeof v === 'string' && v.trim() === '')

/** Date cell (read-excel-file gives UTC midnight Dates) → "YYYY-MM-DD". */
const dateCell = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`

/**
 * Sheet data (array of rows of cells, header first) → { rows, missing }. Rows: { row (sheet row number, header = 1),
 * code, batchNo, branch, qty, unitCost, sellingPrice, expiry } with Date cells turned into "YYYY-MM-DD" strings so the
 * rows survive JSON. Fully empty rows are skipped. With missing columns, rows is empty.
 */
export function sheetToRows(data = []) {
  const header = data[0] ?? []
  const { index, missing } = matchHeaders(header)
  if (missing.length) return { rows: [], missing }
  const rows = []
  for (let r = 1; r < data.length; r++) {
    const cells = data[r] ?? []
    const row = { row: r + 1 }
    let any = false
    for (const key of IMPORT_COLUMNS) {
      let v = cells[index[key]]
      if (v instanceof Date) v = dateCell(v)
      if (typeof v === 'string') v = v.trim()
      if (isBlank(v)) v = null
      else any = true
      row[key] = v
    }
    if (any) rows.push(row)
  }
  return { rows, missing: [] }
}

/**
 * CSV text → array of rows of strings. UTF-8 with or without BOM; separator "," or ";" (whichever appears more in the
 * first line outside quotes); quotes with "" escapes; CRLF or LF.
 */
export function parseCsv(text) {
  let s = String(text ?? '')
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1)
  const firstLine = s.split(/\r?\n/, 1)[0] ?? ''
  const count = (ch) => firstLine.replace(/"[^"]*"/g, '').split(ch).length - 1
  const sep = count(';') > count(',') ? ';' : ','
  const out = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else cell += c
    } else if (c === '"' && cell === '') quoted = true
    else if (c === sep) {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cell)
      out.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    out.push(row)
  }
  return out
}

/** A number from a cell (number, or text with Latin / Arabic digits and optional thousands commas). NaN when not one. */
export function parseNumber(v) {
  if (typeof v === 'number') return v
  if (isBlank(v)) return NaN
  const s = latinDigits(v).replace(/[\s,]/g, '').replace(/^(SAR|ر\.?س\.?|﷼)|(SAR|ر\.?س\.?|﷼)$/gi, '')
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN
}

/** Riyals (2 decimals at most) → halalas; null when not a positive amount. */
function halalas(v) {
  const n = parseNumber(v)
  if (!Number.isFinite(n) || n <= 0) return null
  const h = Math.round(n * 100)
  return h > 0 && h <= MAX_HALALAS ? h : null
}

const isRealGregorian = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

/** Hijri (Umm al-Qura) date → ISO, null when the day doesn't exist (e.g. 30 of a 29-day month). */
export function hijriToIso(y, m, d) {
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 30)) return null
  try {
    if (d > hijriMonthLength(y, m)) return null
    return fromHijri(y, m, d)
  } catch {
    return null
  }
}

/**
 * Expiry cell → { iso } (iso null = no expiry, e.g. devices) or { error: 'expiryUnclear' }.
 * Accepts yyyy/mm/dd, yyyy-mm-dd, dd/mm/yyyy (also with "-" or "."), Arabic digits, a trailing «هـ» / "AH",
 * Excel date cells (already "YYYY-MM-DD") and Excel serial numbers (Gregorian). Year 1300–1600 → Hijri, ≥ 1900 → Gregorian.
 */
export function parseExpiry(v) {
  if (isBlank(v)) return { iso: null }
  if (typeof v === 'number') {
    if (Number.isInteger(v) && v >= 20000 && v <= 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + v * 86400000)
      return { iso: dateCell(d) }
    }
    return { error: 'expiryUnclear' }
  }
  const s = latinDigits(v)
    .trim()
    .replace(/\s*(هـ|ه|AH|A\.H\.)$/i, '')
    .replace(/T.*$/, '')
  let y
  let m
  let d
  let match = s.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/)
  if (match) [, y, m, d] = match.map(Number)
  else if ((match = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) [, d, m, y] = match.map(Number)
  else if (/^\d{5}$/.test(s)) return parseExpiry(Number(s))
  else return { error: 'expiryUnclear' }
  if (y >= 1300 && y <= 1600) {
    const iso = hijriToIso(y, m, d)
    return iso ? { iso } : { error: 'expiryUnclear' }
  }
  if (y >= 1900 && y <= 2200 && isRealGregorian(y, m, d)) return { iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` }
  return { error: 'expiryUnclear' }
}

/** Code key: trimmed, upper-case, Latin digits. */
export const codeKey = (s) => latinDigits(s).trim().toUpperCase()

const nameKey = (s) => normHeader(s)

/**
 * Validate import rows (browser Check step and server). ctx: { products, branches (only those the user may use),
 * batches, today (ISO) }. Returns
 * { rows: [{ ...row, ok, reason, field, productId, branchId, batchId, qty, costHalalas, priceHalalas, expiry, topUp }],
 *   ready, errors, newBatches, toppedUp, missingProducts (distinct unknown codes), topReasons: [{ reason, count }] }.
 * A ready row whose batch number already exists for the same product in the same branch tops that batch up; a batch
 * number used by another product or branch is an error (batch numbers are ids, unique across the store).
 * A row without a selling price gets cost + 20% (the Receiving default).
 */
export function validateImport(rawRows = [], { products = [], branches = [], batches = [], today }) {
  const byCode = new Map()
  for (const p of products) {
    for (const c of [p.code, ...(p.aliases ?? [])]) if (c) byCode.set(codeKey(c), p)
  }
  const byBranch = new Map()
  for (const b of branches) {
    for (const n of [b.id, b.name?.ar, b.name?.en, b.shortName?.ar, b.shortName?.en, typeof b.name === 'string' ? b.name : null]) if (n) byBranch.set(nameKey(n), b)
  }
  const batchById = new Map(batches.map((b) => [b.id, b]))
  const seen = new Set()
  const missingCodes = new Set()
  const counts = {}
  let ready = 0
  let newBatches = 0
  let toppedUp = 0

  const rows = rawRows.map((r) => {
    const fail = (reason, field) => {
      counts[reason] = (counts[reason] ?? 0) + 1
      return { ...r, ok: false, reason, field, value: r[field] ?? null }
    }
    const product = isBlank(r.code) ? null : byCode.get(codeKey(r.code))
    if (!product) {
      if (!isBlank(r.code)) missingCodes.add(codeKey(r.code))
      return fail('productNotFound', 'code')
    }
    const branch = isBlank(r.branch) ? null : byBranch.get(nameKey(r.branch))
    if (!branch) return fail('branchNotFound', 'branch')
    const batchId = codeKey(r.batchNo)
    if (!BATCH_NO.test(batchId)) return fail('batchNoInvalid', 'batchNo')
    const existing = batchById.get(batchId)
    if (existing && (existing.productId !== product.id || existing.branchId !== branch.id)) return fail('batchExists', 'batchNo')
    const qty = parseNumber(r.qty)
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return fail('qtyInvalid', 'qty')
    const costHalalas = halalas(r.unitCost)
    if (costHalalas == null) return fail('costInvalid', 'unitCost')
    let priceHalalas = null
    if (!isBlank(r.sellingPrice)) {
      priceHalalas = halalas(r.sellingPrice)
      if (priceHalalas == null) return fail('priceInvalid', 'sellingPrice')
      if (priceHalalas < costHalalas) return fail('priceBelowCost', 'sellingPrice')
    }
    const exp = parseExpiry(r.expiry)
    if (exp.error) return fail(exp.error, 'expiry')
    if (exp.iso && today && exp.iso <= today) return fail('expiryPast', 'expiry')
    const key = `${product.id}|${batchId}|${branch.id}`
    if (seen.has(key)) return fail('duplicateInFile', 'batchNo')
    seen.add(key)

    ready++
    if (existing) toppedUp++
    else newBatches++
    return {
      ...r,
      ok: true,
      reason: null,
      field: null,
      productId: product.id,
      branchId: branch.id,
      batchId,
      qty,
      costHalalas,
      priceHalalas: priceHalalas ?? Math.round(costHalalas * 1.2),
      expiry: exp.iso,
      topUp: !!existing,
    }
  })

  const topReasons = Object.entries(counts)
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count || IMPORT_REASONS.indexOf(a.reason) - IMPORT_REASONS.indexOf(b.reason))
  return { rows, ready, errors: rows.length - ready, newBatches, toppedUp, missingProducts: missingCodes.size, topReasons }
}

/** Sample row of the template (UI language): an existing product, branch and a valid future expiry. */
export function templateRows(locale = 'ar', { product, branch, today } = {}) {
  const t = COLUMN_TITLES[locale] ?? COLUMN_TITLES.en
  const header = IMPORT_COLUMNS.map((k) => t[k])
  const branchName = branch ? (branch.name?.[locale] ?? branch.name?.ar ?? branch.id) : ''
  const year = today ? Number(today.slice(0, 4)) + 1 : 2027
  const sample = [product?.code ?? 'NS-GLV-M100', `B-${String(year).slice(2)}01-0001`, branchName, 60, 18.5, 24, `${year}/09/10`]
  return [header, sample]
}

/** Error-file rows: the template header + a reason column, then each failing row with its reason text. */
export function errorFileRows(result, locale = 'ar', reasonText = (r) => r, reasonTitle = locale === 'ar' ? 'سبب الخطأ' : 'Error reason') {
  const t = COLUMN_TITLES[locale] ?? COLUMN_TITLES.en
  const header = [...IMPORT_COLUMNS.map((k) => t[k]), reasonTitle]
  const body = result.rows.filter((r) => !r.ok).map((r) => [...IMPORT_COLUMNS.map((k) => r[k] ?? ''), reasonText(r.reason)])
  return [header, ...body]
}
