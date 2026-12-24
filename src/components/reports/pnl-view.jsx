'use client'

// P&L tab (Figma 130:59 / 768 132:4865; map §3.1). Page top → 4 stats → Filter Bar → Bar + Donut → table card.
// Every figure is from domain/reports.js (§3.T): stats = pnlKpis, rows = productRows, so Σ rows = stats.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { PAGE_SIZE, defaultExportReport, paginate } from '@/lib/domain/reports-view'
import { shortLabel } from '@/lib/domain/reports-view'
import { ReportsPageTop } from './reports-frame'
import { ReportFilters } from './report-filters'
import { ReportBar, ReportDonut } from './charts'
import { ExportDialog } from './export-dialog'
import { MarginBadge, NoRows, ProfitText, RowMenu, TableFooter } from './parts'
import { ReportsEmpty } from './states'
import { periodLabel, useReportsFormat, useReportsQuery } from './use-reports'

export function useExportOverlay(query) {
  const open = query.sp.get('export') === '1'
  return { open, show: () => query.set({ export: '1' }), onOpenChange: (o) => query.set({ export: o ? '1' : null }) }
}

export function PnlView({ data }) {
  const f = useReportsFormat()
  const { t } = f
  const query = useReportsQuery()
  const router = useRouter()
  const exp = useExportOverlay(query)
  const p = (id) => data.productsById[id]
  const pg = paginate(data.table, query.get('page'), PAGE_SIZE)
  const period = periodLabel(f, data.period, data.window)
  const byBatchHref = (id) => `/reports/products/${encodeURIComponent(id)}${data.period !== 'm6' ? `?${new URLSearchParams({ period: data.period, ...(data.period === 'custom' ? { from: data.window.from, to: data.window.to } : {}) })}` : ''}`
  const k = data.kpis
  const view = data.view

  const menu = (productId) => [
    { key: 'b', label: t('actions.viewByBatch_proposed'), icon: 'chart', onSelect: () => router.push(byBatchHref(productId)) },
    { key: 's', label: t('actions.viewInStock_proposed'), icon: 'box', tour: 'rep-view-stock', onSelect: () => router.push(`/stock/products/${encodeURIComponent(productId)}`) },
  ]
  const salesCost = (r) => (
    <TwoLine value={<bdi>{t('cells.sales', { amount: f.money2(r.revenue) })}</bdi>} caption={<bdi>{t('cells.cost', { amount: f.money2(r.cost) })}</bdi>} className="[&>span:first-child]:type-body-sm" />
  )
  const soldCell = (r) => <TwoLine value={f.qty(r.qty, p(r.productId)?.unit)} caption={r.batches != null ? t('cells.fromBatches', { count: r.batches }) : null} className="[&>span:first-child]:type-body-sm" />
  const tail = [
    { key: 'margin', header: t('table.margin'), width: 110, mobile: 'status', cell: (r) => <MarginBadge pct={r.grossMarginPct} f={f} /> },
    { key: 'profit', header: t('table.profit'), width: 160, mobile: 'amount', cell: (r) => <ProfitText halalas={r.gross} f={f} /> },
  ]
  const first = {
    product: { key: 'product', header: t('table.product'), mobile: 'title', cell: (r) => <TwoLine value={f.pick(p(r.productId)?.name)} caption={<bdi dir="ltr">{p(r.productId)?.code}</bdi>} /> },
    batch: { key: 'batch', header: t('table.batch'), mobile: 'title', cell: (r) => <TwoLine value={<bdi dir="ltr">{r.batchId}</bdi>} caption={f.pick(p(r.productId)?.name)} /> },
    month: { key: 'month', header: t('table.month_proposed'), mobile: 'title', cell: (r) => <TwoLine value={f.month(r.period, true)} caption={null} /> },
  }[view]
  const columns = [
    first,
    { key: 'salesCost', header: t('table.salesCost'), width: 210, hideBelow: 'lg', cell: salesCost },
    ...(view === 'month' ? [] : [{ key: 'sold', header: t('table.sold'), width: 150, hideBelow: 'lg', cell: soldCell }]),
    ...tail,
  ]
  const rowHref = view === 'month' ? undefined : (r) => byBatchHref(r.productId)
  const rowLabel = (r) => (view === 'month' ? f.month(r.period, true) : view === 'batch' ? `${r.batchId} · ${f.pick(p(r.productId)?.name)}` : `${f.pick(p(r.productId)?.name)} · ${p(r.productId)?.code}`)
  const summary = view === 'month' ? 'table.summaryMonths_proposed' : view === 'batch' ? 'table.summaryBatches' : 'table.summaryProducts'
  const results = view === 'month' ? t('filters.months_proposed', { count: data.table.length }) : view === 'batch' ? t('filters.batches', { count: data.table.length }) : t('filters.products', { count: data.table.length })

  // Charts (§3.1): top 5 products by gross; profit by category.
  const bars = data.bars.map((b) => ({ label: shortLabel(f.pick(p(b.productId)?.name)), value: b.value }))
  const top = data.bars[0]
  const cats = data.categories
  const slices = cats.slices.map((s) => ({ label: s.key === 'other' ? t('charts.other_proposed') : f.pick(s.name), value: s.value, share: s.share }))
  const catFooter = cats.lowest
    ? cats.lossOn
      ? t('charts.lowestCategoryLoss', { category: f.pick(cats.lowest.name), product: f.pick(p(cats.lossOn)?.name) })
      : t('charts.lowestCategory', { category: f.pick(cats.lowest.name) })
    : undefined

  const delta = data.deltaPct
  const filtered = !!query.get('q')

  return (
    <>
      <ReportsPageTop tab="pnl" onExport={exp.show} />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="rep-pnl-kpis">
        <StatCard
          label={t('kpi.sales')} icon="money" value={f.money(k.sales)}
          delta={delta != null ? `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(Math.round(delta))}%` : undefined}
          tone={delta > 0 ? 'success' : delta < 0 ? 'destructive' : 'secondary'}
          caption={delta == null ? t('kpi.noCompare_proposed') : data.period === 'm6' ? t('kpi.vsPrevious') : t('kpi.vsPreviousPeriod_proposed')}
        />
        <StatCard label={t('kpi.cost')} icon="receipt-minus" value={f.money(k.cost)} delta={k.costPct != null ? f.pct(k.costPct) : undefined} tone="secondary" caption={t('kpi.costHint')} />
        <StatCard label={t('kpi.gross')} icon="chart-success" value={f.money(k.gross)} delta={k.marginPct != null ? f.pct(k.marginPct) : undefined} tone="secondary" caption={t('kpi.margin')} />
        <StatCard label={t('kpi.expiryLoss')} icon="danger" value={f.money(k.expiryLoss)} delta={f.n(k.expiredBatches)} tone="secondary" caption={t('kpi.expiredBatches', { count: k.expiredBatches })} />
      </div>
      <ReportFilters
        data={data} f={f} query={query} results={results}
        third={{
          key: 'view', value: view,
          options: [
            { value: 'product', label: t('filters.view.product') },
            { value: 'batch', label: t('filters.view.batch_proposed') },
            { value: 'month', label: t('filters.view.month_proposed') },
          ],
        }}
      />
      {data.empty ? (
        <ReportsEmpty href="/reports" />
      ) : (
        <>
          <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6" data-tour="rep-pnl-charts">
            <ReportBar
              title={t('charts.profitByProduct')} period={t('charts.top5Thousands')} items={bars} f={f}
              footer={top ? t('charts.topProfit', { product: f.pick(p(top.productId)?.name), amount: f.money(top.value) }) : t('charts.noData_proposed')}
            />
            <ReportDonut
              title={t('charts.profitByCategory')} period={period} slices={slices} f={f}
              total={f.n(Math.round(k.gross / 100))} unit={t('charts.sar_proposed')} footer={catFooter}
            />
          </div>
          <Card className="min-w-0 gap-4" data-tour="rep-table">
            {pg.total === 0 ? (
              <NoRows onClear={filtered ? () => query.set({ q: null }) : undefined} />
            ) : (
              <>
                <DataTable
                  columns={columns} rows={pg.rows} getRowKey={(r) => r.key} caption={t('tabs.pnl')}
                  rowHref={rowHref} rowLabel={rowLabel} actionsHeader={t('actions.more')}
                  rowTour={(r, i) => (i === 0 && view !== 'month' ? 'rep-row-first' : undefined)}
                  rowActions={view === 'month' ? undefined : (r) => <RowMenu title={rowLabel(r)} items={menu(r.productId)} />}
                />
                <TableFooter text={t(summary, { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
              </>
            )}
          </Card>
        </>
      )}
      <ExportDialog
        open={exp.open} onOpenChange={exp.onOpenChange} branches={data.branches} today={data.today} f={f}
        defaults={{ report: defaultExportReport('pnl', view), from: data.window.from, to: data.window.to, branch: data.branch }}
      />
    </>
  )
}
