'use client'

// Compare prices › Awaiting award (Figma 67:59 · EN 69:4883 · 768 68:3477) and Awarded (67:1363 · EN 69:6443 · 768 68:4433).
import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Icon } from '@/components/icons'
import { StatCard } from '@/components/nabdi/stat-card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Rating } from '@/components/supply/rating'
import { TableFooter } from '@/components/stock/stock-table'
import { StockFilters, FilterSelect, useDebouncedSearch } from '@/components/stock/stock-filters'
import { useStockQuery, downloadCsv } from '@/components/stock/use-stock'
import { paginate, toCsv } from '@/lib/domain/stock-views'
import { formatNumber } from '@/lib/format'
import { formatPercent } from '@/lib/money'
import { ltr } from '@/lib/domain/ids'
import { ComparePageTop, CompareEmpty, RowMenu, TableCard, useCompareFormat } from './compare-frame'

const PAGE_SIZE = 10
const DEFAULTS = { period: '90d' }
const PERIODS = [
  { value: '30d', key: '30d' },
  { value: '90d', key: '90d' },
  { value: 'year', key: 'year_proposed' },
  { value: 'all', key: 'all_proposed' },
]
const signed = (v, fmt) => (v == null || v === 0 ? undefined : `${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}`)
const pct = (v) => formatPercent(v, { locale: 'en' })

function useFilters({ query, branches, statusOptions, count }) {
  const f = useCompareFormat()
  const { t } = f
  const search = useDebouncedSearch(query.get('q') === 'all' ? '' : query.get('q'), (q) => query.set({ q }))
  return {
    search: { ...search, placeholder: t('filters.search'), shortcut: true },
    controls: [
      <FilterSelect
        key="b" label={t('filters.branch')} value={query.get('branch')} onChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      <FilterSelect
        key="p" label={t('filters.period_label')} value={query.get('period')} onChange={(v) => query.set({ period: v })}
        options={PERIODS.map((p) => ({ value: p.value, label: t(`filters.period.${p.key}`) }))}
      />,
      <FilterSelect
        key="s" label={t('filters.status')} value={query.get('status')} onChange={(v) => query.set({ status: v })}
        options={[{ value: 'all', label: t('filters.allStatuses') }, ...statusOptions]}
      />,
    ],
    slotClassNames: ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results: t('filters.results', { count }),
  }
}

function NoResults({ onClear }) {
  const { t } = useCompareFormat()
  return (
    <Empty
      icon="search-normal-1"
      title={t('states.noResultsTitle_proposed')}
      action={
        <Button variant="outline" onClick={onClear}>
          <Icon name="refresh" size={16} />
          {t('actions.clearFilters')}
        </Button>
      }
    />
  )
}

const rfqCell = (f) => function RfqCell(r) {
  return <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={f.t('table.rfqCaption', { title: f.pick(r.title), count: r.productsCount })} />
}

export function AwaitingView({ data }) {
  const f = useCompareFormat()
  const { t } = f
  const router = useRouter()
  const query = useStockQuery(DEFAULTS)
  const filterProps = useFilters({
    query, branches: data.branches, count: data.rows.length,
    statusOptions: [{ value: 'ready', label: t('filters.statusOptions.ready') }, { value: 'past', label: t('filters.statusOptions.past') }],
  })
  if (data.empty) return <CompareEmpty tab="awaiting" />
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  const k = data.kpis
  const href = (r) => `/compare/${encodeURIComponent(r.id)}`

  const columns = [
    { key: 'rfq', header: t('table.rfq'), mobile: 'title', cell: rfqCell(f) },
    {
      key: 'offers', header: t('table.offers'), width: 200, mobile: 'meta',
      cell: (r) => <TwoLine value={t('table.offersCount', { count: r.offersCount })} caption={r.bestTotal != null ? <bdi>{t('table.bestTotal', { amount: f.money(r.bestTotal) })}</bdi> : null} />,
    },
    {
      key: 'close', header: t('table.offersClose'), width: 170, hideBelow: 'lg',
      cell: (r) => <TwoLine value={f.hijri(r.closesAt)} caption={r.past ? t('table.deadlinePassed') : t('table.daysLeft', { days: r.daysLeft })} />,
    },
    {
      key: 'status', header: t('table.status'), width: 130, mobile: 'status',
      cell: (r) => <Badge variant={r.past ? 'warning' : 'primary'} tone="soft">{r.past ? t('status.deadlinePassed') : t('status.ready')}</Badge>,
    },
    {
      key: 'saving', header: t('table.expectedSaving'), width: 120, hideBelow: 'lg',
      cell: (r) => (r.expectedSaving > 0 ? <span className="type-price text-success"><bdi>{f.money(r.expectedSaving)}</bdi></span> : <span className="text-muted-foreground">—</span>),
    },
  ]
  const menu = (r) => [
    { key: 'c', label: t('actions.compareOffers_proposed'), icon: 'arrow-swap-horizontal', onSelect: () => router.push(href(r)) },
    { key: 'v', label: t('actions.viewRfq_proposed'), icon: 'eye', onSelect: () => router.push(`/rfq/${r.id}`), tour: 'cmp-menu-rfq' },
  ]
  const onExport = () => {
    const head = [t('table.rfq'), t('table.offers'), t('table.offersClose'), t('table.status'), t('table.expectedSaving')]
    downloadCsv(toCsv([head, ...data.rows.map((r) => [r.id, r.offersCount, r.closesAt ?? '', r.past ? t('status.deadlinePassed') : t('status.ready'), (r.expectedSaving / 100).toFixed(2)])]), 'compare-awaiting.csv')
  }

  return (
    <>
      <ComparePageTop tab="awaiting" onExport={onExport} />
      <StockFilters variant="mobile" {...filterProps} />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="cmp-kpis">
        <StatCard label={t('kpi.awaiting')} icon="timer-1" value={f.n(k.awaiting)} delta={k.past ? f.n(k.past) : undefined} caption={k.past ? t('kpi.pastDeadline', { count: k.past }) : undefined} />
        <StatCard label={t('kpi.expectedSaving')} icon="wallet-money" value={f.money(k.expectedSaving)} delta={k.expectedCount ? f.n(k.expectedCount) : undefined} caption={t('kpi.ifAwardBest')} />
        <StatCard label={t('kpi.averageSaving')} icon="chart" value={k.avgSaving != null ? pct(k.avgSaving) : '—'} delta={signed(k.avgSavingDelta, pct)} caption={t('kpi.last90Days')} />
        <StatCard
          label={t('kpi.timeToAward')} icon="flash"
          value={k.timeToAward == null ? '—' : Number.isInteger(k.timeToAward) ? t('kpi.timeToAwardDays_proposed', { days: k.timeToAward }) : t('kpi.timeToAwardValue', { days: formatNumber(k.timeToAward, { decimals: 1 }) })}
          delta={signed(k.timeToAwardDelta != null ? Math.round(k.timeToAwardDelta * 10) / 10 : null, (v) => formatNumber(v, { decimals: 1 }))}
          caption={t('kpi.fromFirstOffer')}
        />
      </div>
      <StockFilters variant="desktop" {...filterProps} />
      <TableCard data-tour="cmp-table">
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.awaiting')} rowHref={href}
              rowLabel={(r) => `${ltr(r.id)} · ${f.pick(r.title)}`} actionsHeader={t('table.rowMenu')}
              rowTour={(r) => (r === pg.rows.reduce((a, b) => (b.offersCount > a.offersCount ? b : a), pg.rows[0]) ? 'cmp-row' : undefined)}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} />}
            />
            {pg.pages > 1 ? (
              <TableFooter text={t('table.showing', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
            ) : (
              <span className="type-body-sm text-muted-foreground">{t('table.showing', { from: pg.from, to: pg.to, total: pg.total })}</span>
            )}
          </>
        )}
      </TableCard>
    </>
  )
}

export function AwardedView({ data }) {
  const f = useCompareFormat()
  const { t } = f
  const router = useRouter()
  const query = useStockQuery(DEFAULTS)
  const filterProps = useFilters({
    query, branches: data.branches, count: data.rows.length,
    statusOptions: ['inProgress', 'received', 'closed'].map((s) => ({ value: s, label: t(`filters.poStatus_proposed.${s}`) })),
  })
  if (data.empty) return <CompareEmpty tab="awarded" />
  if (data.awardedEmpty) return <CompareEmpty tab="awarded" awardedOnly />
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  const k = data.kpis
  const href = (r) => `/compare/${encodeURIComponent(r.id)}`

  const columns = [
    { key: 'rfq', header: t('table.rfq'), mobile: 'title', cell: rfqCell(f) },
    {
      key: 'to', header: t('table.awardedTo'), width: 200, mobile: 'meta',
      cell: (r) => (
        <TwoLine
          value={f.pick(r.provider) || '—'}
          caption={<>{r.rating != null && <Rating value={r.rating} />} {t('table.ofOffers', { count: r.offersCount })}</>}
        />
      ),
    },
    {
      key: 'on', header: t('table.awardedOn'), width: 170, hideBelow: 'lg',
      cell: (r) => {
        const d = f.twin(r.awardedAt)
        return <TwoLine value={d.hijri} caption={d.gregorian} />
      },
    },
    {
      key: 'po', header: t('table.purchaseOrder'), width: 130, mobile: 'status',
      cell: (r) =>
        r.poId ? (
          <Badge variant="success" tone="soft" asChild>
            <Link href={`/purchase-orders/${r.poId}`} className="relative z-10 focus-visible:ring-[3px]"><bdi dir="ltr">{r.poId}</bdi></Link>
          </Badge>
        ) : (
          '—'
        ),
    },
    {
      key: 'saved', header: t('table.saved'), width: 120, hideBelow: 'lg',
      cell: (r) => <span className={r.saved > 0 ? 'type-price text-success' : 'type-price text-foreground'}><bdi>{f.money(r.saved)}</bdi></span>,
    },
  ]
  const menu = (r) => [
    { key: 'c', label: t('actions.viewComparison_proposed'), icon: 'arrow-swap-horizontal', onSelect: () => router.push(href(r)) },
    r.poId && { key: 'po', label: t('actions.openPo'), icon: 'document-text', onSelect: () => router.push(`/purchase-orders/${r.poId}`), tour: 'cmp-menu-po' },
  ].filter(Boolean)
  const onExport = () => {
    const head = [t('table.rfq'), t('table.awardedTo'), t('table.awardedOn'), t('table.purchaseOrder'), t('table.saved')]
    downloadCsv(toCsv([head, ...data.rows.map((r) => [r.id, f.pick(r.provider), r.awardedAt, r.poId ?? '', (r.saved / 100).toFixed(2)])]), 'compare-awarded.csv')
  }

  return (
    <>
      <ComparePageTop tab="awarded" onExport={onExport} />
      <StockFilters variant="mobile" {...filterProps} />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="cmp-kpis">
        <StatCard label={t('kpi.awarded')} icon="tick-circle" value={f.n(k.awarded)} delta={signed(k.awardedDelta, f.n)} caption={t('kpi.last90Days')} />
        <StatCard data-tour="cmp-kpi-saved" label={t('kpi.saved')} icon="wallet-money" value={f.money(k.saved)} delta={signed(k.savedDeltaPct != null ? Math.round(k.savedDeltaPct) : null, (v) => pct(v))} caption={t('kpi.vsLastPrice')} />
        <StatCard label={t('kpi.averageSaving')} icon="chart" value={k.avgSaving != null ? pct(k.avgSaving) : '—'} delta={signed(k.avgSavingDelta, pct)} caption={t('kpi.last90Days')} />
        <StatCard
          label={t('kpi.topProvider')} icon="shop"
          value={<span className="block truncate" title={f.pick(k.top?.name)}>{k.top ? f.pick(k.top.name) : '—'}</span>}
          delta={k.top ? f.n(k.top.count) : undefined}
          caption={k.top ? t('kpi.topProviderCaption', { count: f.n(k.top.count), total: f.n(k.top.total) }) : undefined}
          className="min-w-0 [&_.type-h2]:truncate"
        />
      </div>
      <StockFilters variant="desktop" {...filterProps} />
      <TableCard data-tour="cmp-table">
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.awarded')} rowHref={href}
              rowTour={(r, i) => (i === 0 ? 'cmp-awarded-row' : undefined)}
              rowLabel={(r) => `${ltr(r.id)} · ${f.pick(r.title)}`} actionsHeader={t('table.rowMenu')}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} />}
            />
            <TableFooter text={t('table.showing', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
    </>
  )
}
