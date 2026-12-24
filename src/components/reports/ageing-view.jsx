'use client'

// Stock age tab (Figma 130:1484 / 768 132:5935; map §3.2). Not windowed: stock now (ageingRows / ageingKpis /
// ageBuckets). Table = batches of not-moving («راكد») and slow («بطيء») products, oldest first.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { PAGE_SIZE, defaultExportReport, paginate, shortLabel } from '@/lib/domain/reports-view'
import { ReportsPageTop } from './reports-frame'
import { ReportFilters } from './report-filters'
import { ReportBar, ReportDonut } from './charts'
import { ExportDialog } from './export-dialog'
import { MoneyText, NoRows, RowMenu, TableFooter } from './parts'
import { ReportsEmpty } from './states'
import { useExportOverlay } from './pnl-view'
import { useReportsFormat, useReportsQuery } from './use-reports'

const BUCKET_KEY = { d30: 'lt1m', d90: 'm1to3', d180: 'm3to6', older: 'gt6m' }

export function AgeingView({ data }) {
  const f = useReportsFormat()
  const { t } = f
  const query = useReportsQuery()
  const router = useRouter()
  const exp = useExportOverlay(query)
  const p = (id) => data.productsById[id]
  const pg = paginate(data.table, query.get('page'), PAGE_SIZE)
  const k = data.kpis

  const columns = [
    { key: 'product', header: t('table.product'), mobile: 'title', cell: (r) => <TwoLine value={f.pick(p(r.productId)?.name)} caption={<bdi dir="ltr">{p(r.productId)?.code}</bdi>} /> },
    {
      key: 'batch', header: t('table.batch'), width: 170, hideBelow: 'lg',
      cell: (r) => <TwoLine value={<bdi dir="ltr">{r.batchId}</bdi>} caption={t('cells.receivedOn', { date: f.short(r.receivedAt ?? null) })} className="[&>span:first-child]:type-body-sm" />,
    },
    {
      key: 'age', header: t('table.age'), width: 160, hideBelow: 'lg',
      cell: (r) => (
        <TwoLine
          value={t('kpi.days', { days: r.ageDays })}
          caption={r.lastSaleDays == null ? t('cells.neverSold_proposed') : t('cells.lastSale', { days: r.lastSaleDays })}
          className="[&>span:first-child]:type-body-sm"
        />
      ),
    },
    {
      key: 'movement', header: t('table.movement'), width: 110, mobile: 'status',
      cell: (r) => (
        <Badge variant={r.pace === 'stale' ? 'destructive' : 'warning'} tone="soft">
          {t(r.pace === 'stale' ? 'badges.notMoving' : 'badges.slow')}
        </Badge>
      ),
    },
    { key: 'value', header: t('table.valueAtCost'), width: 150, mobile: 'amount', cell: (r) => <MoneyText halalas={r.value} f={f} /> },
  ]
  const menu = (r) => [
    { key: 'b', label: t('actions.viewBatch_proposed'), icon: 'box-search', tour: 'rep-view-batch', onSelect: () => router.push(`/stock/batches?q=${encodeURIComponent(r.batchId)}`) },
    { key: 's', label: t('actions.viewInStock_proposed'), icon: 'box', onSelect: () => router.push(`/stock/products/${encodeURIComponent(r.productId)}`) },
  ]
  const top = data.bars[0]
  const bars = data.bars.map((b) => ({ label: shortLabel(f.pick(p(b.productId)?.name)), value: b.value }))
  const slices = data.buckets.map((b) => ({ label: t(`charts.buckets.${BUCKET_KEY[b.key]}`), value: b.value, share: b.share }))
  const older = data.buckets.find((b) => b.key === 'older')
  const filtered = !!query.get('q')

  return (
    <>
      <ReportsPageTop tab="ageing" onExport={exp.show} />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="rep-ageing-kpis">
        <StatCard
          label={t('kpi.stockValue')} icon="box" value={f.money(k.value)} delta={f.n(k.products)} tone="secondary"
          caption={t('kpi.stockValueHint', { products: k.products, branches: k.branches })}
        />
        <StatCard
          label={t('kpi.avgAge')} icon="clock" value={t('kpi.days', { days: k.avgAgeDays })} delta={f.n(data.targetDays)}
          tone={k.avgAgeDays > data.targetDays ? 'warning' : 'secondary'} caption={t('kpi.ageTarget', { days: data.targetDays })}
        />
        <StatCard label={t('kpi.over6')} icon="danger" value={f.money(k.over6.value)} delta={f.pct(k.over6.pct)} tone="secondary" caption={t('kpi.over6Hint')} />
        <StatCard
          label={t('kpi.slow')} icon="timer" value={t('kpi.slowValue', { count: k.staleProducts })} delta={f.n(k.staleProducts)} tone="secondary"
          caption={t('kpi.slowHint', { days: data.staleDays })}
        />
      </div>
      <ReportFilters
        data={data} f={f} query={query} results={t('filters.batches', { count: data.table.length })}
        third={{
          key: 'sort', value: data.sort,
          options: [
            { value: 'oldest', label: t('filters.sort.oldest') },
            { value: 'value', label: t('filters.sort.value_proposed') },
          ],
        }}
      />
      {data.empty ? (
        <ReportsEmpty href="/reports/ageing" />
      ) : (
        <>
          <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6" data-tour="rep-ageing-charts">
            <ReportBar
              title={t('charts.slowTop5')} period={t('charts.atCostThousands')} items={bars} f={f}
              footer={top ? t('charts.oldest', { product: f.pick(p(top.productId)?.name), days: top.oldestDays }) : t('charts.noData_proposed')}
            />
            <ReportDonut
              title={t('charts.stockByAge')} period={t('charts.atCost')} slices={slices} f={f}
              total={f.n(Math.round(k.value / 100000))} unit={t('charts.thousandsUnit_proposed')}
              footer={t('charts.over6Footer', { pct: f.pct0(older?.share ?? 0) })}
            />
          </div>
          <Card className="min-w-0 gap-4" data-tour="rep-ageing-table">
            {pg.total === 0 ? (
              <NoRows onClear={filtered ? () => query.set({ q: null }) : undefined} />
            ) : (
              <>
                <DataTable
                  columns={columns} rows={pg.rows} getRowKey={(r) => r.key} caption={t('tabs.ageing')}
                  rowHref={(r) => `/stock/batches?q=${encodeURIComponent(r.batchId)}`}
                  rowLabel={(r) => `${f.pick(p(r.productId)?.name)} · ${r.batchId}`}
                  rowTour={(r, i) => (i === 0 ? 'rep-ageing-row' : undefined)}
                  actionsHeader={t('actions.more')}
                  rowActions={(r) => <RowMenu title={`${r.batchId}`} items={menu(r)} />}
                />
                <TableFooter text={t('table.summaryBatches', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
              </>
            )}
          </Card>
        </>
      )}
      <ExportDialog
        open={exp.open} onOpenChange={exp.onOpenChange} branches={data.branches} today={data.today} f={f}
        defaults={{ report: defaultExportReport('ageing'), from: data.window.from, to: data.window.to, branch: data.branch }}
      />
    </>
  )
}
