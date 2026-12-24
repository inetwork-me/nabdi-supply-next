'use client'

// Stock › Near expiry tab (Figma AR 35:1578 · EN 43:17761 · 768 43:6658 / 43:19062; map §3.3).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ActionGroup } from '@/components/nabdi/page-header'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { formatPercent } from '@/lib/money'
import { NEAR_WINDOWS, PAGE_SIZE, paginate, toCsv } from '@/lib/domain/stock-views'
import { StockActionsProvider, StockPageTop, useStockActions } from './stock-frame'
import { StockEmpty } from './stock-states'
import { StockFilters, FilterSelect, useDebouncedSearch } from './stock-filters'
import { NoResults, RowMenu, TableCard, TableFooter, ToneBadge, selectColumn, useSelection } from './stock-table'
import { BATCH_TONE, downloadCsv, useStockFormat, useStockQuery } from './use-stock'

const DEFAULTS = { window: '90', pill: 'all' }
const PILLS = ['all', 'near', 'expired']
const PILL_KEY = { all: 'pillAll', near: 'pillNear', expired: 'pillExpired' }

export function NearExpiryView({ data }) {
  return (
    <StockActionsProvider form={data.form}>
      <NearInner data={data} />
    </StockActionsProvider>
  )
}

function NearInner({ data }) {
  const f = useStockFormat(data.branches)
  const { t } = f
  const query = useStockQuery(DEFAULTS)
  const router = useRouter()
  const actions = useStockActions()
  const search = useDebouncedSearch(query.get('q') === 'all' ? '' : query.get('q'), (q) => query.set({ q }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE.nearExpiry)
  const sel = useSelection(pg.rows)
  const win = Number(query.get('window'))
  const pill = query.get('pill')

  if (data.empty) {
    return (
      <>
        <StockPageTop tab="nearExpiry" showExport={false} />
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
        key="w" label={t('filters.window')} tour="stock-expiry-window" value={String(win)} onChange={(v) => query.set({ window: v })}
        options={NEAR_WINDOWS.map((d) => ({ value: String(d), label: t('filters.withinDays', { days: d }) }))}
      />,
    ],
    slotClassNames: ['w-[180px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results: t('filters.resultsBatches', { count: data.counts.all, n: f.n(data.counts.all) }),
  }

  const suggestion = (r) => {
    const s = r.suggestion
    if (s.kind === 'writeOff') return <ToneBadge tone="destructive">{t('nearExpiry.suggest.writeOff')}</ToneBadge>
    if (s.kind === 'discount') return <ToneBadge tone="warning">{t('nearExpiry.suggest.discount', { pct: formatPercent(s.pct, { decimals: 0, locale: f.locale }) })}</ToneBadge>
    if (s.kind === 'listFirst') return <ToneBadge tone="primary">{t('nearExpiry.suggest.listFirst')}</ToneBadge>
    if (s.kind === 'listed') return <ToneBadge tone="secondary">{t('nearExpiry.suggest.listed')}</ToneBadge>
    return <ToneBadge tone={BATCH_TONE[r.status]}>{t(`batchStatus.${r.status}`)}</ToneBadge>
  }

  const menu = (r) => [
    { key: 'v', label: t('menu.viewProduct'), icon: 'eye', onSelect: () => router.push(`/stock/products/${r.productId}`) },
    { key: 'l', label: t('menu.listOnMarket'), icon: 'tag', disabled: r.status === 'expired', onSelect: () => router.push(`/listings?sheet=new&product=${encodeURIComponent(r.productId)}&batch=${encodeURIComponent(r.id)}`) },
    { key: 'r', label: t('menu.viewRecommendation'), icon: 'magic-star', onSelect: () => router.push('/assistant?type=near-expiry') },
    { key: 'w', label: t('menu.writeOff'), icon: 'trash', variant: 'destructive', separatorBefore: true, disabled: r.max <= 0, onSelect: () => actions.writeOff(r.id) },
  ]

  const columns = [
    selectColumn(sel, (r) => r.id),
    { key: 'batch', header: t('columns.batch'), mobile: 'title', cell: (r) => <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={f.pick(r.product?.name)} /> },
    {
      key: 'qty', header: t('columns.qtyAndBranch'), width: 200, hideBelow: 'lg', mobile: 'meta',
      cell: (r) => <TwoLine value={f.qtyUnit(r.qtyOnHand, r.product?.unit)} caption={f.branch(r.branchId)} />,
    },
    { key: 'expiry', header: t('columns.expiry'), width: 170, mobile: 'meta', cell: (r) => <TwoLine value={f.hijri(r.expiry)} caption={f.expiryCaption(r.daysToExpiry)} /> },
    { key: 'suggested', header: t('columns.suggested'), width: 130, mobile: 'status', cell: suggestion },
    {
      key: 'value', header: t('columns.valueAtCost'), width: 120, hideBelow: 'lg', mobile: 'amount',
      cell: (r) => <span className="type-label text-foreground"><bdi>{f.money(r.qtyOnHand * r.costHalalas)}</bdi></span>,
    },
  ]

  // «سجّل إتلاف المنتهية»: the dialog lists only the expired batches that can still be written off.
  const expiredIds = data.form.writeOff.filter((b) => b.expired).map((b) => b.id)
  const writeOffExpired = () => actions.writeOff(expiredIds[0] ?? null, expiredIds)
  // Bulk bar for the checked rows: write off (dialog limited to them) or list at a discount.
  const picked = data.rows.filter((r) => sel.selected.has(r.id))
  const pickedWritable = picked.filter((r) => r.max > 0).map((r) => r.id)

  const onExport = () => {
    const head = [t('columns.batch'), t('columns.product'), t('filters.branch'), t('columns.quantity'), t('columns.expiry'), t('columns.valueAtCost')]
    const body = data.rows.map((r) => [r.id, f.pick(r.product?.name), f.branch(r.branchId), r.qtyOnHand, r.expiry ?? '', ((r.qtyOnHand * r.costHalalas) / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), 'stock-near-expiry.csv')
  }

  const a = data.alert
  return (
    <>
      <StockPageTop tab="nearExpiry" onExport={onExport} />
      <StockFilters variant="mobile" {...filterProps} />
      <StockFilters variant="desktop" {...filterProps} />
      {(a.count > 0 || a.expired > 0) && (
        <Alert variant="warning" data-tour="stock-expiry-alert">
          <AlertTitle>{t('nearExpiry.alertTitle', { count: f.n(a.count), days: f.n(win), amount: f.money(a.valueHalalas) })}</AlertTitle>
          <AlertDescription>{t('nearExpiry.alertBody', { discount: f.n(a.discount), expired: f.n(a.expired) })}</AlertDescription>
        </Alert>
      )}
      <TableCard data-tour="stock-expiry-table">
        <div className="flex flex-wrap items-center justify-between gap-3 max-lg:flex-col max-lg:items-stretch">
          <Tabs value={pill} onValueChange={(v) => query.set({ pill: v })}>
            <TabsList variant="pill" aria-label={t('nearExpiry.pills')} data-tour="stock-expiry-pills">
              {PILLS.map((p) => (
                <TabsTrigger key={p} value={p} data-tour={p === 'near' ? 'stock-expiry-pill-near' : undefined}>
                  {t(`nearExpiry.${PILL_KEY[p]}`, { count: f.n(data.counts[p]) })}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <ActionGroup>
            <Button variant="outline" size="sm" onClick={writeOffExpired} disabled={!expiredIds.length} data-tour="stock-writeoff-expired">
              <Icon name="trash" size={16} />
              {t('nearExpiry.writeOffExpired')}
            </Button>
            <Button size="sm" onClick={() => router.push('/assistant?type=near-expiry')} data-tour="stock-apply-discounts">
              <Icon name="discount-shape" size={16} />
              {t('nearExpiry.applyDiscounts')}
            </Button>
          </ActionGroup>
        </div>
        {picked.length > 0 && (
          <div
            role="region" aria-label={t('nearExpiry.bulk.label')} data-tour="stock-bulk-bar"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-2 max-lg:hidden"
          >
            <span className="type-label text-foreground">{t('nearExpiry.bulk.selected', { count: picked.length, n: f.n(picked.length) })}</span>
            <ActionGroup>
              <Button variant="outline" size="sm" onClick={() => sel.toggleAll(false)}>
                {t('nearExpiry.bulk.clear')}
              </Button>
              <Button variant="outline" size="sm" onClick={() => { const r = picked.find((x) => x.status !== 'expired'); router.push(r ? `/listings?sheet=new&product=${encodeURIComponent(r.productId)}&batch=${encodeURIComponent(r.id)}` : '/listings?sheet=new') }} disabled={picked.every((r) => r.status === 'expired')}>
                <Icon name="tag" size={16} />
                {t('nearExpiry.bulk.listDiscounted')}
              </Button>
              <Button variant="destructive" size="sm" onClick={() => actions.writeOff(pickedWritable[0] ?? null, pickedWritable)} disabled={!pickedWritable.length} data-tour="stock-bulk-writeoff">
                <Icon name="trash" size={16} />
                {t('nearExpiry.bulk.writeOff')}
              </Button>
            </ActionGroup>
          </div>
        )}
        {pg.total === 0 ? (
          <NoResults title={query.active ? undefined : t('empty.noNearExpiry')} onClear={query.active ? () => query.clear() : undefined} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} selectedKeys={sel.selected} caption={t('tabs.nearExpiry')}
              rowTour={(r, i) => (i === 0 ? 'stock-expiry-row' : undefined)}
              rowHref={(r) => `/stock/products/${r.productId}`} rowLabel={(r) => `${r.id} · ${f.pick(r.product?.name)}`} actionsHeader={t('actions.more')}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} />}
            />
            <TableFooter text={t('pagination.showingBatches', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
    </>
  )
}
