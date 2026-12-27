'use client'

// Stock › Products tab (Figma AR 31:60 · EN 43:12991 · 768 41:6627 / 43:14387; map §3.1).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ProductImage } from '@/components/nabdi/product-image'
import { StatCard } from '@/components/nabdi/stat-card'
import { formatPercent } from '@/lib/money'
import { ltr } from '@/lib/domain/ids'
import { categoryIcon } from '@/lib/domain/market-view'
import { PAGE_SIZE, PRODUCT_STATUSES, paginate, toCsv } from '@/lib/domain/stock-views'
import { StockActionsProvider, StockPageTop, useStockActions } from './stock-frame'
import { StockEmpty } from './stock-states'
import { StockFilters, FilterSelect, useDebouncedSearch } from './stock-filters'
import { NoResults, RowMenu, TableCard, TableFooter, ToneBadge } from './stock-table'
import { PRODUCT_TONE, downloadCsv, useStockFormat, useStockQuery } from './use-stock'

const DEFAULTS = {}

export function ProductsView({ data }) {
  return (
    <StockActionsProvider form={data.form}>
      <ProductsInner data={data} />
    </StockActionsProvider>
  )
}

function ProductsInner({ data }) {
  const f = useStockFormat(data.branches)
  const { t } = f
  const query = useStockQuery(DEFAULTS)
  const router = useRouter()
  const actions = useStockActions()
  const search = useDebouncedSearch(query.get('q') === 'all' ? '' : query.get('q'), (q) => query.set({ q }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE.products)
  const k = data.kpis

  if (data.empty) {
    return (
      <>
        <StockPageTop tab="products" showExport={false} />
        <StockEmpty />
      </>
    )
  }

  const category = query.get('category')
  const catObj = data.categories.find((c) => c.en === category)
  const filterProps = {
    search: { ...search, placeholder: t('filters.searchProducts'), shortcut: false },
    controls: [
      <FilterSelect
        key="b" label={t('filters.branch')} value={query.get('branch')} onChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...data.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      <FilterSelect
        key="s" label={t('filters.status')} value={query.get('status')} onChange={(v) => query.set({ status: v })}
        options={[{ value: 'all', label: t('filters.allStatuses') }, ...PRODUCT_STATUSES.map((s) => ({ value: s, label: t(`productStatus.${s}`) }))]}
      />,
      <FilterSelect
        key="c" label={t('filters.category')} tour="stock-filter-category" value={category} onChange={(v) => query.set({ category: v })}
        options={[{ value: 'all', label: t('filters.allCategories') }, ...data.categories.map((c) => ({ value: c.en, label: f.pick(c) }))]}
      />,
    ],
    slotClassNames: ['w-[180px]', 'w-[160px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results: t('filters.resultsProducts', { count: data.rows.length, n: f.n(data.rows.length) }),
    chips: catObj ? [{ key: 'cat', label: f.pick(catObj), onRemove: () => query.set({ category: null }) }] : [],
    onClearAll: () => query.set({ category: null }),
  }

  const menu = (r) => [
    { key: 'v', label: t('menu.viewProduct'), icon: 'eye', onSelect: () => router.push(`/stock/products/${r.id}`) },
    { key: 'a', label: t('menu.addBatch'), icon: 'add', onSelect: () => actions.addBatch(r.id), tour: 'stock-menu-add-batch' },
    { key: 'q', label: t('menu.requestQuotes'), icon: 'document-text', onSelect: () => router.push(`/rfq?productId=${r.id}`) },
    { key: 'e', label: t('menu.editProduct'), icon: 'edit-2', onSelect: () => actions.editProduct(r.id) },
  ]

  const columns = [
    {
      key: 'product', header: t('columns.product'), mobile: 'title',
      // The code moves to its own SKU column from md up; the phone card keeps it in the caption.
      cell: (r) => (
        <TwoLine
          // v1.6 Table Row «Show thumb» (Figma 244:67570 / 244:68482 · EN 247:101829 / 247:102741).
          thumb={<ProductImage image={r.image} alt={f.pick(r.name)} icon={categoryIcon(r.category)} iconSize={16} className="size-9 rounded-md" />}
          value={f.pick(r.name)}
          caption={
            <>
              <span className="md:hidden">{t('cells.codeCategory', { code: ltr(r.code), category: f.pick(r.category) })}</span>
              <span className="hidden md:inline">{f.pick(r.category)}</span>
            </>
          }
        />
      ),
    },
    {
      key: 'sku', header: t('columns.sku'), width: 150, hideBelow: 'md',
      cell: (r) => <bdi dir="ltr" className="type-body-sm whitespace-nowrap text-foreground">{r.code}</bdi>,
    },
    { key: 'stock', header: t('columns.stock'), width: 200, mobile: 'meta', cell: (r) => <TwoLine value={f.qtyUnit(r.onHand, r.unit)} caption={f.batchCount(r.batchCount)} /> },
    {
      key: 'expiry', header: t('columns.nearestExpiry'), width: 170, hideBelow: 'lg',
      cell: (r) => (r.nearestExpiry ? <TwoLine value={f.hijri(r.nearestExpiry)} caption={f.expiryCaption(r.daysToNearest)} /> : <TwoLine value={t('cells.noExpiry')} caption="—" />),
    },
    { key: 'status', header: t('columns.status'), width: 130, mobile: 'status', cell: (r) => <ToneBadge tone={PRODUCT_TONE[r.status]}>{t(`productStatus.${r.status}`)}</ToneBadge> },
    { key: 'value', header: t('columns.value'), width: 120, hideBelow: 'lg', mobile: 'amount', cell: (r) => <span className="type-label text-foreground"><bdi>{f.money(r.valueHalalas)}</bdi></span> },
  ]

  const onExport = () => {
    const head = [t('columns.product'), 'SKU', t('filters.category'), t('columns.stock'), t('columns.nearestExpiry'), t('columns.status'), t('columns.value')]
    const body = data.rows.map((r) => [f.pick(r.name), r.code, f.pick(r.category), f.qtyUnit(r.onHand, r.unit), r.nearestExpiry ?? '', t(`productStatus.${r.status}`), (r.valueHalalas / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), `stock-products.csv`)
  }

  const kpis = (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="stock-kpis">
      <StatCard
        label={t('kpi.stockValue')} icon="box" value={f.money(k.valueHalalas)} trend={k.valueDeltaPct >= 0 ? 'up' : 'down'}
        delta={k.valueDeltaPct != null ? formatPercent(k.valueDeltaPct, { locale: 'en' }).replace(/^(?=\d)/, '+') : undefined} caption={t('kpi.atCost')}
      />
      <StatCard label={t('kpi.products')} icon="category" value={f.n(k.products)} delta={f.n(k.batches)} caption={t('kpi.batchesInBranches', { count: k.branches, n: f.n(k.branches) })} />
      <StatCard label={t('kpi.nearExpiry')} icon="timer-1" value={f.money(k.nearValueHalalas)} delta={f.n(k.nearCount)} caption={t('kpi.batchesWithinDays', { days: f.n(k.nearWindow) })} />
      <StatCard label={t('kpi.reorder')} icon="refresh" value={f.n(k.reorder)} delta={f.n(k.reorderWeek)} caption={t('kpi.runOutWithinWeek')} />
    </div>
  )

  return (
    <>
      <StockPageTop tab="products" onExport={onExport} />
      <StockFilters variant="mobile" {...filterProps} />
      {kpis}
      <StockFilters variant="desktop" {...filterProps} />
      <TableCard data-tour="stock-products-table">
        <CardHeader>
          <CardTitle as="h2">{t('tabs.products')}</CardTitle>
          <CardDescription>{t('filters.resultsProducts', { count: pg.total, n: f.n(pg.total) })}</CardDescription>
        </CardHeader>
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.products')}
              rowHref={(r) => `/stock/products/${r.id}`} rowLabel={(r) => f.pick(r.name)} actionsHeader={t('actions.more')}
              rowTour={(r, i) => (i === 0 ? 'stock-product-row' : undefined)}
              rowActions={(r) => <RowMenu title={f.pick(r.name)} items={menu(r)} />}
            />
            <TableFooter text={t('pagination.showingProducts', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
    </>
  )
}
