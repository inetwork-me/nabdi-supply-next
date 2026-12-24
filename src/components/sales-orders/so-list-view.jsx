'use client'

// Sales orders list tabs (map §4.1 New 109:1773 · §4.2 In progress 109:2749 · §4.3 Completed 109:3559).
// Page top → KPIs → Filter Bar → table card (rows → detail; the ready row → Ship sheet `?ship=<id>`, as Figma).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { StatCard } from '@/components/nabdi/stat-card'
import { DEFAULT_PERIOD, PAGE_SIZE, PERIODS, reasonMessageKey } from '@/lib/domain/sales-orders-view'
import { paginate, toCsv } from '@/lib/domain/stock-views'
import { daysBetween, formatNumber } from '@/lib/format'
import { NoRows, RowMenu, SoBadge, TableFooter } from './parts'
import { SoPageTop } from './so-frame'
import { SoEmpty } from './so-states'
import { ShipSheet } from './ship-sheet'
import { downloadCsv, useSoActions, useSoFormat, useSoQuery } from './use-so'

const DEFAULTS = { period: DEFAULT_PERIOD }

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

/** Row actions by status (not designed; map §4.0 proposal). */
export function rowMenuItems(r, { f, router, actions, openShip }) {
  const { t } = f
  const buyer = f.pick(r.buyerName)
  const href = (q = '') => `/sales-orders/${encodeURIComponent(r.id)}${q}`
  const items = []
  if (r.actions.accept) items.push({ key: 'a', label: t('actions.accept'), icon: 'tick-circle', onSelect: () => actions.accept({ id: r.id, buyer, dueAt: r.dueAt }) })
  if (r.actions.decline) items.push({ key: 'd', label: t('actions.decline'), icon: 'close-circle', onSelect: () => router.push(href('?decline=1')) })
  if (r.actions.markReady) items.push({ key: 'r', label: t('actions.markReady_proposed'), icon: 'box-tick', onSelect: () => actions.ready({ id: r.id, buyer }) })
  if (r.actions.ship) items.push({ key: 's', label: t('actions.ship'), icon: 'truck-fast', onSelect: openShip })
  if (r.actions.print) items.push({ key: 'p', label: t('actions.printWaybill_proposed'), icon: 'printer', onSelect: () => router.push(href('?print=1')) })
  if (r.actions.deliver) items.push({ key: 'l', label: t('actions.markDelivered_proposed'), icon: 'tick-circle', onSelect: () => actions.deliver({ id: r.id, buyer }) })
  items.push({ key: 'v', label: t('actions.viewOrder'), icon: 'eye', onSelect: () => router.push(href()), separatorBefore: items.length > 0 })
  if (r.whatsapp) items.push({ key: 'm', label: t('actions.messageBuyer'), icon: 'message', onSelect: () => window.open(r.whatsapp, '_blank', 'noopener,noreferrer') })
  if (r.actions.cancel) items.push({ key: 'c', label: t('actions.cancelOrder_proposed'), icon: 'close-circle', variant: 'destructive', separatorBefore: true, onSelect: () => router.push(href('?cancel=1')) })
  return items
}

export function SoListView({ data }) {
  const f = useSoFormat(data.branches)
  const { t } = f
  const tab = data.tab
  const query = useSoQuery(DEFAULTS)
  const router = useRouter()
  const actions = useSoActions()
  const q = query.get('q')
  const search = useDebouncedSearch(q === 'all' ? '' : q, (v) => query.set({ q: v }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  const shipOpen = !!data.ship && query.sp.get('ship') === data.ship.id

  const dateCell = (r) => {
    if (tab === 'new') {
      const l1 = f.isToday(r.createdAt, data.today)
        ? t('cells.receivedToday', { time: f.time(r.createdAt) })
        : t('cells.receivedOn', { date: f.hijri(r.createdAt), time: f.time(r.createdAt) })
      return <TwoLine value={l1} caption={t('cells.dueBy', { date: f.hijri(r.dueAt) })} className="[&>span:first-child]:type-body-sm" />
    }
    if (tab === 'inProgress') {
      if (r.status === 'shipped') {
        const days = daysBetween(r.shippedAt.slice(0, 10), data.today)
        const ago = t('cells.ago.days', { n: Math.max(1, days) })
        const arrives = r.expectedAt ?? r.dueAt
        const l2 = arrives === data.today ? t('cells.arrivesToday', { date: f.hijri(arrives) }) : t('cells.arrives', { date: f.hijri(arrives) })
        return <TwoLine value={t('cells.shippedAgo', { ago })} caption={l2} className="[&>span:first-child]:type-body-sm" />
      }
      const l1 = f.isYesterday(r.acceptedAt, data.today)
        ? t('cells.acceptedYesterday', { time: f.time(r.acceptedAt) })
        : t('cells.acceptedOn', { date: f.hijri(r.acceptedAt), time: f.time(r.acceptedAt) })
      return <TwoLine value={l1} caption={t('cells.arrives', { date: f.hijri(r.dueAt) })} className="[&>span:first-child]:type-body-sm" />
    }
    if (r.status === 'delivered') {
      const inv = { paid: 'cells.invoicePaid', sent: 'cells.invoiceSent_proposed', pending: 'cells.invoicePending_proposed', issued: 'cells.invoiceIssued_proposed', partlyPaid: 'cells.invoicePartlyPaid_proposed', overdue: 'cells.invoiceOverdue_proposed' }[r.invoice]
      const terms = r.paymentTerms === 'net-30' ? `${t('cells.paidTerms')} | ` : ''
      return <TwoLine value={t('cells.deliveredOn', { date: f.short(r.deliveredAt) })} caption={`${terms}${t(inv)}`} className="[&>span:first-child]:type-body-sm" />
    }
    if (r.status === 'declined') {
      const rs = r.declineReason
      const reason = rs?.key ? t(`declineDialog.reasons.${reasonMessageKey(rs.key)}`) : rs?.text ?? f.pick(rs?.label)
      return <TwoLine value={t('cells.declinedOn', { date: f.short(r.declinedAt) })} caption={reason || '—'} className="[&>span:first-child]:type-body-sm" />
    }
    return <TwoLine value={`${t('status.cancelled_proposed')} ${f.short(r.cancelledAt)}`} caption="—" className="[&>span:first-child]:type-body-sm" />
  }

  const columns = [
    { key: 'buyer', header: t('cols.buyer'), mobile: 'title', cell: (r) => <TwoLine value={f.pick(r.buyerName)} caption={<bdi dir="ltr">{r.id}</bdi>} /> },
    {
      key: 'products', header: t('cols.products'), width: 220, hideBelow: 'lg',
      cell: (r) => <TwoLine value={f.products(r.products)} caption={f.names(r.products)} className="[&>span:first-child]:type-body-sm" />,
    },
    { key: 'date', header: t('cols.date'), width: 190, hideBelow: 'lg', cell: dateCell },
    { key: 'status', header: t('cols.status'), width: 150, mobile: 'status', cell: (r) => <SoBadge display={r.display} label={f.status(r.display)} /> },
    {
      key: 'total', header: t('cols.total'), width: 140, mobile: 'amount',
      cell: (r) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money2(r.totalHalalas)}</bdi></span>,
    },
  ]

  const onExport = () => {
    const head = [t('cols.buyer'), 'ID', t('cols.products'), t('cols.date'), t('cols.status'), t('cols.total')]
    const body = data.rows.map((r) => [f.pick(r.buyerName), r.id, f.products(r.products), (r.endAt ?? r.createdAt ?? '').slice(0, 10), f.status(r.display), (r.totalHalalas / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), `sales-orders-${tab}.csv`)
  }

  const filterProps = {
    search: { ...search, placeholder: t('filters.search'), shortcut: true },
    controls: [
      <ResponsiveSelect
        key="b" data-tour="so-filter-branch" aria-label={t('filters.allBranches')} title={t('filters.allBranches')} value={query.get('branch')} onValueChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...data.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      tab === 'completed' && (
        <ResponsiveSelect
          key="p" data-tour="so-filter-period" aria-label={t('filters.period.label')} title={t('filters.period.label')} value={query.get('period')} onValueChange={(v) => query.set({ period: v })}
          options={PERIODS.map((p) => ({ value: p, label: t(p === '30' ? 'filters.period.last30' : p === '90' ? 'filters.period.last90_proposed' : 'filters.period.all_proposed') }))}
        />
      ),
      <ResponsiveSelect
        key="s" data-tour="so-filter-status" aria-label={t('filters.allStatuses')} title={t('filters.allStatuses')} value={query.get('status')} onValueChange={(v) => query.set({ status: v })}
        options={[{ value: 'all', label: t('filters.allStatuses') }, ...data.statuses.map((s) => ({ value: s, label: f.status({ key: s, hours: 2 }) }))]}
      />,
    ].filter(Boolean),
    slotClassNames: tab === 'completed' ? ['w-[180px]', 'w-[160px]', 'w-[170px]'] : ['w-[180px]', 'w-[190px]'],
    onReset: () => query.clear(),
    results: t('filters.results', { count: data.rows.length }),
  }

  const filtered = [...query.sp.keys()].some((k) => !['page', 'ship', 'state'].includes(k))
  const emptyTitle = { inProgress: 'states.noProgressTitle_proposed', completed: 'states.noCompletedTitle_proposed' }[tab]
  const designedEmpty = data.empty || (tab === 'new' && data.total === 0 && !filtered)

  return (
    <>
      <SoPageTop tab={tab} onExport={designedEmpty ? undefined : onExport} />
      <Kpis k={data.kpis} f={f} zero={data.empty} />
      {designedEmpty ? (
        <SoEmpty />
      ) : (
        <>
          {/* 1024+: Desktop Filter Bar; below (the 768 frames): Mobile Filter Bar (search + filters sheet). */}
          <FilterBar mode="desktop" className="max-lg:hidden" {...filterProps} />
          <FilterBar mode="mobile" className="lg:hidden" {...filterProps} />
          <Card className="min-w-0 gap-4">
            {pg.total === 0 ? (
              filtered ? <NoRows title={t('states.noResultsTitle_proposed')} onClear={() => query.clear()} /> : <NoRows title={t(emptyTitle)} />
            ) : (
              <>
                <DataTable
                  columns={columns} rows={pg.rows} caption={t(`tabs.${tab}`)}
                  rowHref={(r) => (tab === 'inProgress' && r.actions.ship ? query.hrefFor({ ship: r.id }) : `/sales-orders/${encodeURIComponent(r.id)}`)}
                  rowTour={(r, i) => (r.actions.accept ? 'so-row-new' : r.actions.markReady ? 'so-row-prepare' : r.actions.deliver ? 'so-row-shipped' : r.actions.ship ? 'so-row-ready' : i === 0 ? 'so-row-first' : undefined)}
                  rowLabel={(r) => `${r.id} · ${f.pick(r.buyerName)}`}
                  actionsHeader={t('cols.actions')}
                  rowActions={(r) => <RowMenu title={r.id} items={rowMenuItems(r, { f, router, actions, openShip: () => query.set({ ship: r.id }) })} />}
                />
                <TableFooter text={t('pager', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
              </>
            )}
          </Card>
        </>
      )}
      <ShipSheet form={data.ship} open={shipOpen} onOpenChange={(o) => !o && query.set({ ship: null })} />
    </>
  )
}

function Kpis({ k, f, zero }) {
  const { t } = f
  const z = (v) => (zero ? 0 : v)
  const sales = k.sales
  const delta = !zero && sales.deltaPct != null ? `${sales.deltaPct > 0 ? '+' : sales.deltaPct < 0 ? '−' : ''}${Math.abs(Math.round(sales.deltaPct))}%` : undefined
  const avg = zero || k.avgAcceptHours == null ? '—' : t('kpi.hours', { value: formatNumber(k.avgAcceptHours, { decimals: 1 }) })
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="so-kpis">
      <StatCard
        label={t('kpi.new')} icon="receipt-2" value={f.n(z(k.newCount))} delta={f.n(z(k.newCount))} tone="warning"
        caption={t('kpi.urgent', { count: z(k.urgent) })}
      />
      <StatCard
        label={t('kpi.inProgress')} icon="truck-fast" value={f.n(z(k.inProgress))} delta={f.n(z(k.inProgress))} tone="secondary"
        caption={t('kpi.ready', { count: z(k.ready) })}
      />
      <StatCard
        label={t('kpi.sales30')} icon="money" value={f.money(z(sales.net))} delta={delta}
        tone={sales.deltaPct > 0 ? 'success' : sales.deltaPct < 0 ? 'destructive' : 'secondary'} caption={t('kpi.vsPrev')}
      />
      <StatCard
        label={t('kpi.acceptTime')} icon="clock" value={avg} delta={f.n(k.targetHours)} tone="secondary"
        caption={t('kpi.target', { hours: k.targetHours })}
      />
    </div>
  )
}
