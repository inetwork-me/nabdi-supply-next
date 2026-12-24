'use client'

// Expiry losses tab (Figma 130:2413 / 768 132:6664; map §3.3). Stats 1/2/4 windowed (stat 1 = P&L stat 4, same
// pnlKpis); stat 3 and the charts look 90 days ahead (expiringSoon). Rows = expired write-offs + deal sales at a loss.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { hijriMonthKey as monthKey } from '@/lib/domain/dashboard'
import { PAGE_SIZE, defaultExportReport, paginate, shortLabel } from '@/lib/domain/reports-view'
import { ReportsPageTop } from './reports-frame'
import { ReportFilters } from './report-filters'
import { ReportBar, ReportDonut } from './charts'
import { ExportDialog } from './export-dialog'
import { NoRows, ProfitText, RowMenu, TableFooter } from './parts'
import { ReportsEmpty } from './states'
import { useExportOverlay } from './pnl-view'
import { useReportsFormat, useReportsQuery } from './use-reports'

export function ExpiryView({ data }) {
  const f = useReportsFormat()
  const { t } = f
  const query = useReportsQuery()
  const router = useRouter()
  const exp = useExportOverlay(query)
  const p = (id) => data.productsById[id]
  const pg = paginate(data.table, query.get('page'), PAGE_SIZE)
  const k = data.kpis

  const unitText = (u) => f.unit(u, 1)
  const columns = [
    { key: 'product', header: t('table.product'), mobile: 'title', cell: (r) => <TwoLine value={f.pick(p(r.productId)?.name)} caption={<bdi dir="ltr">{p(r.productId)?.code}</bdi>} /> },
    {
      key: 'batch', header: t('table.batch'), width: 170, hideBelow: 'lg',
      cell: (r) => (
        <TwoLine
          value={<bdi dir="ltr">{r.batchId}</bdi>}
          caption={r.expiry ? t(r.expiry < data.today ? 'cells.expired' : 'cells.expires', { date: f.short(r.expiry) }) : null}
          className="[&>span:first-child]:type-body-sm"
        />
      ),
    },
    {
      key: 'qty', header: t('table.quantity'), width: 200, hideBelow: 'lg',
      cell: (r) => (
        <TwoLine
          value={f.qty(r.qty, p(r.productId)?.unit)}
          caption={
            r.kind === 'deal'
              ? <bdi>{t('cells.soldAtInsteadOf', { price: f.amount(r.avgPrice), list: f.amount(r.listPrice) })}</bdi>
              : <bdi>{t('cells.costPer', { price: f.amount(r.unitCost), unit: unitText(p(r.productId)?.unit) })}</bdi>
          }
          className="[&>span:first-child]:type-body-sm"
        />
      ),
    },
    {
      key: 'what', header: t('table.whatHappened'), width: 130, mobile: 'status',
      cell: (r) => (
        <Badge variant={r.kind === 'deal' ? 'success' : 'destructive'} tone="soft">
          {t(r.kind === 'deal' ? 'badges.discounted' : 'badges.expired')}
        </Badge>
      ),
    },
    { key: 'loss', header: t('table.loss'), width: 150, mobile: 'amount', cell: (r) => <ProfitText halalas={-r.loss} f={f} /> },
  ]
  const byBatch = (id) => `/reports/products/${encodeURIComponent(id)}`
  const menu = (r) => [
    { key: 'p', label: t('actions.viewByBatch_proposed'), icon: 'chart', tour: 'rep-expiry-by-batch', onSelect: () => router.push(byBatch(r.productId)) },
    { key: 'b', label: t('actions.viewBatch_proposed'), icon: 'box-search', onSelect: () => router.push(`/stock/batches?q=${encodeURIComponent(r.batchId)}`) },
  ]
  const top = data.bars[0]
  const bars = data.bars.map((b) => ({ label: shortLabel(f.pick(p(b.productId)?.name)), value: b.value }))
  const slices = data.months.map((m) => ({ label: f.month(m.month), value: m.value, share: m.share }))
  const thousands = Math.round(data.expiringTotal / 10000) / 10
  const filtered = !!query.get('q')
  const lossShare = k.lossSharePct

  return (
    <>
      <ReportsPageTop tab="expiry" onExport={exp.show} />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="rep-expiry-kpis">
        <StatCard label={t('kpi.expiryLoss')} icon="danger" value={f.money(k.expiryLoss)} delta={f.n(k.expiredBatches)} tone="secondary" caption={t('kpi.expiredBatches', { count: k.expiredBatches })} />
        <StatCard
          label={t('kpi.saved')} icon="tick-circle" value={f.money(k.saved)} delta={f.n(k.dealBatches)} tone="secondary"
          caption={k.dealBatches === 1 && k.dealProductId ? t('kpi.savedHint', { product: shortLabel(f.pick(p(k.dealProductId)?.name)) }) : t('kpi.savedHintMany_proposed', { count: k.dealBatches })}
        />
        <StatCard label={t('kpi.expiring')} icon="calendar" value={f.money(k.expiring)} delta={f.n(k.expiringCount)} tone="secondary" caption={t('kpi.needOffer', { count: k.needOffer })} />
        <StatCard
          label={t('kpi.lossShare')} icon="percentage-square" value={<bdi dir="ltr">{f.pct(lossShare)}</bdi>} delta={`${data.targetPct}%`}
          tone={lossShare != null && lossShare > data.targetPct ? 'warning' : 'secondary'} caption={t('kpi.lossTarget', { pct: f.pct0(data.targetPct) })}
        />
      </div>
      <ReportFilters
        data={data} f={f} query={query} results={t('filters.batches', { count: data.table.length })}
        third={{
          key: 'sort', value: data.sort,
          options: [
            { value: 'loss', label: t('filters.sort.biggestLoss') },
            { value: 'date', label: t('filters.sort.nearest_proposed') },
          ],
        }}
      />
      {data.empty ? (
        <ReportsEmpty href="/reports/expiry" />
      ) : (
        <>
          <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6" data-tour="rep-expiry-charts">
            <ReportBar
              title={t('charts.expiring90')} period={t('charts.top5Thousands')} items={bars} f={f}
              footer={top ? t('charts.needsOffer', { product: f.pick(p(top.productId)?.name), month: f.month(monthKey(top.nearest)) }) : t('charts.noData_proposed')}
            />
            <ReportDonut
              title={t('charts.whenExpires')} period={t('charts.atCost90')} slices={slices} f={f}
              total={f.n(thousands)} unit={t('charts.thousandsUnit_proposed')}
              footer={t('charts.thisMonth', { amount: f.money(data.thisMonth) })}
            />
          </div>
          <Card className="min-w-0 gap-4" data-tour="rep-expiry-table">
            {pg.total === 0 ? (
              <NoRows onClear={filtered ? () => query.set({ q: null }) : undefined} />
            ) : (
              <>
                <DataTable
                  columns={columns} rows={pg.rows} getRowKey={(r) => r.key} caption={t('tabs.expiry')}
                  rowHref={(r) => (r.kind === 'deal' ? byBatch(r.productId) : `/stock/batches?q=${encodeURIComponent(r.batchId)}`)}
                  rowLabel={(r) => `${f.pick(p(r.productId)?.name)} · ${r.batchId}`}
                  rowTour={(r, i) => (i === 0 ? 'rep-expiry-row' : undefined)}
                  actionsHeader={t('actions.more')}
                  rowActions={(r) => <RowMenu title={r.batchId} items={menu(r)} />}
                />
                <TableFooter text={t('table.summaryBatches', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
              </>
            )}
          </Card>
        </>
      )}
      <ExportDialog
        open={exp.open} onOpenChange={exp.onOpenChange} branches={data.branches} today={data.today} f={f}
        defaults={{ report: defaultExportReport('expiry'), from: data.window.from, to: data.window.to, branch: data.branch }}
      />
    </>
  )
}
