import { describe, expect, it } from 'vitest'
import {
  COLUMN_TITLES,
  IMPORT_COLUMNS,
  errorFileRows,
  latinDigits,
  matchHeaders,
  parseCsv,
  parseExpiry,
  parseNumber,
  sheetToRows,
  templateRows,
  validateImport,
} from '@/lib/domain/stock-import'
import { fromHijri } from '@/lib/dates'

const products = [
  { id: 'prd-gloves-m', code: 'NS-GLV-M100', aliases: ['NG-M-100'] },
  { id: 'prd-gauze', code: 'NS-GAU-10', aliases: [] },
]
const branches = [
  { id: 'br-nakheel', name: { ar: 'فرع النخيل', en: 'Al Nakheel branch' }, shortName: { ar: 'فرع النخيل', en: 'Al Nakheel' } },
  { id: 'br-olaya', name: { ar: 'فرع العليا', en: 'Al Olaya branch' } },
]
const batches = [
  { id: 'B-2610-0156', productId: 'prd-gloves-m', branchId: 'br-nakheel' },
  { id: 'B-2612-0077', productId: 'prd-gloves-m', branchId: 'br-olaya' },
]
const ctx = { products, branches, batches, today: '2026-12-08' }
const good = { row: 2, code: 'NS-GLV-M100', batchNo: 'B-2701-0001', branch: 'فرع النخيل', qty: 60, unitCost: 18.5, sellingPrice: 24, expiry: '2027/09/10' }
const one = (patch) => validateImport([{ ...good, ...patch }], ctx).rows[0]

describe('headers', () => {
  it('matches Arabic and English template titles in any order, ignoring case, spaces and «ـ»', () => {
    const ar = IMPORT_COLUMNS.map((k) => COLUMN_TITLES.ar[k]).reverse()
    expect(matchHeaders(ar).missing).toEqual([])
    expect(matchHeaders(ar).index.code).toBe(6)
    const en = ['  PRODUCT CODE ', 'batch no', 'branch', 'QUANTITY', 'unit cost', 'Selling Price', 'expiry date', 'Notes']
    expect(matchHeaders(en)).toEqual({ index: { code: 0, batchNo: 1, branch: 2, qty: 3, unitCost: 4, sellingPrice: 5, expiry: 6 }, missing: [] })
    expect(matchHeaders(['كـود المنتج', 'رقم التشغيلة', 'الفرع', 'الكمية', 'تكلفة الوحدة', 'سعر البيع', 'تاريخ الانتهاء']).missing).toEqual([])
  })
  it('lists missing columns', () => {
    expect(matchHeaders(['كود المنتج', 'رقم التشغيلة', 'الفرع', 'الكمية', 'تكلفة الوحدة']).missing).toEqual(['sellingPrice', 'expiry'])
  })
  it('sheetToRows: sheet row numbers, skips empty rows, Date cells → ISO, missing columns → no rows', () => {
    const header = IMPORT_COLUMNS.map((k) => COLUMN_TITLES.en[k])
    const { rows } = sheetToRows([header, ['NS-GLV-M100', 'B-2701-0001', 'Al Nakheel', 5, 10, null, new Date(Date.UTC(2027, 8, 10))], [null, '', null], [' NS-GAU-10 ', 'B-2701-0002', 'br-olaya', '7', '3', '', '']])
    expect(rows.map((r) => r.row)).toEqual([2, 4])
    expect(rows[0].expiry).toBe('2027-09-10')
    expect(rows[1]).toMatchObject({ code: 'NS-GAU-10', sellingPrice: null, expiry: null })
    expect(sheetToRows([['Product code']]).missing).toHaveLength(6)
  })
})

describe('csv', () => {
  it('reads BOM, commas, quotes and CRLF', () => {
    expect(parseCsv('\uFEFFa,b,c\r\n1,"x, ""y""",3\r\n')).toEqual([['a', 'b', 'c'], ['1', 'x, "y"', '3']])
  })
  it('reads ; separators and LF', () => {
    expect(parseCsv('a;b\n1,5;2\n')).toEqual([['a', 'b'], ['1,5', '2']])
  })
})

describe('values', () => {
  it('Arabic-Indic digits', () => {
    expect(latinDigits('١٤٤٩/٠٣/١٥')).toBe('1449/03/15')
    expect(parseNumber('١٬٢٠٠٫٥')).toBe(1200.5)
    expect(parseNumber('abc')).toBeNaN()
  })
  it('expiry: Hijri, Gregorian, dd/mm/yyyy, serial, Arabic digits, empty, unclear', () => {
    expect(parseExpiry('1449/03/15')).toEqual({ iso: fromHijri(1449, 3, 15) })
    expect(parseExpiry('١٤٤٩/٠٣/١٥هـ')).toEqual({ iso: fromHijri(1449, 3, 15) })
    expect(parseExpiry('2027/09/10')).toEqual({ iso: '2027-09-10' })
    expect(parseExpiry('2027-09-10')).toEqual({ iso: '2027-09-10' })
    expect(parseExpiry('10/09/2027')).toEqual({ iso: '2027-09-10' })
    expect(parseExpiry(46640)).toEqual({ iso: '2027-09-10' })
    expect(parseExpiry('')).toEqual({ iso: null })
    expect(parseExpiry(null)).toEqual({ iso: null })
    expect(parseExpiry('2027/02/30')).toEqual({ error: 'expiryUnclear' })
    expect(parseExpiry('soon')).toEqual({ error: 'expiryUnclear' })
    expect(parseExpiry('1449/13/01')).toEqual({ error: 'expiryUnclear' })
  })
})

describe('validateImport', () => {
  it('a good row is ready and creates a batch', () => {
    const r = one({})
    expect(r).toMatchObject({ ok: true, productId: 'prd-gloves-m', branchId: 'br-nakheel', batchId: 'B-2701-0001', qty: 60, costHalalas: 1850, priceHalalas: 2400, expiry: '2027-09-10', topUp: false })
  })
  it('matches aliases, English / short branch names and ids', () => {
    expect(one({ code: 'ng-m-100', branch: 'al nakheel' }).ok).toBe(true)
    expect(one({ branch: 'Al Olaya branch' }).branchId).toBe('br-olaya')
    expect(one({ branch: 'br-olaya' }).branchId).toBe('br-olaya')
  })
  it('each reason, in order', () => {
    expect(one({ code: 'XX-1', branch: 'nowhere' }).reason).toBe('productNotFound')
    expect(one({ branch: 'nowhere', qty: 0 }).reason).toBe('branchNotFound')
    expect(one({ batchNo: '2701-1' }).reason).toBe('batchNoInvalid')
    expect(one({ batchNo: 'B-2612-0077' }).reason).toBe('batchExists')
    expect(one({ qty: 2.5 }).reason).toBe('qtyInvalid')
    expect(one({ qty: 0 }).reason).toBe('qtyInvalid')
    expect(one({ unitCost: null }).reason).toBe('costInvalid')
    expect(one({ unitCost: 'ten' }).reason).toBe('costInvalid')
    expect(one({ sellingPrice: 'x' }).reason).toBe('priceInvalid')
    expect(one({ sellingPrice: 10 }).reason).toBe('priceBelowCost')
    expect(one({ expiry: '2027/99/99' }).reason).toBe('expiryUnclear')
    expect(one({ expiry: '2026-12-01' }).reason).toBe('expiryPast')
  })
  it('optional selling price (cost + 20%) and expiry (none)', () => {
    expect(one({ sellingPrice: null, expiry: null })).toMatchObject({ ok: true, priceHalalas: 2220, expiry: null })
  })
  it('tops up a batch of the same product in the same branch', () => {
    const r = one({ batchNo: 'b-2610-0156' })
    expect(r).toMatchObject({ ok: true, topUp: true, batchId: 'B-2610-0156' })
  })
  it('duplicate product + batch + branch: the second row fails; summary counts', () => {
    const res = validateImport(
      [good, { ...good, row: 3 }, { ...good, row: 4, batchNo: 'B-2610-0156' }, { ...good, row: 5, code: 'NOPE' }, { ...good, row: 6, code: 'NOPE' }, { ...good, row: 7, code: 'ALSO' }],
      ctx,
    )
    expect(res.rows[1].reason).toBe('duplicateInFile')
    expect(res).toMatchObject({ ready: 2, errors: 4, newBatches: 1, toppedUp: 1, missingProducts: 2 })
    expect(res.topReasons[0]).toEqual({ reason: 'productNotFound', count: 3 })
  })
  it('a branch outside the user’s branches is not found', () => {
    expect(validateImport([good], { ...ctx, branches: [branches[1]] }).rows[0].reason).toBe('branchNotFound')
  })
})

describe('files', () => {
  it('template: header in the UI language + one sample row that validates', () => {
    const [h, sample] = templateRows('en', { product: { code: 'NS-GLV-M100' }, branch: branches[0], today: '2026-12-08' })
    expect(h[0]).toBe('Product code')
    const { rows } = sheetToRows([h, sample])
    expect(validateImport(rows, ctx).ready).toBe(1)
    expect(templateRows('ar')[0][0]).toBe('كود المنتج')
  })
  it('error file: failing rows with a reason column', () => {
    const res = validateImport([good, { ...good, row: 3, code: 'NOPE' }], ctx)
    const out = errorFileRows(res, 'ar', (r) => `R:${r}`)
    expect(out).toHaveLength(2)
    expect(out[0].at(-1)).toBe('سبب الخطأ')
    expect(out[1][0]).toBe('NOPE')
    expect(out[1].at(-1)).toBe('R:productNotFound')
  })
})
