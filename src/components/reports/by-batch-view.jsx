'use client'

// P&L by batch for one product (Figma 131:2490 / 768 132:7387; map §3.4). Crumb · Page Header (Default «صدّر التقرير»)
// · 4 stats · Alert Info when a batch sold below cost · Card «الربح حسب التشغيلة» · Period summary + How we calculate
// (equal height). The Period summary IS the P&L product row (same productRows call; invariant I3).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { PageHeader } from '@/components/nabdi/page-header'
import { StatCard } from '@/components/nabdi/stat-card'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { BATCH_PAGE_SIZE, marginTone, paginate } from '@/lib/domain/reports-view'
import { ExportDialog } from './export-dialog'
import { KeyValue, ProfitText, RowMenu, TableFooter } from './parts'
import { useExportOverlay } from './pnl-view'
import { periodLabel, useReportsFormat, useReportsQuery } from './use-reports'

const STATUS = {
  soldOut: { variant: 'success', key: 'badges.soldOut' },
  offer: { variant: 'offer', key: 'badges.nearExpiryOffer' },
  inStock: { variant: 'secondary', key: 'badges.inStock' },
  expired: { variant: 'destructive', key: 'badges.expired' },
}

export function ByBatchView({ data }) {
  const f = useReportsFormat()
  const { t } = f
  const query = useReportsQuery()
  const router = useRouter()
  const exp = useExportOverlay(query)
  const prod = data.product
  const u = prod.unit
  const box = f.isBox(u)
  const s = data.summary
  const name = f.pick(prod.name)
  const period = periodLabel(f, data.period, data.window)
  const pg = paginate(data.rows, query.get('page'), BATCH_PAGE_SIZE)
  const per = (h) => (s.qty ? Math.round(h / s.qty) : 0)
  const unit1 = f.unit(u, 1)

  const columns = [
    {
      key: 'batch', header: t('table.batch'), mobile: 'title',
      cell: (r) => (
        <TwoLine
          value={<bdi dir="ltr">{r.batchId}</bdi>}
          caption={r.status === 'soldOut' || !r.expiry ? t('cells.receivedOn', { date: f.short(r.receivedAt) }) : t(r.status === 'expired' ? 'cells.expired' : 'cells.expires', { date: f.short(r.expiry) })}
        />
      ),
    },
    {
      key: 'sold', header: t('table.sold'), width: 170, hideBelow: 'lg',
      cell: (r) => (
        <TwoLine
          value={r.status === 'expired' && r.writeOffQty ? f.qty(r.writeOffQty, u) : f.qty(r.qty, u)}
          caption={
            r.status === 'soldOut' ? t('cells.ofReceived', { qty: f.n(r.received) })
              : r.status === 'offer' ? t('cells.onOffer', { qty: f.n(r.offered) })
                : r.status === 'expired' ? t('cells.ofReceived', { qty: f.n(r.received) })
                  : t('cells.inStock', { qty: f.n(r.onHand) })
          }
          className="[&>span:first-child]:type-body-sm"
        />
      ),
    },
    {
      key: 'price', header: t('table.priceCost'), width: 190, hideBelow: 'lg',
      cell: (r) => {
        const price = f.amount(r.avgPrice ?? r.listPrice ?? 0)
        const cost = f.amount(r.unitCost)
        return (
          <TwoLine
            value={<bdi>{box ? t('cells.salePer', { price }) : t('cells.salePerUnit_proposed', { price, unit: unit1 })}</bdi>}
            caption={<bdi>{box ? t('cells.costPerBox', { price: cost }) : t('cells.costPerUnit_proposed', { price: cost, unit: unit1 })}</bdi>}
            className="[&>span:first-child]:type-body-sm"
          />
        )
      },
    },
    {
      key: 'status', header: t('table.status'), width: 160, mobile: 'status',
      cell: (r) => (
        <Badge variant={STATUS[r.status].variant} tone="soft">
          {t(STATUS[r.status].key)}
        </Badge>
      ),
    },
    {
      key: 'profit', header: t('table.profit'), width: 150, mobile: 'amount',
      cell: (r) => <ProfitText halalas={r.status === 'expired' && r.writeOffLoss ? -r.writeOffLoss : r.gross} f={f} />,
    },
  ]
  const menu = (r) => [
    { key: 'b', label: t('actions.viewBatch_proposed'), icon: 'box-search', onSelect: () => router.push(`/stock/batches?q=${encodeURIComponent(r.batchId)}`) },
    { key: 's', label: t('actions.viewInStock_proposed'), icon: 'box', onSelect: () => router.push(`/stock/products/${encodeURIComponent(prod.id)}`) },
  ]
  const a = data.lossAlert
  const months = data.window.months
  const range = months?.length
    ? t('byBatch.periodRange', { from: f.month(months[0]), to: f.month(months.at(-1), true) })
    : t('byBatch.periodRange', { from: f.long(data.window.from), to: f.long(data.window.to) })

  return (
    <>
      <PageCrumbs
        items={[
          { label: t('crumbs.home'), href: '/dashboard' },
          { label: t('crumbs.reports'), href: '/reports' },
          { label: name },
        ]}
      />
      <PageHeader
        title={t('byBatch.title', { product: name })}
        description={<>{t('byBatch.subtitle', { period, code: '⁨' + prod.code + '⁩' })}</>}
        primary={{ label: t('actions.export'), icon: 'document-download', onClick: exp.show }}
      />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6">
        <StatCard
          label={t('byBatch.sold')} icon="box" value={box ? t('byBatch.soldValue', { qty: f.n(s.qty) }) : f.qty(s.qty, u)} delta={f.n(data.batchesSold)} tone="secondary"
          caption={t('cells.fromBatches', { count: data.batchesSold })}
        />
        <StatCard
          label={t('byBatch.sales')} icon="money" value={f.money2(s.revenue)} delta={f.n(s.qty)} tone="secondary"
          caption={box ? t('byBatch.avgPer', { price: f.amount(per(s.revenue)) }) : t('byBatch.avgPerUnit_proposed', { price: f.amount(per(s.revenue)), unit: unit1 })}
        />
        <StatCard
          label={t('byBatch.cost')} icon="receipt-minus" value={f.money2(s.cost)} delta={f.n(s.qty)} tone="secondary"
          caption={box ? t('byBatch.costPerShipping', { price: f.amount(per(s.cost)) }) : t('byBatch.costPerShippingUnit_proposed', { price: f.amount(per(s.cost)), unit: unit1 })}
        />
        <StatCard
          label={t('byBatch.profit')} icon="chart-success" value={s.gross === 0 ? f.money2(0) : f.signed(s.gross)}
          delta={s.grossMarginPct != null ? f.pct(s.grossMarginPct) : undefined} tone={marginTone(s.grossMarginPct)} caption={t('kpi.margin')}
        />
      </div>
      {a && (
        <Alert variant="info">
          <AlertTitle>{t('byBatch.lossTitle', { batch: '⁦' + a.batchId + '⁩' })}</AlertTitle>
          <AlertDescription>
            {t('byBatch.lossBody', { price: f.amount(a.price), expiry: f.dayMonth(a.expiry), wouldLose: f.money2(a.wouldLose), saved: f.money2(a.saved) })}
          </AlertDescription>
        </Alert>
      )}
      <Card className="min-w-0 gap-4">
        <CardHeader>
          <CardTitle>{t('byBatch.cardTitle')}</CardTitle>
          <CardDescription>{t('byBatch.cardSubtitle')}</CardDescription>
        </CardHeader>
        {pg.total === 0 ? (
          <p className="type-body-sm text-muted-foreground">{t('byBatch.empty_proposed')}</p>
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} getRowKey={(r) => r.batchId} caption={t('byBatch.cardTitle')}
              rowHref={(r) => `/stock/batches?q=${encodeURIComponent(r.batchId)}`} rowLabel={(r) => r.batchId}
              actionsHeader={t('actions.more')} rowActions={(r) => <RowMenu title={r.batchId} items={menu(r)} />}
            />
            <TableFooter text={t('table.summaryBatches', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </Card>
      <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
        <Card className="h-full gap-4">
          <CardHeader>
            <CardTitle>{t('byBatch.summaryTitle')}</CardTitle>
            <CardDescription>{range}</CardDescription>
          </CardHeader>
          <dl className="flex flex-col gap-2" data-testid="period-summary">
            <KeyValue label={t('byBatch.sales')} value={f.money2(s.revenue)} />
            <KeyValue label={t('byBatch.cost')} value={f.money2(s.cost)} />
            <KeyValue label={t('byBatch.margin')} value={<span dir="ltr">{f.pct(s.grossMarginPct)}</span>} />
            {data.expiryLoss > 0 && <KeyValue label={t('byBatch.expiryLoss_proposed')} value={f.signed(-data.expiryLoss)} valueClassName="text-destructive" />}
            <KeyValue
              label={t('byBatch.profit')} value={s.gross === 0 ? f.money2(0) : f.signed(s.gross)}
              valueClassName={s.gross > 0 ? 'type-title text-success' : s.gross < 0 ? 'type-title text-destructive' : 'type-title'}
            />
          </dl>
        </Card>
        <Card className="h-full gap-4">
          <CardHeader>
            <CardTitle>{t('byBatch.howTitle')}</CardTitle>
          </CardHeader>
          <ul className="flex flex-col gap-3 type-body-sm text-foreground">
            <li>{t('byBatch.how1')}</li>
            <li>{t('byBatch.how2')}</li>
            <li>{t('byBatch.how3')}</li>
          </ul>
        </Card>
      </div>
      <ExportDialog
        open={exp.open} onOpenChange={exp.onOpenChange} branches={data.branches} today={data.today} f={f}
        defaults={{ report: 'pnlBatch', from: data.window.from, to: data.window.to, branch: data.branch }}
      />
    </>
  )
}
