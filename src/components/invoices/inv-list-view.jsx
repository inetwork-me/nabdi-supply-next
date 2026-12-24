'use client'

// Invoices list tabs (map §2.1 Sales 117:59 · §2.2 Purchases 117:1357 · §2.3 Payments 117:2162; 768 120:6628 /
// 120:7634 / 120:8298). Page top → 4 stats (same on every tab) → Filter Bar → table card (rows → invoice detail).
// Overlays in the URL: ?record=1[&invoice=<id>] (Record dialog), ?send=<id> (Send sheet), ?pay=<id> (Pay sheet).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { StatCard } from '@/components/nabdi/stat-card'
import { notify } from '@/components/nabdi/notify'
import {
  DIRECTIONS, PAGE_SIZE, PERIODS, PURCHASE_STATUSES, SALES_STATUSES, paymentDisplay, periodKey,
} from '@/lib/domain/invoices-view'
import { paginate } from '@/lib/domain/stock-views'
import { InvBadge, NoRows, RowMenu, TableFooter } from './parts'
import { InvPageTop } from './inv-frame'
import { InvEmpty } from './inv-states'
import { PaySheet } from './pay-sheet'
import { RecordDialog } from './record-dialog'
import { SendSheet } from './send-sheet'
import { LIST_DEFAULTS, useInvActions, useInvFormat, useInvQuery } from './use-invoices'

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

const DEV = process.env.NODE_ENV !== 'production'
const href = (id, q = '') => `/invoices/${encodeURIComponent(id)}${q}`

export function InvListView({ data }) {
  const f = useInvFormat()
  const { t } = f
  const tab = data.tab
  const query = useInvQuery(LIST_DEFAULTS)
  const router = useRouter()
  const actions = useInvActions()
  const q = query.get('q')
  const search = useDebouncedSearch(q === 'all' ? '' : q, (v) => query.set({ q: v }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  const sp = query.sp

  const recordOpen = sp.get('record') === '1'
  const recordInvoice = sp.get('invoice')
  const sendOpen = !!data.send && sp.get('send') === data.send.id
  const payOpen = !!data.pay && sp.get('pay') === data.pay.id

  const exportHref = (() => {
    const p = new URLSearchParams({ tab, locale: f.locale, period: data.filters.period })
    for (const k of ['q', 'branch', 'status']) if (data.filters[k] && data.filters[k] !== 'all') p.set(k, data.filters[k])
    return `/api/export/invoices?${p}`
  })()

  // ── cells ──
  const partyCell = (name, id) => <TwoLine value={f.pick(name) || '—'} caption={<bdi dir="ltr">{id}</bdi>} />
  const lineText = (r) => {
    if (!r.line) return '—'
    const product = f.pick(r.line.name)
    if (r.line.more > 0) return t('cells.lineSummaryMore_proposed', { product, count: r.line.more })
    return t('cells.lineSummary', { product, qty: f.n(r.line.qty), unit: f.unit(r.line.unit, r.line.qty) })
  }
  const dueLine = (r) => {
    if (r.display.key === 'paid') return r.paidAt ? t('cells.paidOn', { date: f.short(r.paidAt) }) : t('cells.due', { date: f.short(r.dueAt) })
    if (r.display.key === 'overdue') return t('cells.wasDue', { date: f.short(r.dueAt) })
    return t('cells.due', { date: f.short(r.dueAt) })
  }
  const sm = '[&>span:first-child]:type-body-sm'
  const statusCol = { key: 'status', header: t('table.status'), width: 160, mobile: 'status', cell: (r) => <InvBadge display={r.display} label={f.status(r.display)} /> }
  const totalCol = {
    key: 'total', header: t('table.total'), width: 160, mobile: 'amount',
    cell: (r) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money(r.total)}</bdi></span>,
  }

  let columns
  let rowItems
  if (tab === 'sales') {
    columns = [
      { key: 'party', header: t('table.buyerInvoice'), mobile: 'title', cell: (r) => partyCell(r.partyName, r.id) },
      { key: 'order', header: t('table.order'), width: 240, hideBelow: 'lg', cell: (r) => <TwoLine className={sm} value={t('cells.order', { id: f.ltr(r.orderId) })} caption={lineText(r)} /> },
      { key: 'date', header: t('table.date'), width: 170, hideBelow: 'lg', cell: (r) => <TwoLine className={sm} value={t('cells.issued', { date: f.short(r.issuedAt) })} caption={dueLine(r)} /> },
      statusCol, totalCol,
    ]
    rowItems = (r) => [
      { key: 'v', label: t('actions.viewInvoice_proposed'), icon: 'eye', onSelect: () => router.push(href(r.id)) },
      { key: 's', label: t('actions.sendInvoice'), icon: 'send-2', tour: 'inv-row-send', onSelect: () => query.set({ send: r.id }) },
      r.balance > 0 && { key: 'r', label: t('actions.recordPayment'), icon: 'wallet-money', tour: 'inv-row-record', onSelect: () => query.set({ record: 1, invoice: r.id }) },
      { key: 'p', label: t('actions.downloadPdf_proposed'), icon: 'document-download', tour: 'inv-row-pdf', onSelect: () => router.push(href(r.id, '?print=1')) },
    ].filter(Boolean)
  } else if (tab === 'purchases') {
    columns = [
      { key: 'party', header: t('table.providerInvoice'), mobile: 'title', cell: (r) => partyCell(r.partyName, r.number) },
      { key: 'po', header: t('table.po'), width: 240, hideBelow: 'lg', cell: (r) => <TwoLine className={sm} value={t('cells.po', { id: f.ltr(r.orderId) })} caption={r.orderTitle ? f.pick(r.orderTitle) : lineText(r)} /> },
      { key: 'date', header: t('table.date'), width: 170, hideBelow: 'lg', cell: (r) => <TwoLine className={sm} value={t('cells.received', { date: f.short(r.issuedAt) })} caption={dueLine(r)} /> },
      statusCol, totalCol,
    ]
    rowItems = (r) => [
      { key: 'v', label: t('actions.viewInvoice_proposed'), icon: 'eye', onSelect: () => router.push(href(r.id)) },
      r.balance > 0 && !r.pending && { key: 'p', label: t('actions.payInvoice_proposed'), icon: 'wallet-money', tour: 'inv-row-pay', onSelect: () => query.set({ pay: r.id }) },
      r.orderId && { key: 'o', label: t('actions.viewPo_proposed'), icon: 'document-text', tour: 'inv-row-po', onSelect: () => router.push(`/purchase-orders/${encodeURIComponent(r.orderId)}`) },
      { key: 'd', label: t('actions.downloadPdf_proposed'), icon: 'document-download', tour: 'inv-row-pdf', onSelect: () => router.push(href(r.id, '?print=1')) },
      DEV && r.pendingPaymentId && {
        key: 'c', label: t('dev_proposed.confirmTransfer'), icon: 'tick-circle', separatorBefore: true,
        onSelect: () => actions.confirm({ paymentId: r.pendingPaymentId, number: r.number }),
      },
    ].filter(Boolean)
  } else {
    columns = [
      { key: 'party', header: t('table.partyPayment'), mobile: 'title', cell: (r) => partyCell(r.partyName, r.id) },
      { key: 'method', header: t('table.method'), width: 220, hideBelow: 'lg', cell: (r) => <TwoLine className={sm} value={f.method(r.method)} caption={t('cells.forInvoice', { id: f.ltr(r.invoiceNumber) })} /> },
      { key: 'date', header: t('table.date'), width: 170, hideBelow: 'lg', cell: (r) => <span className="type-body-sm text-foreground">{`${f.short(r.at)} ${f.time(r.at)}`}</span> },
      {
        key: 'dir', header: t('table.direction'), width: 140, mobile: 'status',
        cell: (r) => {
          const d = paymentDisplay(r)
          return <Badge variant={d.tone} tone="soft">{d.key === 'transferring' ? t('status.transferring') : t(`direction.${d.key}`)}</Badge>
        },
      },
      {
        key: 'amount', header: t('table.amount'), width: 160, mobile: 'amount',
        cell: (r) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.signed(r.direction === 'out' ? -r.amount : r.amount)}</bdi></span>,
      },
    ]
    rowItems = (r) => [{ key: 'v', label: t('actions.viewInvoice_proposed'), icon: 'eye', onSelect: () => router.push(href(r.invoiceId)) }]
  }

  // ── filters ──
  const statuses = tab === 'payments' ? DIRECTIONS : tab === 'purchases' ? PURCHASE_STATUSES : SALES_STATUSES
  const statusOptions = tab === 'payments'
    ? [{ value: 'all', label: t('filters.inAndOut') }, ...statuses.map((s) => ({ value: s, label: t(`filters.${s}_proposed`) }))]
    : [{ value: 'all', label: t('filters.allStatuses') }, ...statuses.map((s) => ({ value: s, label: t(`filters.statuses_proposed.${s}`) }))]
  const searchKey = { sales: 'searchSales', purchases: 'searchPurchases', payments: 'searchPayments' }[tab]
  const filterProps = {
    search: { ...search, placeholder: t(`filters.${searchKey}`), shortcut: true },
    controls: [
      <ResponsiveSelect
        key="b" aria-label={t('filters.allBranches')} title={t('filters.allBranches')} value={data.filters.branch} onValueChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...data.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      <ResponsiveSelect
        key="p" aria-label={t('filters.periodLabel_proposed')} title={t('filters.periodLabel_proposed')} value={data.filters.period} onValueChange={(v) => query.set({ period: v })}
        options={PERIODS.map((p) => ({ value: p, label: t(`filters.period.${periodKey(p)}`) }))}
      />,
      <ResponsiveSelect
        key="s" aria-label={t('filters.statusLabel_proposed')} title={t('filters.statusLabel_proposed')} value={data.filters.status} onValueChange={(v) => query.set({ status: v })}
        options={statusOptions}
      />,
    ],
    slotClassNames: ['w-[170px]', 'w-[150px]', 'w-[170px]'],
    onReset: () => query.clear(),
    results: t(tab === 'payments' ? 'filters.payments' : 'filters.invoices', { count: data.rows.length }),
  }

  const empty = data.total === 0

  return (
    <>
      <InvPageTop
        tab={tab}
        exportHref={empty ? null : exportHref}
        onExport={() => notify.success(t('toasts.exported_proposed'))}
        onRecord={data.recordOptions.length ? () => query.set({ record: 1, invoice: null }) : undefined}
      />
      <Kpis k={data.kpis} f={f} />
      {empty ? (
        <InvEmpty tab={tab} />
      ) : (
        <>
          {/* 1024+: Desktop Filter Bar; below (the 768 frames): Mobile Filter Bar (search + filters sheet). */}
          <FilterBar mode="desktop" className="max-lg:hidden" {...filterProps} />
          <FilterBar mode="mobile" className="lg:hidden" {...filterProps} />
          <Card className="min-w-0 gap-4" data-tour="inv-table">
            {pg.total === 0 ? (
              <NoRows title={t('states.noResultsTitle_proposed')} description={t('states.noResultsBody_proposed')} onClear={() => query.clear()} />
            ) : (
              <>
                <DataTable
                  columns={columns} rows={pg.rows} caption={t(`tabs.${tab}`)}
                  rowHref={(r) => href(tab === 'payments' ? r.invoiceId : r.id)}
                  rowTour={(r) => (tab === 'payments' ? 'inv-row-payment' : (tab === 'sales' && r.balance > 0) || (tab === 'purchases' && r.balance > 0 && !r.pending) ? 'inv-row-open' : undefined)}
                  rowLabel={(r) => `${tab === 'purchases' ? r.number : r.id} · ${f.pick(r.partyName)}`}
                  actionsHeader={t('table.actions_proposed')}
                  rowActions={(r) => <RowMenu title={tab === 'purchases' ? r.number : r.id} items={rowItems(r)} />}
                />
                <TableFooter
                  text={t(tab === 'payments' ? 'table.summaryPayments' : 'table.summaryInvoices', { from: pg.from, to: pg.to, total: pg.total })}
                  page={pg.page} pages={pg.pages} hrefFor={query.hrefFor}
                />
              </>
            )}
          </Card>
        </>
      )}
      <RecordDialog
        options={data.recordOptions} invoiceId={recordInvoice} today={data.today} open={recordOpen}
        onOpenChange={(o) => !o && query.set({ record: null, invoice: null })}
      />
      <SendSheet form={data.send} open={sendOpen} onOpenChange={(o) => !o && query.set({ send: null })} />
      <PaySheet form={data.pay} open={payOpen} onOpenChange={(o) => !o && query.set({ pay: null })} />
    </>
  )
}

function Kpis({ k, f }) {
  const { t } = f
  let nearest = '—'
  if (k.nearestDueDays != null) {
    if (k.nearestDueDays < 0) nearest = t('kpi.nearestOverdue_proposed')
    else if (k.nearestDueDays === 0) nearest = t('kpi.nearestDueToday_proposed')
    else nearest = t('kpi.nearestDue', { days: k.nearestDueDays })
  }
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="inv-kpis">
      <StatCard
        label={t('kpi.owed')} icon="wallet-money" value={f.money(k.owedToYou)} delta={f.n(k.owedCount)} tone="secondary"
        caption={k.owedCount ? t('kpi.owedCount', { count: k.owedCount }) : t('kpi.owedNone_proposed')}
      />
      <StatCard
        label={t('kpi.overdue')} icon="danger" value={f.money(k.overdue)} delta={f.n(k.overdueCount)} tone="secondary"
        caption={k.overdueCount ? t('kpi.overdueCount', { count: k.overdueCount, days: k.oldestLateDays }) : t('kpi.overdueNone_proposed')}
      />
      <StatCard label={t('kpi.youOwe')} icon="receipt-2" value={f.money(k.youOwe)} delta={f.n(k.oweCount)} tone="secondary" caption={nearest} />
      <StatCard
        label={t('kpi.collected')} icon="tick-circle" value={f.money(k.received)} delta={f.n(k.receivedCount)} tone="secondary"
        caption={k.receivedCount ? t('kpi.collectedCount', { count: k.receivedCount }) : t('kpi.collectedNone_proposed')}
      />
    </div>
  )
}
