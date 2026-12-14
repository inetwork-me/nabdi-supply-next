// The export table of a report (shared by the CSV route and the print view; no React, no client code).
// mode 'csv': money as plain riyals with 2 decimals (riyals()), dates as text, both calendars as two columns.
// mode 'print': money through formatMoney, dates Hijri with Gregorian in brackets.
// Fees are not on the P&L page (Q6) but are in every P&L export (column «رسوم نبضي»).
import { riyals } from '@/lib/csv'
import { formatMoney } from '@/lib/money'
import { formatGregorianNumeric, formatHijriNumeric, hijriMonthName } from '@/lib/dates'
import { pick } from '@/lib/format'
import { riyadhDate } from '@/lib/domain/dashboard'
import { grossOf, marginPct } from '@/lib/domain/reports'

/**
 * → { head: string[], rows: (string|number)[][], total: (string|number)[] | null, numeric: boolean[] }
 * data = getExport() payload; t = reports translator; locale.
 */
export function exportTable(data, { t, locale, mode = 'csv' }) {
  const c = (k) => t(`export.cols_proposed.${k}`)
  const money = (h) => (mode === 'csv' ? riyals(h) : formatMoney(h, locale, { decimals: true }))
  const pct = (v) => (v == null ? '' : mode === 'csv' ? v.toFixed(1) : `${v.toFixed(1)}%`)
  const day = (iso) => (iso ? riyadhDate(iso) : null)
  const hijri = (iso) => (iso ? formatHijriNumeric(day(iso)) : '')
  const greg = (iso) => (iso ? formatGregorianNumeric(day(iso)) : '')
  const dates = (iso) => (mode === 'csv' ? [hijri(iso), greg(iso)] : [iso ? `${hijri(iso)} (${greg(iso)})` : ''])
  const dateHead = (label) => (mode === 'csv' ? [`${label} · ${c('hijri')}`, `${label} · ${c('gregorian')}`] : [label])
  const p = (id) => data.productsById[id] ?? {}
  const name = (id) => pick(p(id).name, locale)
  const unit = (id) => pick(p(id).unit, locale)
  const sum = (rows, k) => rows.reduce((s, r) => s + (r[k] ?? 0), 0)
  const rows = data.rows
  const r = data.report

  if (r === 'ageing') {
    return {
      head: [t('table.product'), c('code'), t('table.batch'), ...dateHead(t('cells.receivedOn', { date: '' }).trim()), c('ageDays'), c('lastSaleDays'), t('table.movement'), c('qty'), t('table.valueAtCost')],
      rows: rows.map((x) => [
        name(x.productId), p(x.productId).code, x.batchId, ...dates(x.receivedAt), x.ageDays, x.lastSaleDays ?? '',
        t(x.pace === 'stale' ? 'badges.notMoving' : 'badges.slow'), x.qty, money(x.value),
      ]),
      total: [t('export.total_proposed'), '', '', ...(mode === 'csv' ? ['', ''] : ['']), '', '', '', sum(rows, 'qty'), money(sum(rows, 'value'))],
    }
  }
  if (r === 'expiry') {
    return {
      head: [t('table.product'), c('code'), t('table.batch'), ...dateHead(c('expiry')), t('table.quantity'), c('unit'), t('table.whatHappened'), t('table.loss')],
      rows: rows.map((x) => [
        name(x.productId), p(x.productId).code, x.batchId, ...dates(x.expiry), x.qty, unit(x.productId),
        t(x.kind === 'deal' ? 'badges.discounted' : 'badges.expired'), money(-x.loss),
      ]),
      total: [t('export.total_proposed'), '', '', ...(mode === 'csv' ? ['', ''] : ['']), '', '', '', money(-sum(rows.filter((x) => x.kind === 'expired'), 'loss'))],
    }
  }
  const pnlCols = (x) => [x.qty, money(x.revenue), money(x.cost), money(grossOf(x)), pct(marginPct(grossOf(x), x.revenue)), money(x.fees)]
  const pnlHead = [c('qty'), c('sales'), c('cost'), c('gross'), c('margin'), c('fees')]
  const tot = (lead) => {
    const all = { qty: sum(rows, 'qty'), revenue: sum(rows, 'revenue'), cost: sum(rows, 'cost'), fees: sum(rows, 'fees') }
    return [...lead, ...pnlCols(all)]
  }
  if (r === 'pnlMonth') {
    const month = (key) => {
      const [y, m] = key.split('-').map(Number)
      return `${hijriMonthName(m, locale)} ${y}`
    }
    return {
      head: [t('table.month_proposed'), ...pnlHead, c('expiryLoss'), c('net')],
      rows: rows.map((x) => [month(x.period), ...pnlCols(x), money(x.writeOffLoss), money(x.profit)]),
      total: [...tot([t('export.total_proposed')]), money(sum(rows, 'writeOffLoss')), money(sum(rows, 'profit'))],
    }
  }
  if (r === 'pnlBatch') {
    return {
      head: [t('table.batch'), t('table.product'), c('code'), c('unit'), ...pnlHead],
      rows: rows.map((x) => [x.batchId, name(x.productId), p(x.productId).code, unit(x.productId), ...pnlCols(x)]),
      total: tot([t('export.total_proposed'), '', '', '']),
    }
  }
  return {
    head: [t('table.product'), c('code'), c('unit'), c('batches'), ...pnlHead],
    rows: rows.map((x) => [name(x.productId), p(x.productId).code, unit(x.productId), x.batches, ...pnlCols(x)]),
    total: tot([t('export.total_proposed'), '', '', sum(rows, 'batches')]),
  }
}

/** The report's display name key (export.reports.*). */
export const REPORT_NAME_KEY = { pnlProduct: 'pnlProduct', pnlBatch: 'pnlBatch_proposed', pnlMonth: 'pnlMonth_proposed', ageing: 'ageing_proposed', expiry: 'expiry_proposed' }
