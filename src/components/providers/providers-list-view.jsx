'use client'

// Providers list tabs (map §4.1 I buy from 140:59 · §4.2 They buy from me 140:1364 · §4.3 Nabdi directory 140:2171).
// Page top → 4 stats → Filter Bar → table card (rows → /providers/[id]) · Invite sheet `?invite=1`.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { StatCard } from '@/components/nabdi/stat-card'
import { toCsv, riyals } from '@/lib/csv'
import { DEFAULT_PERIOD, PAGE_SIZE, PERIODS, SUPPLIER_STATUSES, BUYER_STATUSES } from '@/lib/domain/providers-view'
import { paginate } from '@/lib/domain/stock-views'
import { ltr } from '@/lib/domain/ids'
import { NoRows, RowMenu, StarText, StatusBadge, TableFooter } from './parts'
import { ProvidersPageTop } from './providers-frame'
import { ProvidersEmpty } from './providers-states'
import { InviteSheet } from './invite-sheet'
import { downloadCsv, useProviderActions, useProvidersFormat, useProvidersQuery } from './use-providers'

const DEFAULTS = { period: DEFAULT_PERIOD, covers: '1' }

/** Search field state that commits to the URL 300 ms after typing stops. */
function useDebouncedSearch(value, commit) {
  const [text, setText] = React.useState(value ?? '')
  const [seen, setSeen] = React.useState(value ?? '')
  if ((value ?? '') !== seen) {
    setSeen(value ?? '')
    setText(value ?? '')
  }
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const onChange = (e) => {
    const v = typeof e === 'string' ? e : (e?.target?.value ?? '')
    setText(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => commit(v.trim()), 300)
  }
  return { value: text, onChange }
}

const money = (r, tab) => (tab === 'suppliers' ? r.purchasesHalalas : r.salesHalalas)

export function ProvidersListView({ data }) {
  const f = useProvidersFormat()
  const { t } = f
  const tab = data.tab
  const query = useProvidersQuery(DEFAULTS)
  const router = useRouter()
  const actions = useProviderActions()
  const q = query.get('q')
  const search = useDebouncedSearch(q === 'all' ? '' : q, (v) => query.set({ q: v }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  const inviteOpen = query.sp.get('invite') === '1'
  const period = data.period
  const periodText = t(`filters.period.${period === 'm6' ? 'm6' : `${period}_proposed`}`)
  const moneyHeader = tab === 'suppliers'
    ? (period === 'm6' ? t('table.purchases6') : t('kpi.purchasesIn_proposed', { period: periodText }))
    : (period === 'm6' ? t('table.sales6') : t('kpi.salesIn_proposed', { period: periodText }))

  const href = (r) => `/providers/${encodeURIComponent(r.id)}`
  const menu = (r) => {
    const name = f.pick(r.name)
    const items = [{ key: 'v', label: t('actions.viewProvider_proposed'), icon: 'eye', onSelect: () => router.push(href(r)) }]
    if (tab !== 'buyers') items.push({ key: 'r', label: t('actions.requestPrices'), icon: 'document-text', onSelect: () => router.push(`/rfq/new?provider=${encodeURIComponent(r.id)}`) })
    if (tab === 'suppliers') {
      items.push(
        r.preferred
          ? { key: 'p', label: t('actions.removePreferred_proposed'), icon: 'heart', separatorBefore: true, onSelect: () => actions.preferred({ providerId: r.id, name, preferred: false }) }
          : { key: 'p', label: t('actions.addPreferred_proposed'), icon: 'heart-tick', separatorBefore: true, onSelect: () => actions.preferred({ providerId: r.id, name, preferred: true }) },
      )
    }
    return items
  }

  const nameCol = { key: 'name', header: t(tab === 'buyers' ? 'table.buyer' : 'table.provider'), mobile: 'title', cell: (r) => <TwoLine value={f.pick(r.name)} caption={f.cityCategory(r)} /> }
  const moneyCol = {
    key: 'money', header: moneyHeader, width: 190, mobile: 'amount',
    cell: (r) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money2(money(r, tab))}</bdi></span>,
  }
  const twoSm = '[&>span:first-child]:type-body-sm'
  let columns
  if (tab === 'suppliers') {
    columns = [
      nameCol,
      {
        key: 'dealings', header: t('table.dealings'), width: 190, hideBelow: 'lg',
        cell: (r) => r.poCount
          ? <TwoLine className={twoSm} value={t('cells.pos', { count: r.poCount })} caption={t('cells.lastPo', { id: ltr(r.lastPoId) })} />
          : <span className="type-body-sm text-muted-foreground">{t('cells.noDealings_proposed')}</span>,
      },
      {
        key: 'perf', header: t('table.performance'), width: 150, hideBelow: 'lg',
        cell: (r) => <TwoLine className={twoSm} value={r.rating == null ? '—' : <StarText text={t('cells.rating', { rating: f.rating(r.rating) })} />} caption={r.onTimePct == null ? null : t('cells.onTime', { pct: f.pct(r.onTimePct) })} />,
      },
      { key: 'status', header: t('table.status'), width: 130, mobile: 'status', cell: (r) => <StatusBadge status={r.status} /> },
      moneyCol,
    ]
  } else if (tab === 'buyers') {
    columns = [
      nameCol,
      {
        key: 'dealings', header: t('table.dealings'), width: 170, hideBelow: 'lg',
        cell: (r) => r.soCount
          ? <TwoLine className={twoSm} value={t('cells.sos', { count: r.soCount })} caption={t('cells.lastSo', { id: ltr(r.lastSoId) })} />
          : <span className="type-body-sm text-muted-foreground">{t('cells.noDealings_proposed')}</span>,
      },
      {
        key: 'pay', header: t('table.payment'), width: 210, hideBelow: 'lg',
        cell: (r) => r.overdue.count
          ? <TwoLine className={twoSm} value={t('cells.hasOverdue')} caption={t('cells.overdueDetail', { days: r.overdue.days, amount: f.money2(r.overdue.balance) })} />
          : <TwoLine className={twoSm} value={r.avgPayDays == null ? t('cells.payNoData_proposed') : t('cells.paysWithin', { days: r.avgPayDays })} caption={t('cells.noOverdue')} />,
      },
      { key: 'status', header: t('table.status'), width: 130, mobile: 'status', cell: (r) => <StatusBadge status={r.status} /> },
      moneyCol,
    ]
  } else {
    columns = [
      nameCol,
      {
        key: 'sells', header: t('table.sells'), width: 220, hideBelow: 'lg',
        cell: (r) => <TwoLine className={twoSm} value={f.pick(r.sells) || '—'} caption={r.covers ? t('cells.covers', { count: r.covers }) : null} />,
      },
      {
        key: 'rating', header: t('table.ratingDelivery'), width: 170, hideBelow: 'lg',
        cell: (r) => <TwoLine className={twoSm} value={r.rating == null ? '—' : <StarText text={t('cells.rating', { rating: f.rating(r.rating) })} />} caption={r.deliveryDays == null ? null : t('cells.deliversIn', { days: r.deliveryDays })} />,
      },
      {
        key: 'verified', header: t('table.verification'), width: 170, mobile: 'status',
        cell: (r) => <Badge variant={r.verified ? 'success' : 'secondary'} tone="soft">{t(r.verified ? 'status.verified' : 'status.inReview')}</Badge>,
      },
      { key: 'listed', header: t('table.listed'), width: 130, mobile: 'amount', cell: (r) => <span className="type-label tabular-nums text-foreground">{f.n(r.listedCount)}</span> },
    ]
  }

  const onExport = () => {
    const head = columns.map((c) => c.header)
    const body = data.rows.map((r) => {
      const name = f.pick(r.name)
      if (tab === 'suppliers') return [name, r.poCount, r.rating ?? '', t(`status.${r.status}`), riyals(r.purchasesHalalas)]
      if (tab === 'buyers') return [name, r.soCount, r.avgPayDays ?? '', t(`status.${r.status}`), riyals(r.salesHalalas)]
      return [name, f.pick(r.sells), r.rating ?? '', t(r.verified ? 'status.verified' : 'status.inReview'), r.listedCount]
    })
    downloadCsv(toCsv(head, body), `providers-${tab}.csv`)
  }

  const cityOptions = [{ value: 'all', label: t('filters.allCities') }, ...data.cities.map((c) => ({ value: c.value, label: f.pick(c.label) }))]
  const controls = [
    <ResponsiveSelect key="c" aria-label={t('filters.allCities')} title={t('filters.allCities')} value={query.get('city')} onValueChange={(v) => query.set({ city: v })} options={cityOptions} />,
  ]
  if (tab === 'directory') {
    controls.push(
      <ResponsiveSelect
        key="cv" data-tour="prov-filter-covers" aria-label={t('filters.coversMine')} title={t('filters.coversMine')} value={query.get('covers')} onValueChange={(v) => query.set({ covers: v })}
        options={[{ value: '1', label: t('filters.coversMine') }, { value: '0', label: t('filters.allProviders_proposed') }]}
      />,
    )
  } else {
    const statuses = tab === 'suppliers' ? SUPPLIER_STATUSES : BUYER_STATUSES
    controls.push(
      <ResponsiveSelect
        key="p" data-tour="prov-filter-period" aria-label={t('filters.periodLabel_proposed')} title={t('filters.periodLabel_proposed')} value={query.get('period')} onValueChange={(v) => query.set({ period: v })}
        options={PERIODS.map((p) => ({ value: p, label: t(`filters.period.${p === 'm6' ? 'm6' : `${p}_proposed`}`) }))}
      />,
      <ResponsiveSelect
        key="s" data-tour="prov-filter-status" aria-label={t('filters.allStatuses')} title={t('filters.allStatuses')} value={query.get('status')} onValueChange={(v) => query.set({ status: v })}
        options={[{ value: 'all', label: t('filters.allStatuses') }, ...statuses.map((s) => ({ value: s, label: t(`status.${s}`) }))]}
      />,
    )
  }
  const filterProps = {
    search: { ...search, placeholder: t(tab === 'suppliers' ? 'filters.searchProvider' : tab === 'buyers' ? 'filters.searchBuyer_proposed' : 'filters.searchDirectory'), shortcut: true },
    controls,
    slotClassNames: tab === 'directory' ? ['w-[180px]', 'w-[200px]'] : ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results: tab === 'buyers' ? t('filters.buyersCount_proposed', { count: data.rows.length }) : t('filters.providers', { count: data.rows.length }),
  }

  const filtered = [...query.sp.keys()].some((k) => !['page', 'invite', 'state'].includes(k))
  const designedEmpty = data.empty || (tab !== 'directory' && data.total === 0 && !filtered)
  const summary = tab === 'buyers' ? 'table.summaryBuyers_proposed' : 'table.summaryProviders'

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <ProvidersPageTop tab={tab} onExport={designedEmpty ? undefined : onExport} onInvite={() => query.set({ invite: 1 })} />
      <Kpis data={data} f={f} periodText={periodText} />
      {designedEmpty ? (
        <ProvidersEmpty tab={tab} />
      ) : (
        <>
          <FilterBar mode="desktop" className="max-lg:hidden" {...filterProps} />
          <FilterBar mode="mobile" className="lg:hidden" {...filterProps} />
          <Card className="min-w-0 gap-4">
            {pg.total === 0 ? (
              <NoRows onClear={() => query.clear()} />
            ) : (
              <>
                <DataTable
                  columns={columns} rows={pg.rows} caption={t(`tabs.${tab}`)}
                  rowHref={href} rowLabel={(r) => f.pick(r.name)}
                  rowTour={(r) => (tab === 'suppliers' ? (r.preferred ? 'prov-row-preferred' : 'prov-row-regular') : tab === 'buyers' ? (r.alsoSupplier ? undefined : 'prov-row-buyer') : 'prov-row-directory')}
                  actionsHeader={t('table.actions_proposed')}
                  rowActions={(r) => <RowMenu title={f.pick(r.name)} items={menu(r)} />}
                />
                <TableFooter text={t(summary, { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
              </>
            )}
          </Card>
        </>
      )}
      <InviteSheet open={inviteOpen} onOpenChange={(o) => !o && query.set({ invite: null })} />
    </div>
  )
}

function Kpis({ data, f, periodText }) {
  const { t } = f
  const k = data.kpis
  const z = data.empty
  const v = (x) => (z ? 0 : x)
  const m6 = data.period === 'm6'
  let cards
  if (data.tab === 'suppliers') {
    cards = [
      { tour: 'prov-kpi-suppliers', label: t('kpi.suppliers'), icon: 'profile-2-user', value: f.n(v(k.count)), delta: f.n(v(k.preferred)), caption: t('kpi.preferredCount', { count: v(k.preferred) }) },
      {
        label: m6 ? t('kpi.purchases6') : t('kpi.purchasesIn_proposed', { period: periodText }), icon: 'shopping-cart', value: f.money(v(k.purchases)),
        delta: !z && k.topTwoPct != null ? f.pct(k.topTwoPct) : undefined, caption: !z && k.topTwoPct != null ? t('kpi.topTwoShare', { pct: f.pct(k.topTwoPct) }) : null,
      },
      {
        label: t('kpi.onTime'), icon: 'truck-fast', value: !z && k.onTimePct != null ? f.pct(k.onTimePct) : '—',
        delta: !z && k.shipments ? f.n(k.shipments) : undefined, caption: !z && k.shipments ? t('kpi.fromShipments', { count: k.shipments }) : t('kpi.noShipments_proposed'),
      },
      {
        label: t('kpi.yourAvgRating'), icon: 'star-1', value: !z && k.avgRating != null ? <StarText text={`★ ${f.rating(k.avgRating)}`} /> : '—',
        delta: !z && k.ratingsCount ? f.n(k.ratingsCount) : undefined, caption: !z && k.ratingsCount ? t('kpi.ratingsFromYou', { count: k.ratingsCount }) : t('kpi.noRatings_proposed'),
      },
    ]
  } else if (data.tab === 'buyers') {
    const d = k.deltaPct
    cards = [
      { label: t('kpi.buyers'), icon: 'profile-2-user', value: f.n(v(k.count)), delta: !z && k.newThisMonth ? f.n(k.newThisMonth) : undefined, caption: !z && k.newThisMonth ? t('kpi.newThisMonth', { count: k.newThisMonth }) : t('kpi.noNew_proposed') },
      {
        label: m6 ? t('kpi.sales6') : t('kpi.salesIn_proposed', { period: periodText }), icon: 'money', value: f.money(v(k.sales)),
        delta: !z && d != null ? `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}%` : undefined,
        tone: d > 0 ? 'success' : d < 0 ? 'destructive' : 'secondary',
        caption: !z && d != null ? t('kpi.vsPrevious') : t('kpi.firstPeriod_proposed'),
      },
      {
        label: t('kpi.returning'), icon: 'heart-tick', value: f.n(v(k.returning)),
        delta: !z && k.returningPct != null ? f.pct(k.returningPct) : undefined, caption: !z && k.returningPct != null ? t('kpi.returningShare', { pct: f.pct(k.returningPct) }) : null,
      },
      {
        label: t('kpi.avgPayDays'), icon: 'clock', value: !z && k.avgPayDays != null ? t('kpi.days', { days: Math.round(k.avgPayDays) }) : '—',
        delta: f.n(k.termsDays), caption: !z && k.avgPayDays != null ? t('kpi.yourTerms', { days: k.termsDays }) : t('kpi.noPaid_proposed'),
      },
    ]
  } else {
    cards = [
      { label: t('kpi.onNabdi'), icon: 'shop', value: f.n(v(k.count)), delta: f.n(v(k.cities)), caption: t('kpi.inCities', { count: v(k.cities) }) },
      { tour: 'prov-kpi-cover', label: t('kpi.cover'), icon: 'box', value: f.n(v(k.cover)), delta: f.n(v(k.cover)), caption: t('kpi.coverHint') },
      { label: t('kpi.verified'), icon: 'shield-tick', value: f.n(v(k.verified)), delta: !z && k.verifiedPct != null ? f.pct(k.verifiedPct) : undefined, caption: t('kpi.verifiedHint') },
      { label: t('kpi.near'), icon: 'location', value: f.n(v(k.near)), delta: f.n(k.nearDays), caption: t('kpi.nearHint', { city: f.pick(data.orgCity) }) },
    ]
  }
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="prov-kpis">
      {cards.map((c) => (
        <StatCard key={c.label} label={c.label} icon={c.icon} value={c.value} delta={c.delta} tone={c.tone ?? 'secondary'} caption={c.caption} data-tour={c.tour} />
      ))}
    </div>
  )
}
