'use client'

// Receiving › Awaiting receipt (Figma AR 74:59 · EN 78:25956 · 768 74:2966 / 78:29149; map §5.1).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { ltr } from '@/lib/domain/ids'
import { paginate, toCsv } from '@/lib/domain/stock-views'
import { PAGE_SIZE } from '@/lib/domain/receiving'
import { ReceivingPageTop, ReceivingProvider, useReceivingActions } from './receiving-frame'
import { ReceivingEmpty } from './states'
import { KpiRow, NoResults, ReceivingFilters, RowMenu, TableCard, TableFooter, ToneBadge, signed } from './parts'
import { AWAITING_TONE, downloadCsv, useReceivingFormat, useReceivingQuery } from './use-receiving'

const DEFAULTS = {}

export function AwaitingView({ data }) {
  return (
    <ReceivingProvider data={data}>
      <AwaitingInner data={data} />
    </ReceivingProvider>
  )
}

/** «1 رجب 1448» + «وصلت 10:20 ص» / «اليوم قبل 4 العصر» / «بكرة» / «بعد 4 أيام». */
export function arrivalText(r, f) {
  const { t } = f
  const a = r.arrival
  if (a.kind === 'arrived') return t('table.arrivedAt', { time: f.time(a.at) })
  if (a.kind === 'todayBefore') return t('table.todayBefore', { time: f.time(a.at) })
  if (a.kind === 'today') return t('table.today_proposed')
  if (a.kind === 'tomorrow') return t('table.tomorrow')
  if (a.kind === 'inDays') return t('table.inDays', { days: a.days })
  if (a.kind === 'late') return t('table.late_proposed', { days: a.days })
  return '—'
}

function AwaitingInner({ data }) {
  const f = useReceivingFormat(data.branches)
  const { t } = f
  const query = useReceivingQuery(DEFAULTS)
  const router = useRouter()
  const actions = useReceivingActions()
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  const k = data.kpis

  const statusLabel = (s) => t(`poStatus.${s}`)
  const receiveHref = (r) => `/receiving/${encodeURIComponent(r.id)}`

  const onExport = () => {
    const head = [t('table.purchaseOrder'), t('table.products'), t('table.arrival'), t('table.status'), t('table.totalWithVat')]
    const body = data.rows.map((r) => [r.id, f.pick(r.providerName), t('table.productsQty', { count: r.count, qty: f.n(r.qty), unit: f.unit(r.unit, r.qty) }), r.expectedAt ?? '', statusLabel(r.status), (r.totalHalalas / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), 'receiving-awaiting.csv')
  }

  if (data.empty) {
    return (
      <>
        <ReceivingPageTop tab="awaiting" onExport={onExport} />
        <ReceivingEmpty tab="awaiting" />
      </>
    )
  }

  const menu = (r) => [
    { key: 'r', label: t('rowMenu_proposed.receive'), icon: 'box-tick', onSelect: () => router.push(receiveHref(r)) },
    { key: 'po', label: t('rowMenu_proposed.viewPo'), icon: 'eye', onSelect: () => router.push(`/purchase-orders/${encodeURIComponent(r.id)}`) },
    { key: 'c', label: t('rowMenu_proposed.contactProvider'), icon: 'message', onSelect: actions.comingSoon },
  ]

  const columns = [
    { key: 'po', header: t('table.purchaseOrder'), mobile: 'title', cell: (r) => <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={f.pick(r.providerName)} /> },
    {
      key: 'products', header: t('table.products'), width: 200, mobile: 'meta',
      cell: (r) => (
        <TwoLine
          value={t('table.productsQty', { count: r.count, qty: f.n(r.qty), unit: f.unit(r.unit, r.qty) })}
          caption={r.hasDraft ? t('receive.draftCaption_proposed') : r.trackingNo ? t('table.shipment', { id: ltr(r.trackingNo) }) : t('table.notShipped')}
        />
      ),
    },
    { key: 'arrival', header: t('table.arrival'), width: 170, hideBelow: 'lg', cell: (r) => <TwoLine value={r.expectedAt ? f.hijri(r.expectedAt) : '—'} caption={arrivalText(r, f)} /> },
    { key: 'status', header: t('table.status'), width: 130, mobile: 'status', cell: (r) => <ToneBadge tone={AWAITING_TONE[r.status]}>{statusLabel(r.status)}</ToneBadge> },
    { key: 'total', header: t('table.totalWithVat'), width: 120, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-label text-foreground"><bdi>{f.money2(r.totalHalalas)}</bdi></span> },
  ]

  return (
    <>
      <ReceivingPageTop tab="awaiting" onExport={onExport} />
      <KpiRow>
        <StatCard label={t('kpi.awaiting')} icon="box" value={f.n(k.count)} delta={f.n(k.today)} caption={t('kpi.arriveToday', { count: f.n(k.today) })} />
        <StatCard label={t('kpi.theirValue')} icon="wallet-money" value={f.money(k.valueHalalas)} delta={f.n(k.count)} caption={t('kpi.withVat')} />
        <StatCard
          label={t('kpi.avgReceivingTime')} icon="timer-1" value={k.minutes == null ? '—' : t('kpi.minutes', { minutes: f.n(k.minutes) })}
          delta={signed(k.minutesDelta)} caption={t('kpi.arrivalToConfirm')}
        />
        <StatCard label={t('kpi.discrepanciesMonth')} icon="danger" value={f.n(k.discrepancies)} delta={f.n(k.discrepancies)} caption={t('kpi.shortagesOrDamage')} />
      </KpiRow>
      <ReceivingFilters
        query={query} f={f} branches={data.branches} statuses={data.statuses} statusLabel={statusLabel} showPeriod={false}
        results={t('filters.resultsShipments', { count: data.rows.length })}
      />
      <TableCard>
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.awaiting')}
              rowHref={receiveHref} rowLabel={(r) => `${ltr(r.id)} · ${f.pick(r.providerName)}`} actionsHeader={t('actions.more')}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} />}
              rowTour={(r, i) => (i === 0 ? 'rcv-row' : undefined)}
            />
            <TableFooter text={t('footer.shipments', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
    </>
  )
}
