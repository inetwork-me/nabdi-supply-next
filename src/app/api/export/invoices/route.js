import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { action, fail } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { getInvoicesTab } from '@/lib/server/invoices'
import { csvResponse, riyals, toCsv } from '@/lib/csv'
import { dateTwin, pick } from '@/lib/format'
import { methodKey, paymentDisplay, riyadhDay } from '@/lib/domain/invoices-view'

const TABS = ['sales', 'purchases', 'payments']

/**
 * GET /api/export/invoices?tab=sales|purchases|payments&q&branch&period&status&locale=ar|en
 * "Export statement" (lead decision): CSV with a UTF-8 BOM of the current tab with its filters. Read-only.
 * Dates as Hijri + Gregorian columns; amounts in riyals with 2 decimals.
 */
export const GET = action(async (request) => {
  await connection()
  await actionSession('invoices')
  const sp = new URL(request.url).searchParams
  const tab = sp.get('tab') ?? 'sales'
  if (!TABS.includes(tab)) return fail('invalidBody')
  const locale = sp.get('locale') === 'en' ? 'en' : 'ar'
  const t = await getTranslations({ locale, namespace: 'invoices' })
  const data = await getInvoicesTab(tab, { q: sp.get('q'), branch: sp.get('branch'), period: sp.get('period'), status: sp.get('status') })
  const h = (iso) => (iso ? dateTwin(riyadhDay(iso), locale, { style: 'numeric' }).hijri : '')
  const g = (iso) => riyadhDay(iso) ?? ''
  const twin = (label) => [t('export_proposed.hijri', { label }), t('export_proposed.gregorian', { label })]
  let header
  let rows
  if (tab === 'payments') {
    header = [t('table.partyPayment'), t('export_proposed.number'), t('table.method'), t('record.summaryInvoice'), ...twin(t('table.date')), t('table.direction'), t('export_proposed.ref'), t('table.amount')]
    rows = data.rows.map((r) => {
      const d = paymentDisplay(r)
      return [
        pick(r.partyName, locale), r.id, t(`methods.${methodKey(r.method)}`), r.invoiceNumber, h(r.at), g(r.at),
        d.key === 'transferring' ? t('status.transferring') : t(`direction.${d.key}`), r.ref ?? '',
        riyals(r.direction === 'out' ? -r.amount : r.amount),
      ]
    })
  } else {
    const status = (d) => {
      if (d.key === 'overdue') return t('status.overdue', { days: d.days })
      if (d.key === 'dueSoon') return d.days <= 0 ? t('status.dueToday_proposed') : t('status.dueIn', { days: d.days })
      return t(`filters.statuses_proposed.${d.key}`)
    }
    header = [
      t(tab === 'sales' ? 'table.buyerInvoice' : 'table.providerInvoice'), t('export_proposed.number'), t(tab === 'sales' ? 'table.order' : 'table.po'),
      ...twin(t('detail.issueDate')), ...twin(t('detail.dueDate')), t('table.status'), t('table.total'), t('pay.balance'),
    ]
    rows = data.rows.map((r) => [
      pick(r.partyName, locale), r.number, r.orderId ?? '', h(r.issuedAt), g(r.issuedAt), h(r.dueAt), g(r.dueAt), status(r.display), riyals(r.total), riyals(r.balance),
    ])
  }
  return csvResponse(toCsv(header, rows), `invoices-${tab}-${data.today}.csv`)
})
