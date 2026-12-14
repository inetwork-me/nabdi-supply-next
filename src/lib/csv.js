/**
 * CSV export (decision 58: "Excel" = CSV with a UTF-8 BOM so Excel opens Arabic correctly). Pure.
 * rows: arrays of cells (string | number | null). Money should already be formatted as riyals with 2 decimals
 * (riyals()), dates as text. Cells are quoted when they hold a comma, quote or line break.
 */
const cell = (v) => {
  if (v == null) return ''
  let s = String(v)
  // Formula injection: text that Excel would run (= + - @, tab, CR) gets a leading apostrophe; numbers are left alone.
  if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s) && !/^[-+]?\d+(\.\d+)?$/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}

export function toCsv(header, rows) {
  return `\uFEFF${[header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`
}

/** Halalas → "1234.50" (no grouping, no currency: Excel reads it as a number). */
export const riyals = (halalas) => (halalas == null ? '' : (halalas / 100).toFixed(2))

/** A Response that downloads the CSV. filename is ASCII (ids, dates); Arabic titles go in the content. */
export function csvResponse(csv, filename) {
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${filename.replace(/[^\w.-]/g, '_')}"`,
      'cache-control': 'no-store',
    },
  })
}
