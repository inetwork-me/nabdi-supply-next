'use client'

// RFQ › My RFQs tab (Figma AR 53:59 · EN 65:7004 · 768 62:4556 / 65:8796; map §2.1).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Icon } from '@/components/icons'
import { StatCard } from '@/components/nabdi/stat-card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { TableFooter } from '@/components/stock/stock-table'
import { StockFilters, FilterSelect, useDebouncedSearch } from '@/components/stock/stock-filters'
import { paginate, toCsv } from '@/lib/domain/stock-views'
import { formatPercent } from '@/lib/money'
import { ltr } from '@/lib/domain/ids'
import { DEFAULT_PERIOD, MINE_STATUSES, PAGE_SIZE, PERIODS, statusKey } from '@/lib/domain/rfq'
import { RfqPageTop, RowMenu, TableCard } from './rfq-frame'
import { RfqEmpty } from './states'
import { STATUS_TONE, downloadCsv, useRfqFormat, useRfqQuery } from './use-rfq'

const DEFAULTS = { period: DEFAULT_PERIOD }
const signedPct = (v) => (v == null ? undefined : `${v > 0 ? '+' : v < 0 ? '−' : ''}${formatPercent(Math.abs(v), { locale: 'en' })}`)

export function rowHref(r) {
  return r.status === 'draft' ? `/rfq/new?draft=${encodeURIComponent(r.id)}` : `/rfq/${encodeURIComponent(r.id)}`
}

export function NoResults({ onClear, title }) {
  const f = useRfqFormat()
  return (
    <Empty
      icon="search-normal-1"
      title={title ?? f.t('states.noResults_proposed')}
      action={
        <Button variant="outline" onClick={onClear}>
          <Icon name="refresh" size={16} />
          {f.t('actions.clearFilters')}
        </Button>
      }
    />
  )
}

/** Filter Bar props shared by the two tabs (Search · Branch · Period · Status · Clear). */
export function useRfqFilters({ query, branches, statusOptions, count }) {
  const f = useRfqFormat()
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
        key="p" label={t('filters.period')} value={query.get('period')} onChange={(v) => query.set({ period: v })}
        options={PERIODS.map((p) => ({ value: p, label: t(`options.period.${p}`) }))}
      />,
      <FilterSelect
        key="s" label={t('filters.status')} value={query.get('status')} onChange={(v) => query.set({ status: v })}
        options={[{ value: 'all', label: t('filters.allStatuses') }, ...statusOptions]}
      />,
    ],
    slotClassNames: ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results: t('filters.results', { count: f.n(count) }),
  }
}

export function MyRfqsView({ data }) {
  const f = useRfqFormat()
  const { t } = f
  const router = useRouter()
  const query = useRfqQuery(DEFAULTS)
  const filterProps = useRfqFilters({
    query, branches: data.branches, count: data.rows.length,
    statusOptions: MINE_STATUSES.map((s) => ({ value: s, label: t(`status.${statusKey(s)}`) })),
  })
  if (data.empty) return <RfqEmpty tab="mine" />
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  // v1.2 tours: the newest request (highest id, e.g. the one just sent) gets the `rfq-list-newest` hook.
  const newestId = data.rows.reduce((m, r) => (r.status !== 'draft' && String(r.id) > String(m ?? '') ? r.id : m), null)
  // v1.4 tours: the newest draft (rfq.draft) and the first open request with offers, else sent (rfq.track / rfq.close).
  const draftId = data.rows.reduce((m, r) => (r.status === 'draft' && String(r.id) > String(m ?? '') ? r.id : m), null)
  const openId = (pg.rows.find((r) => r.status === 'offers-in') ?? pg.rows.find((r) => r.status === 'sent'))?.id
  // v1.5 tours: the first awarded request with a purchase order (rfq.openPo).
  const awardedId = pg.rows.find((r) => r.status === 'awarded' && r.poId)?.id
  const rowTour = (r) => (r.id === awardedId ? 'rfq-row-awarded' : r.id === newestId ? 'rfq-list-newest' : r.id === draftId ? 'rfq-row-draft' : r.id === openId ? 'rfq-row-open' : undefined)
  const k = data.kpis

  const scopeText = (r) => {
    if (r.source === 'assistant') return t('row.scopeAssistant')
    if (r.scope === 'selected') return r.invitedCount ? t('row.scopeProviders', { count: f.n(r.invitedCount) }) : t('row.scopeSelected')
    return t('row.scopeMarket')
  }
  const caption = (r) =>
    r.status === 'closed' && !r.wonProvider
      ? t('row.captionNoScope', { title: f.pick(r.title), products: f.products(r.productsCount) })
      : t('row.caption', { title: f.pick(r.title), products: f.products(r.productsCount), scope: scopeText(r) })

  const offersCell = (r) => {
    if (r.status === 'draft') return <TwoLine value={t('row.empty')} caption={t('row.notSentYet')} />
    if (!r.offersCount) return <TwoLine value={t('row.noOffersYet')} caption={t('row.waitingReplies')} />
    if (r.status === 'awarded' || r.status === 'closed')
      return <TwoLine value={f.offers(r.offersCount)} caption={r.wonProvider ? t('row.wonBy', { provider: f.pick(r.wonProvider) }) : t('row.notAwarded')} />
    return <TwoLine value={f.offers(r.offersCount)} caption={r.bestTotal != null ? <bdi>{t('row.bestTotal', { amount: f.money(r.bestTotal) })}</bdi> : null} />
  }
  const edited = (r) => {
    if (r.editedDays == null) return t('row.empty')
    if (r.editedDays <= 0) return t('row.edited', { when: t('row.today_proposed') })
    if (r.editedDays === 1) return t('row.edited', { when: t('row.yesterday') })
    return t('row.edited', { when: t('row.daysAgo_proposed', { days: f.days(r.editedDays) }) })
  }
  const closeCell = (r) => {
    if (r.status === 'draft') return <TwoLine value={t('row.empty')} caption={edited(r)} />
    if (r.status === 'awarded')
      return (
        <TwoLine
          value={f.hijri(r.awardedAt ?? r.closesAt)}
          caption={r.poId ? <Link href={`/purchase-orders/${r.poId}`} className="relative z-10 text-inherit underline-offset-2 hover:underline"><bdi dir="ltr">{r.poId}</bdi></Link> : null}
        />
      )
    if (r.status === 'closed') return <TwoLine value={f.hijri(r.closesAt)} caption={r.wonProvider ? (r.received ? t('row.orderReceived') : t('row.wonBy', { provider: f.pick(r.wonProvider) })) : t('row.endedNoAward')} />
    return <TwoLine value={f.hijri(r.closesAt)} caption={r.daysLeft < 0 ? t('row.windowClosed') : f.daysLeft(r.daysLeft)} />
  }

  const menu = (r) => [
    r.status === 'draft'
      ? { key: 'e', label: t('menu_proposed.editDraft'), icon: 'edit-2', onSelect: () => router.push(rowHref(r)) }
      : { key: 'v', label: t('menu_proposed.view'), icon: 'eye', onSelect: () => router.push(rowHref(r)) },
    r.status === 'offers-in' && { key: 'c', label: t('menu_proposed.compare'), icon: 'arrow-swap-horizontal', onSelect: () => router.push(`/compare/${r.id}`), tour: 'rfq-menu-compare' },
    r.poId && { key: 'po', label: t('menu_proposed.openPo'), icon: 'document-text', onSelect: () => router.push(`/purchase-orders/${r.poId}`), tour: 'rfq-menu-po' },
    (r.status === 'sent' || r.status === 'offers-in') && { key: 'x', label: t('menu_proposed.close'), icon: 'close-circle', variant: 'destructive', separatorBefore: true, onSelect: () => router.push(`/rfq/${r.id}?close=1`), tour: 'rfq-menu-close' },
  ].filter(Boolean)

  const columns = [
    { key: 'rfq', header: t('table.rfq'), mobile: 'title', cell: (r) => <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={caption(r)} /> },
    { key: 'offers', header: t('table.offers'), width: 200, mobile: 'meta', cell: offersCell },
    { key: 'close', header: t('table.offersClose'), width: 170, hideBelow: 'lg', cell: closeCell },
    { key: 'status', header: t('table.status'), width: 130, mobile: 'status', cell: (r) => <Badge variant={STATUS_TONE[r.status]} tone="soft">{t(`status.${statusKey(r.status)}`)}</Badge> },
    { key: 'value', header: t('table.estValue'), width: 120, hideBelow: 'lg', cell: (r) => <span className="type-price text-foreground"><bdi>{f.money(r.estimate)}</bdi></span> },
  ]

  const onExport = () => {
    const head = [t('table.rfq'), t('table.offers'), t('table.offersClose'), t('table.status'), t('table.estValue')]
    const body = data.rows.map((r) => [r.id, r.offersCount, r.closesAt ?? '', t(`status.${statusKey(r.status)}`), (r.estimate / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), 'rfqs.csv')
  }

  return (
    <>
      <RfqPageTop tab="mine" onExport={onExport} />
      {/* 768: the filter bar comes before the stats (frame order). */}
      <StockFilters variant="mobile" {...filterProps} />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="rfq-kpis">
        <StatCard data-tour="rfq-kpi-open" label={t('kpi.openRfqs')} icon="document-text" value={f.n(k.open)} delta={k.closingWeek ? f.n(k.closingWeek) : undefined} caption={k.closingWeek ? t('kpi.closingThisWeek', { count: f.n(k.closingWeek) }) : undefined} />
        <StatCard label={t('kpi.offersReceived')} icon="calendar-tick" trend="up" value={f.n(k.offers30)} delta={k.offers7 ? `+${f.n(k.offers7)}` : undefined} caption={t('kpi.last30Days')} />
        <StatCard label={t('kpi.averageSaving')} icon="wallet-money" trend="up" value={k.avgSaving != null ? formatPercent(k.avgSaving, { locale: 'en' }) : '—'} delta={signedPct(k.avgSavingDelta)} tone={k.avgSavingDelta != null && k.avgSavingDelta < 0 ? 'destructive' : undefined} caption={t('kpi.vsLastPrice')} />
        <StatCard label={t('kpi.awaitingAward')} icon="tick-circle" value={f.n(k.awaiting)} delta={k.awaitingPast ? f.n(k.awaitingPast) : undefined} caption={t('kpi.readyToCompare')} />
      </div>
      <StockFilters variant="desktop" {...filterProps} />
      <TableCard data-tour="rfq-table">
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.mine')} rowHref={rowHref} rowTour={rowTour}
              rowLabel={(r) => `${ltr(r.id)} · ${f.pick(r.title)}`} actionsHeader={t('actions.more')}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} label={t('actions.more')} />}
            />
            <TableFooter text={t('table.showing', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
    </>
  )
}
