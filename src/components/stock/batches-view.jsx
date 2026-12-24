'use client'

// Stock › Batches tab (Figma AR 34:986 · EN 43:15483 · 768 41:7423 / 43:16769; map §3.2).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ltr } from '@/lib/domain/ids'
import { BATCH_STATUSES, PAGE_SIZE, batchProfit, paginate, toCsv } from '@/lib/domain/stock-views'
import { StockActionsProvider, StockPageTop, useStockActions } from './stock-frame'
import { StockEmpty } from './stock-states'
import { StockFilters, FilterSelect, useDebouncedSearch } from './stock-filters'
import { NoResults, RowMenu, TableCard, TableFooter, ToneBadge } from './stock-table'
import { BATCH_TONE, downloadCsv, useStockFormat, useStockQuery } from './use-stock'

const DEFAULTS = {}

export function BatchesView({ data }) {
  return (
    <StockActionsProvider form={data.form}>
      <BatchesInner data={data} />
    </StockActionsProvider>
  )
}

/** «+720 ر.س» success / «−760 ر.س» destructive. */
export function ProfitCell({ halalas, f }) {
  return (
    <span className={cn('type-label', halalas < 0 ? 'text-destructive' : halalas > 0 ? 'text-success' : 'text-foreground')}>
      <bdi>{f.money(halalas, { sign: 'always' })}</bdi>
    </span>
  )
}

function BatchesInner({ data }) {
  const f = useStockFormat(data.branches)
  const { t } = f
  const query = useStockQuery(DEFAULTS)
  const router = useRouter()
  const actions = useStockActions()
  const search = useDebouncedSearch(query.get('q') === 'all' ? '' : query.get('q'), (q) => query.set({ q }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE.batches)

  if (data.empty) {
    return (
      <>
        <StockPageTop tab="batches" showExport={false} />
        <StockEmpty />
      </>
    )
  }

  const filterProps = {
    search: { ...search, placeholder: t('filters.searchBatches'), shortcut: false },
    controls: [
      <FilterSelect
        key="b" label={t('filters.branch')} value={query.get('branch')} onChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...data.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      <FilterSelect
        key="s" label={t('filters.status')} tour="stock-filter-batch-status" value={query.get('status')} onChange={(v) => query.set({ status: v })}
        options={[{ value: 'all', label: t('filters.allStatuses') }, ...BATCH_STATUSES.map((s) => ({ value: s, label: t(`batchStatus.${s}`) }))]}
      />,
    ],
    slotClassNames: ['w-[180px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results: t('filters.resultsBatchesFefo', { count: data.rows.length, n: f.n(data.rows.length) }),
  }

  const caption = (r) => t('cells.batchCaption', { product: f.pick(r.product?.name), qty: f.n(r.qtyOnHand), unit: f.unit(r.product?.unit, r.qtyOnHand), branch: f.branch(r.branchId) })
  const menu = (r) => [
    { key: 'v', label: t('menu.viewProduct'), icon: 'eye', onSelect: () => router.push(`/stock/products/${r.productId}`) },
    { key: 'l', label: t('menu.listOnMarket'), icon: 'tag', tour: 'stock-menu-list', disabled: !r.live, onSelect: () => router.push(`/listings?sheet=new&product=${encodeURIComponent(r.productId)}&batch=${encodeURIComponent(r.id)}`) },
    { key: 'w', label: t('menu.writeOff'), icon: 'trash', variant: 'destructive', separatorBefore: true, disabled: !r.live || r.max <= 0, onSelect: () => actions.writeOff(r.id), tour: 'stock-menu-write-off' },
  ]

  // v1.5 tours: the first batch on this page that can still be listed and written off.
  const liveRow = pg.rows.find((r) => r.live && r.max > 0)

  const columns = [
    { key: 'batch', header: t('columns.batch'), mobile: 'title', cell: (r) => <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={caption(r)} /> },
    {
      key: 'cost', header: t('columns.costAndPrice'), width: 200, hideBelow: 'lg',
      cell: (r) => <TwoLine value={t('cells.cost', { amount: f.money2(r.costHalalas) })} caption={t('cells.price', { amount: f.money2(r.priceHalalas) })} />,
    },
    {
      key: 'expiry', header: t('columns.expiry'), width: 170, mobile: 'meta',
      cell: (r) => (r.expiry ? <TwoLine value={f.hijri(r.expiry)} caption={f.expiryCaption(r.daysToExpiry)} /> : <TwoLine value={t('cells.noExpiry')} caption="—" />),
    },
    { key: 'status', header: t('columns.status'), width: 130, mobile: 'status', cell: (r) => <ToneBadge tone={BATCH_TONE[r.status]}>{t(`batchStatus.${r.status}`)}</ToneBadge> },
    { key: 'profit', header: t('columns.expectedProfit'), width: 120, hideBelow: 'lg', cell: (r) => <ProfitCell halalas={batchProfit(r)} f={f} /> },
  ]

  const onExport = () => {
    const head = [t('columns.batch'), t('columns.product'), t('filters.branch'), t('columns.quantity'), t('addBatch.unitCost', { unit: '' }), t('addBatch.sellingPrice'), t('columns.expiry'), t('columns.status'), t('columns.expectedProfit')]
    const body = data.rows.map((r) => [r.id, f.pick(r.product?.name), f.branch(r.branchId), r.qtyOnHand, (r.costHalalas / 100).toFixed(2), (r.priceHalalas / 100).toFixed(2), r.expiry ?? '', t(`batchStatus.${r.status}`), (batchProfit(r) / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), 'stock-batches.csv')
  }

  return (
    <>
      <StockPageTop tab="batches" onExport={onExport} />
      <StockFilters variant="mobile" {...filterProps} />
      <StockFilters variant="desktop" {...filterProps} />
      <TableCard data-tour="stock-batches-table">
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.batches')}
              rowHref={(r) => `/stock/products/${r.productId}`} rowLabel={(r) => `${ltr(r.id)} · ${f.pick(r.product?.name)}`} actionsHeader={t('actions.more')}
              rowTour={(r) => (r === liveRow ? 'stock-batch-row' : undefined)}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} />}
            />
            <TableFooter text={t('pagination.showingBatches', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
    </>
  )
}
