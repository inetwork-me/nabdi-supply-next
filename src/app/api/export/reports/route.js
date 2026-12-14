import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { action, fail, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { sendToAddressLocked } from '@/lib/server/outbound'
import { getExport } from '@/lib/server/reports'
import { csvResponse, toCsv } from '@/lib/csv'
import { EXPORT_REPORTS, printPages } from '@/lib/domain/reports-view'
import { exportTable } from '@/components/reports/export-table'

/**
 * GET /api/export/reports?report=pnlProduct|pnlBatch|pnlMonth|ageing|expiry&format=csv|pdf&from&to&branch&locale
 * (map §3.X). Read-only. csv → CSV with a UTF-8 BOM ("Excel", decision 58); pdf → redirects to the formal print view
 * (`?meta=1` answers { pages, printUrl } instead, for the toast). Either way a copy is emailed to the user (mocked,
 * sendToAddressLocked: never in-app only).
 */
export const GET = action(async (request) => {
  await connection()
  const session = await actionSession('reports')
  const sp = new URL(request.url).searchParams
  const report = sp.get('report') ?? 'pnlProduct'
  const format = sp.get('format') ?? 'csv'
  if (!EXPORT_REPORTS.includes(report) || !['csv', 'pdf'].includes(format)) return fail('invalidBody')
  const locale = sp.get('locale') === 'en' ? 'en' : 'ar'
  const branch = sp.get('branch') ?? 'all'
  const from = sp.get('from')
  const to = sp.get('to')
  const data = await getExport({ report, from, to, branch })
  if (from && to && data.periodError) return fail(data.periodError)
  if (branch !== 'all' && data.branch !== branch) return fail('notAllowed', 403)
  const at = `${data.generatedAt.date}T${data.generatedAt.time ?? '00:00'}:00+03:00`
  const range = { from: data.window.from, to: data.window.to }
  if (session.user?.email) {
    await sendToAddressLocked({
      to: { email: session.user.email }, channels: ['email'], template: 'report-export',
      params: { report, format, ...range, branch }, ref: { type: 'report', id: report }, at,
    })
  }
  if (format === 'pdf') {
    const q = new URLSearchParams({ print: '1', report, ...range })
    if (data.branch !== 'all') q.set('branch', data.branch)
    const printUrl = `/${locale}/reports?${q}`
    if (sp.get('meta') === '1') return ok({ pages: printPages(data.rows.length), printUrl: `${printUrl}&auto=1` })
    return Response.redirect(new URL(printUrl, request.url), 303)
  }
  const t = await getTranslations({ locale, namespace: 'reports' })
  const table = exportTable(data, { t, locale, mode: 'csv' })
  const body = [...table.rows, ...(table.total ? [table.total] : [])]
  return csvResponse(toCsv(table.head, body), `reports-${report}-${range.from}-${range.to}.csv`)
})
