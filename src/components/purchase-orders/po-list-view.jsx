'use client'

// Purchase orders list tabs (map §4.1 In progress 72:59 · §4.2 Awaiting approval 72:1384 · §4.3 Completed 72:2162).
// KPIs → Filter Bar → table card (rows → detail; approvable rows → Approve dialog `?approve=`).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { StatCard } from '@/components/nabdi/stat-card'
import { DEFAULT_PERIOD, PAGE_SIZE, PERIODS, RECEIVABLE } from '@/lib/domain/purchase-orders'
import { paginate, toCsv } from '@/lib/domain/stock-views'
import { ApproveDialog, CancelPoDialog, usePoActions } from './approve-dialog'
import { NoRows, RowMenu, StatusBadge, TableFooter } from './parts'
import { PoPageTop } from './po-frame'
import { PoEmpty } from './po-states'
import { downloadCsv, usePoFormat, usePoQuery } from './use-po'

const DEFAULTS = { period: DEFAULT_PERIOD }

/** Repeat a past order: a new RFQ from its RFQ, else prefilled with its first line (the RFQ module supports both). */
export function repeatHref(r) {
  if (r.rfqId) return `/rfq/new?from=${encodeURIComponent(r.rfqId)}`
  if (r.firstLine) return `/rfq/new?product=${encodeURIComponent(r.firstLine.productId)}&qty=${r.firstLine.qty}`
  return '/rfq/new'
}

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

export function PoListView({ data }) {
  const f = usePoFormat(data.branches)
  const { t } = f
  const tab = data.tab
  const query = usePoQuery(DEFAULTS)
  const router = useRouter()
  const { sendBack, submit } = usePoActions()
  const [cancelId, setCancelId] = React.useState(null)
  const q = query.get('q')
  const search = useDebouncedSearch(q === 'all' ? '' : q, (v) => query.set({ q: v }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  const approveId = query.sp.get('approve')
  const approveRow = approveId ? data.rows.find((r) => r.id === approveId && r.approval?.canApprove) ?? null : null

  if (data.empty) {
    return (
      <>
        <PoPageTop tab={tab} />
        <PoEmpty />
      </>
    )
  }

  const openApprove = (id) => query.set({ approve: id })
  const closeApprove = () => query.set({ approve: null })

  const menu = (r) => {
    const items = [{ key: 'o', label: t('actions.openOrder_proposed'), icon: 'eye', onSelect: () => router.push(`/purchase-orders/${r.id}`), tour: 'po-open' }]
    if (r.approval?.canApprove) {
      items.push({ key: 'a', label: t('actions.approveOrder'), icon: 'tick-circle', onSelect: () => openApprove(r.id) })
      items.push({ key: 'b', label: t('actions.sendBack_proposed'), icon: 'arrow-swap-horizontal', onSelect: () => sendBack(r.id), tour: 'po-send-back' })
    }
    if (r.status === 'draft') {
      items.push({ key: 's', label: t('actions.resubmit_proposed'), icon: 'send-2', onSelect: () => submit(r.id), tour: 'po-resubmit-menu' })
      items.push({ key: 'c', label: t('actions.cancelOrder_proposed'), icon: 'close-circle', variant: 'destructive', onSelect: () => setCancelId(r.id), tour: 'po-cancel' })
    }
    if (RECEIVABLE.includes(r.status)) items.push({ key: 'r', label: t('actions.receiveShipment'), icon: 'truck-fast', onSelect: () => router.push(`/receiving/${r.id}`), tour: 'po-receive-menu' })
    if (tab === 'completed' && r.status !== 'cancelled') items.push({ key: 'p', label: t('actions.repeatOrder_proposed'), icon: 'repeat', onSelect: () => router.push(repeatHref(r)), tour: 'po-repeat' })
    return items
  }

  const deliveryCell = (r) => {
    if (tab === 'completed') {
      if (r.status === 'cancelled') return <TwoLine value={f.hijri(r.endAt)} caption={t('table.dash')} />
      return <TwoLine value={f.hijri(r.endAt)} caption={r.lateDays ? t('table.late', { days: r.lateDays }) : t('table.onTime')} />
    }
    if (tab === 'approval') return <TwoLine value={f.hijri(r.expectedAt)} caption={r.deliversIn != null ? t('table.deliversIn', { days: r.deliversIn }) : t('table.dash')} />
    return <TwoLine value={f.hijri(r.expectedAt)} caption={f.relative(r.relDays)} />
  }
  const outcomeText = (r) => {
    const o = r.outcome
    if (!o?.kind) return f.source(r)
    if (o.kind === 'cancelled') return o.reason ? t('table.cancelledReason', { reason: f.pick(o.reason) }) : t('status.cancelled')
    if (o.kind === 'invoicePaid') return t('table.invoicePaid')
    if (o.kind === 'issue') return f.pick(o.text)
    return t('table.receipt', { id: o.id })
  }
  const productsCaption = (r) => (tab === 'completed' ? outcomeText(r) : f.source(r, { cart: tab === 'approval' }))

  const columns = [
    {
      key: 'po', header: t('table.po'), mobile: 'title',
      cell: (r) => <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={f.pick(r.provider)} />,
    },
    {
      key: 'products', header: t('table.products'), width: 200, mobile: 'meta',
      cell: (r) => <TwoLine value={f.products(r.products, r.title, { titled: tab === 'approval' })} caption={productsCaption(r)} className="[&>span:first-child]:type-body-sm" />,
    },
    { key: 'delivery', header: t('table.delivery'), width: 170, hideBelow: 'lg', cell: deliveryCell },
    { key: 'status', header: t('table.status'), width: 130, mobile: 'status', cell: (r) => <StatusBadge status={r.display} label={f.status(r.display)} /> },
    {
      key: 'total', header: t('table.totalWithVat'), width: 120, hideBelow: 'lg', mobile: 'amount',
      cell: (r) => <span className="type-price text-foreground whitespace-nowrap"><bdi>{f.money2(r.totalHalalas)}</bdi></span>,
    },
  ]

  const onExport = () => {
    const head = [t('table.po'), t('detail.provider.title'), t('table.products'), t('table.delivery'), t('table.status'), t('table.totalWithVat')]
    const body = data.rows.map((r) => [r.id, f.pick(r.provider), f.products(r.products, r.title), r.expectedAt ?? '', f.status(r.display), (r.totalHalalas / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), `purchase-orders-${tab}.csv`)
  }

  const period = query.get('period')
  const filterProps = {
    search: { ...search, placeholder: t('filters.search'), shortcut: true },
    controls: [
      <ResponsiveSelect
        key="b" aria-label={t('filters.allBranches')} title={t('filters.allBranches')} value={query.get('branch')} onValueChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...data.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      <ResponsiveSelect
        key="p" aria-label={t('filters.last90Days')} title={t('filters.last90Days')} value={period} onValueChange={(v) => query.set({ period: v })}
        options={PERIODS.map((p) => ({ value: p, label: t(p === '30' ? 'filters.last30Days_proposed' : p === '90' ? 'filters.last90Days' : 'filters.thisYear_proposed') }))}
      />,
      <ResponsiveSelect
        key="s" aria-label={t('filters.allStatuses')} title={t('filters.allStatuses')} value={query.get('status')} onValueChange={(v) => query.set({ status: v })}
        options={[{ value: 'all', label: t('filters.allStatuses') }, ...data.statuses.map((s) => ({ value: s, label: f.status(s) }))]}
      />,
    ],
    slotClassNames: ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results: t('filters.results', { count: data.rows.length }),
  }

  // v1.4 tours (purchase-orders.track): an order on its way, else the first one that opens its detail page.
  const trackRow = tab === 'inProgress' ? (pg.rows.find((x) => x.status === 'shipped') ?? pg.rows.find((x) => !x.approval?.canApprove)) : null
  const emptyTitle = { inProgress: 'states.emptyInProgress_proposed', approval: 'states.emptyApproval_proposed', completed: 'states.emptyCompleted_proposed' }[tab]
  // v1.5 tours: an approvable order over my limit (approveOverLimit), a finished order to repeat / open its invoice.
  const approvableRow = pg.rows.find((x) => x.approval?.canApprove && !x.approval?.overLimit) ?? pg.rows.find((x) => x.approval?.canApprove)
  const overLimitRow = pg.rows.find((x) => x.approval?.canApprove && x.approval?.overLimit)
  const doneRow = tab === 'completed' ? pg.rows.find((x) => x.status !== 'cancelled') : null
  const filtered = [...query.sp.keys()].some((k) => !['page', 'approve'].includes(k))

  return (
    <>
      <PoPageTop tab={tab} onExport={onExport} />
      <Kpis tab={tab} k={data.kpis} f={f} />
      {/* 1024+: Desktop Filter Bar; below (the 768 frames): Mobile Filter Bar (search + filters sheet). */}
      <FilterBar mode="desktop" className="max-lg:hidden" {...filterProps} />
      <FilterBar mode="mobile" className="lg:hidden" {...filterProps} />
      <Card className="min-w-0 gap-4" data-tour="po-table">
        {pg.total === 0 ? (
          filtered ? <NoRows title={t('states.noResults_proposed')} onClear={() => query.clear()} /> : <NoRows title={t(emptyTitle)} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t(`tabs.${tab}`)}
              rowHref={(r) => (r.approval?.canApprove ? query.hrefFor({ approve: r.id }) : `/purchase-orders/${r.id}`)}
              rowLabel={(r) => `${r.id} · ${f.pick(r.provider)}`}
              actionsHeader={t('actions.more')}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} />}
              rowTour={(r) => (r === pg.rows.find((x) => x.status === 'draft') ? 'po-row-draft' : r === approvableRow ? 'po-row-approve' : r === overLimitRow ? 'po-row-over-limit' : r === trackRow ? 'po-row-track' : r === doneRow ? 'po-row-completed' : undefined)}
            />
            <TableFooter text={t('table.showing', { from: pg.from, to: pg.to, count: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </Card>
      <CancelPoDialog poId={cancelId} onOpenChange={(o) => !o && setCancelId(null)} />
      <ApproveDialog row={approveRow} limitHalalas={data.limitHalalas} branches={data.branches} open={!!approveRow} onOpenChange={(o) => !o && closeApprove()} />
    </>
  )
}

function Kpis({ tab, k, f }) {
  const { t } = f
  const neutral = (v) => (v == null ? undefined : v)
  let cards
  if (tab === 'inProgress') {
    const oneBranch = k.arrivingBranchIds.length === 1
    cards = [
      <StatCard key="1" label={t('kpi.ordersInProgress')} icon="box" value={f.n(k.count)} delta={f.n(k.shipped)} caption={t('kpi.onTheWayCaption', { count: f.n(k.shipped) })} />,
      <StatCard key="2" label={t('kpi.valueInProgress')} icon="wallet-money" value={f.money(k.valueHalalas)} delta={f.n(k.count)} caption={t('kpi.withVat')} />,
      <StatCard
        key="3" label={t('kpi.arrivingToday')} icon="truck-fast" value={f.n(k.arriving)} delta={f.n(k.arriving)}
        caption={oneBranch ? f.branchShort(k.arrivingBranchIds[0]) : k.arriving ? t('kpi.branchesCaption_proposed', { count: k.arrivingBranchIds.length }) : undefined}
      />,
      <StatCard
        key="4" label={t('kpi.onTimeDelivery')} icon="calendar-tick" value={k.onTimePct == null ? '—' : f.pct(k.onTimePct)}
        delta={neutral(k.onTimeDelta == null ? null : f.signedPct(k.onTimeDelta))} tone={k.onTimeDelta > 0 ? 'success' : k.onTimeDelta < 0 ? 'destructive' : 'secondary'} caption={t('kpi.last90Days')}
      />,
    ]
  } else if (tab === 'approval') {
    cards = [
      <StatCard
        key="1" data-tour="po-kpi-awaiting" label={t('kpi.awaitingYourApproval')} icon="timer-1" value={f.n(k.count)} delta={f.n(k.count)}
        caption={k.overLimit ? t('kpi.overLimitCaption', { count: k.overLimit }) : t('kpi.allWithinLimit_proposed')}
      />,
      <StatCard key="2" label={t('kpi.theirValue')} icon="wallet-money" value={f.money(k.valueHalalas)} delta={f.n(k.count)} caption={t('kpi.withVat')} />,
      <StatCard key="3" label={t('kpi.approvalLimit')} icon="shield-tick" value={k.limitHalalas == null ? '—' : f.money(k.limitHalalas)} delta="—" caption={t('kpi.perOrder')} />,
      <StatCard
        key="4" label={t('kpi.oldestWaiting')} icon="calendar-tick" value={k.oldest ? t('kpi.daysWaiting', { days: k.oldest.days }) : '—'}
        delta={k.oldest ? f.n(k.oldest.days) : undefined} caption={k.oldest ? <bdi dir="ltr">{k.oldest.id}</bdi> : undefined}
      />,
    ]
  } else {
    cards = [
      <StatCard
        key="1" label={t('kpi.completedOrders')} icon="tick-circle" value={f.n(k.count)} delta={f.signed(k.countDelta)}
        tone={k.countDelta > 0 ? 'success' : 'secondary'} caption={t('kpi.last90Days')}
      />,
      <StatCard
        key="2" label={t('kpi.purchasesValue')} icon="wallet-money" value={f.money(k.valueHalalas)}
        delta={k.valueDeltaPct == null ? undefined : f.signedPct(k.valueDeltaPct)} tone="secondary" caption={t('kpi.withVat')}
      />,
      <StatCard
        key="3" label={t('kpi.arrivedOnTime')} icon="calendar-tick" value={k.onTimePct == null ? '—' : f.pct(k.onTimePct)}
        delta={k.onTimeDelta == null ? undefined : f.signedPct(k.onTimeDelta)} tone={k.onTimeDelta > 0 ? 'success' : k.onTimeDelta < 0 ? 'destructive' : 'secondary'}
        caption={t('kpi.onOfAll', { on: f.n(k.onTime), all: f.n(k.received) })}
      />,
      <StatCard key="4" label={t('kpi.withReceivingNotes')} icon="danger" value={f.n(k.withNotes)} delta={f.n(k.withNotes)} tone={k.withNotes ? 'warning' : 'secondary'} caption={t('kpi.shortagesOrDamage')} />,
    ]
  }
  return <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="po-kpis">{cards}</div>
}
