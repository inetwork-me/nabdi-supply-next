'use client'

// Stock › Movements tab (Figma AR 36:2163 · EN 43:20038 · 768 43:7526 / 43:21232; map §3.4).
// The period preset («آخر 30 يوم») that Figma puts in a Date Field is a DS Select (lead decision).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { MOVEMENT_TYPES, PAGE_SIZE, PERIODS, paginate, toCsv } from '@/lib/domain/stock-views'
import { formatNumber } from '@/lib/format'
import { StockActionsProvider, StockPageTop } from './stock-frame'
import { StockDocSheet } from './stock-doc-sheet'
import { StockEmpty } from './stock-states'
import { StockFilters, FilterSelect, useDebouncedSearch } from './stock-filters'
import { NoResults, RowMenu, TableCard, TableFooter, ToneBadge } from './stock-table'
import { MOVEMENT_TONE, downloadCsv, useStockFormat, useStockQuery } from './use-stock'

const DEFAULTS = { period: '30' }
const PERIOD_KEY = { 7: 'last7Days', 30: 'last30Days', 90: 'last90Days', all: 'allTime' }
/** Module route a movement's reference opens (detail routes belong to those modules). */
/** Where a movement's reference opens (detail pages since Waves 3–4). */
const REF_ROUTE = {
  purchaseOrder: (id) => `/purchase-orders/${encodeURIComponent(id)}`,
  receipt: (id) => `/receiving/receipts?grn=${encodeURIComponent(id)}`,
  return: (id) => `/receiving/returns?ret=${encodeURIComponent(id)}`,
  salesOrder: (id) => `/sales-orders/${encodeURIComponent(id)}`,
}

export function MovementsView({ data }) {
  return (
    <StockActionsProvider form={data.form}>
      <MovementsInner data={data} />
    </StockActionsProvider>
  )
}

function MovementsInner({ data }) {
  const f = useStockFormat(data.branches)
  const { t } = f
  const query = useStockQuery(DEFAULTS)
  const router = useRouter()
  const search = useDebouncedSearch(query.get('q') === 'all' ? '' : query.get('q'), (q) => query.set({ q }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE.movements)

  if (data.empty) {
    return (
      <>
        <StockPageTop tab="movements" showExport={false} />
        <StockEmpty />
      </>
    )
  }

  const filterProps = {
    search: { ...search, placeholder: t('filters.searchMovements'), shortcut: false },
    controls: [
      <FilterSelect
        key="b" label={t('filters.branch')} value={query.get('branch')} onChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...data.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      <FilterSelect
        key="p" label={t('filters.period')} tour="stock-movements-period" value={query.get('period')} onChange={(v) => query.set({ period: v })}
        options={PERIODS.map((p) => ({ value: p, label: t(`filters.${PERIOD_KEY[p]}`) }))}
      />,
      <FilterSelect
        key="t" label={t('filters.type')} value={query.get('type')} onChange={(v) => query.set({ type: v })} tour="stock-movements-type"
        options={[{ value: 'all', label: t('filters.allMovements') }, ...MOVEMENT_TYPES.map((s) => ({ value: s, label: t(`movements.types.${s}`) }))]}
      />,
    ],
    slotClassNames: ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results: t('filters.resultsMovements', { count: data.rows.length, n: f.n(data.rows.length) }),
  }

  const party = (m) => {
    const p = m.party
    if (!p) return '—'
    if (p.kind === 'writeOff') return t('movements.refs.writeOff', { reason: f.pick(p.reason) })
    if (p.kind === 'manual') return t('movements.refs.manual')
    if (p.kind === 'import') return t('movements.refs.import')
    return f.pick(p.text)
  }
  // A receipt written by «أضف تشغيلة» or an Excel import shows «إضافة يدوية» (display only; stored type stays `receive`).
  const shownType = (m) => (m.manual ? 'manual' : m.type)
  const qtyCell = (m) => {
    if (m.type === 'reserve') return <span className="type-label-sm text-foreground tabular-nums">{formatNumber(Math.abs(m.qty))}</span>
    const s = m.qty > 0 ? `+${formatNumber(m.qty)}` : `−${formatNumber(Math.abs(m.qty))}`
    return (
      <span className={cn('type-label-sm tabular-nums', m.qty > 0 ? 'text-success' : 'text-destructive')}>
        <bdi dir="ltr">{s}</bdi>
      </span>
    )
  }
  // Orders, receipts and returns open their own pages; stock documents open the read-only document sheet (?doc=).
  const openRef = (m) => {
    if (REF_ROUTE[m.refType] && m.refId) router.push(REF_ROUTE[m.refType](m.refId))
    else if (m.refType === 'stockDoc' && data.stockDocs?.[m.docId]) query.set({ doc: m.docId, page: pg.page })
  }
  const hasRef = (m) => (REF_ROUTE[m.refType] && m.refId) || (m.refType === 'stockDoc' && !!data.stockDocs?.[m.docId])
  // v1.4 tours: the first row on this page that opens a stock document (write-off, adjustment, transfer, by hand).
  const docRow = pg.rows.find((m) => m.refType === 'stockDoc' && !!data.stockDocs?.[m.docId])
  // v1.5 tours: the first row on this page that opens its purchase order (a receipt against an order).
  const refRow = pg.rows.find((m) => m.refType === 'purchaseOrder' && !!m.refId)
  const docId = query.get('doc')
  const doc = docId !== 'all' ? data.stockDocs?.[docId] ?? null : null
  const menu = (m) => [
    hasRef(m) && { key: 'r', label: t('menu.openReference'), icon: 'document-text', onSelect: () => openRef(m) },
    { key: 'v', label: t('menu.viewProduct'), icon: 'eye', onSelect: () => router.push(`/stock/products/${m.productId}`) },
  ].filter(Boolean)

  const columns = [
    {
      key: 'product', header: t('columns.productAndBatch'), mobile: 'title',
      cell: (m) => <TwoLine value={f.pick(m.product?.name)} caption={<><bdi dir="ltr">{m.batchId}</bdi> · {f.branch(m.branchId)}</>} />,
    },
    { key: 'ref', header: t('columns.reference'), width: 200, hideBelow: 'lg', cell: (m) => <TwoLine value={<bdi dir="ltr">{m.refId ?? '—'}</bdi>} caption={party(m)} /> },
    { key: 'date', header: t('columns.date'), width: 170, hideBelow: 'lg', mobile: 'meta', cell: (m) => <TwoLine value={f.hijri(m.at)} caption={f.time(m.at)} /> },
    { key: 'type', header: t('columns.type'), width: 130, mobile: 'status', cell: (m) => <ToneBadge tone={MOVEMENT_TONE[shownType(m)]}>{t(`movements.types.${shownType(m)}`)}</ToneBadge> },
    { key: 'qty', header: t('columns.quantity'), width: 120, mobile: 'amount', cell: qtyCell },
  ]

  const onExport = () => {
    const head = [t('columns.date'), t('columns.type'), t('columns.product'), t('columns.batch'), t('filters.branch'), t('columns.reference'), t('columns.quantity')]
    const body = data.rows.map((m) => [m.at, t(`movements.types.${shownType(m)}`), f.pick(m.product?.name), m.batchId, f.branch(m.branchId), `${m.refId ?? ''} ${party(m)}`.trim(), m.qty])
    downloadCsv(toCsv([head, ...body]), 'stock-movements.csv')
  }

  return (
    <>
      <StockPageTop tab="movements" onExport={onExport} />
      <StockFilters variant="mobile" {...filterProps} />
      <StockFilters variant="desktop" {...filterProps} />
      <TableCard data-tour="stock-movements-table">
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.movements')} actionsHeader={t('actions.more')}
              rowTour={(m) => (m === docRow ? 'stock-doc-row' : m === refRow ? 'stock-ref-row' : undefined)}
              rowActions={(m) => <RowMenu title={m.refId ?? m.batchId} items={menu(m)} />}
            />
            <TableFooter text={t('pagination.showingMovements', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
      <StockDocSheet open={!!doc} onOpenChange={(open) => !open && query.set({ doc: null, page: pg.page })} doc={doc} f={f} />
    </>
  )
}
