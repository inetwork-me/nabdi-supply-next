'use client'

// Stock › Upload Excel downloads (v1.3 gaps, brief §6 Downloads): both .xlsx files are made in the browser with
// write-excel-file (loaded on demand so it stays out of the Stock bundle). Nothing is uploaded or stored.
import { IMPORT_COLUMNS, errorFileRows, templateRows } from '@/lib/domain/stock-import'

const TEMPLATE_NAME = 'nabdi-stock-template.xlsx'
const WIDTHS = { code: 18, batchNo: 16, branch: 20, qty: 10, unitCost: 12, sellingPrice: 12, expiry: 16 }
const SHEET = {
  template: { ar: 'النموذج', en: 'Template' },
  errors: { ar: 'الأخطاء', en: 'Errors' },
}

const header = (row) => row.map((value) => ({ value: String(value), fontWeight: 'bold' }))

/** A cell: numbers stay numbers; text is typed as Text ('@') so Excel keeps codes and dates as written. */
function cell(value) {
  if (value == null || value === '') return null
  if (typeof value === 'number') return { value, type: Number }
  return { value: String(value), type: String, format: '@' }
}

async function save(data, fileName, { locale, columns, sheet }) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  await writeXlsxFile(data, {
    columns,
    sheet,
    stickyRowsCount: 1,
    rightToLeft: locale === 'ar',
  }).toFile(fileName)
}

/**
 * nabdi-stock-template.xlsx: header row in the UI language + one sample row (a real product, the user's first
 * import branch, a future expiry). form = the Stock form data (productsFull, importBranches, today).
 */
export async function downloadTemplate({ locale = 'ar', form } = {}) {
  const lang = locale === 'ar' ? 'ar' : 'en'
  const products = form?.productsFull ?? form?.products ?? []
  const product = products.find((p) => p.code) ?? null
  const branch = form?.importBranches?.[0] ?? form?.branches?.[0] ?? null
  const [head, sample] = templateRows(lang, { product, branch, today: form?.today })
  await save([header(head), sample.map(cell)], TEMPLATE_NAME, {
    locale: lang,
    sheet: SHEET.template[lang],
    columns: IMPORT_COLUMNS.map((k) => ({ width: WIDTHS[k] })),
  })
}

/**
 * <file name without extension>-errors.xlsx: the template header + a reason column, then every failing row as it was
 * in the file with its reason. result = validateImport(); reasonText(reason) gives the UI-language reason.
 */
export async function downloadErrorRows(result, { fileName, locale = 'ar', reasonText, reasonTitle } = {}) {
  const lang = locale === 'ar' ? 'ar' : 'en'
  const [head, ...body] = errorFileRows(result, lang, reasonText, reasonTitle)
  const base = String(fileName ?? 'stock').replace(/\.[^.]+$/, '') || 'stock'
  await save([header(head), ...body.map((row) => row.map(cell))], `${base}-errors.xlsx`, {
    locale: lang,
    sheet: SHEET.errors[lang],
    columns: [...IMPORT_COLUMNS.map((k) => ({ width: WIDTHS[k] })), { width: 44 }],
  })
}
