'use client'

// Stock › Product detail (Figma AR 39:2712 · EN 43:22141 · 768 43:8190 / 43:23251; map §3.5).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader, ActionGroup } from '@/components/nabdi/page-header'
import { StatCard } from '@/components/nabdi/stat-card'
import { ChartCard } from '@/components/nabdi/chart-card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ProductImage } from '@/components/nabdi/product-image'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { ActionRow } from '@/components/supply/action-row'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { formatAmount, formatPercent } from '@/lib/money'
import { ltr } from '@/lib/domain/ids'
import { categoryIcon } from '@/lib/domain/market-view'
import { StockActionsProvider, useStockActions } from './stock-frame'
import { RowMenu, TableCard, ToneBadge } from './stock-table'
import { BATCH_TONE, useStockFormat } from './use-stock'

/**
 * «Card / Product» (v1.6, Figma AR 237:81033 · 768 237:81250 · EN 238:81844): the product image at the start (120, 96
 * at md, 72 on phones) + name + category · pack · carton + code, and Outline sm «غيّر الصورة» at the end, which opens
 * the Edit sheet with the image group in view. Phones: the button drops to its own full-width line.
 */
function ProductStrip({ p, f, onChangeImage }) {
  const { t, locale } = f
  const name = f.pick(p.name)
  const unitKey = p.unit?.en
  const cap = (s) => (locale === 'en' && s ? s[0].toUpperCase() + s.slice(1) : s)
  const meta = [
    f.pick(p.category),
    p.packSize > 1 && cap(t('productCard.pack', { unit: f.unit(p.unit, 1), count: p.packSize, n: f.n(p.packSize) })),
    p.cartonSize > 0 &&
      t('productCard.carton', {
        count: p.cartonSize, n: f.n(p.cartonSize), unit: f.unit(p.unit, p.cartonSize),
        plural: (unitKey && t.has(`productCard.cartonPlural.${unitKey}`)) ? t(`productCard.cartonPlural.${unitKey}`) : f.unit(p.unit, p.cartonSize),
      }),
  ].filter(Boolean).join(' · ')
  return (
    <Card className="flex-row flex-wrap items-center gap-4 p-4 md:flex-nowrap md:p-4" data-tour="stock-product-card" aria-label={t('productCard.title')}>
      <ProductImage
        image={p.image} alt={name} icon={categoryIcon(p.category)} lazy={false} iconSize={32}
        className="size-18 rounded-lg md:size-24 lg:size-30"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
        <CardTitle as="h2" className="break-words">{name}</CardTitle>
        {meta && <CardDescription>{meta}</CardDescription>}
        <CardDescription>{t('productCard.code', { code: ltr(p.code) })}</CardDescription>
      </div>
      <Button
        variant="outline" size="sm" className="max-md:w-full" onClick={onChangeImage}
        aria-label={t('productCard.changeImageLabel', { name })} data-tour="stock-product-change-image"
      >
        <Icon name="gallery" size={16} />
        {t('productCard.changeImage')}
      </Button>
    </Card>
  )
}

export function ProductDetailView({ data }) {
  return (
    <StockActionsProvider form={data.form}>
      <ProductInner data={data} />
    </StockActionsProvider>
  )
}

const pct = (v) => (v == null ? undefined : `${v > 0 ? '+' : ''}${formatPercent(v, { locale: 'en' })}`)

function ProductInner({ data }) {
  const f = useStockFormat(data.branches)
  const { t } = f
  const router = useRouter()
  const actions = useStockActions()
  const p = data.product
  const k = data.kpis
  const a = data.assistant
  const u = (q) => f.unit(p.unit, q)
  const whole = (h) => formatAmount(h, { decimals: false })

  const chartData = data.chart.map((m) => ({ label: t(`product.chart.months.${m.month}`), value: m.qty, month: m.month, year: m.year }))
  const last = data.chart.at(-1)

  const rfqHref = `/rfq?productId=${p.id}${a.suggestedQty ? `&qty=${a.suggestedQty}` : ''}`
  const batchMenu = (b) => [
    { key: 'l', label: t('menu.listOnMarket'), icon: 'tag', disabled: b.status === 'expired', onSelect: () => router.push(`/listings?sheet=new&product=${encodeURIComponent(p.id)}&batch=${encodeURIComponent(b.id)}`) },
    { key: 'w', label: t('menu.writeOff'), icon: 'trash', variant: 'destructive', separatorBefore: true, disabled: b.max <= 0, onSelect: () => actions.writeOff(b.id) },
  ]

  const columns = [
    {
      key: 'batch', header: t('columns.batch'), mobile: 'title',
      cell: (b) => <TwoLine value={<bdi dir="ltr">{b.id}</bdi>} caption={t('product.batches.branchQty', { branch: f.branch(b.branchId), qty: f.n(b.qtyOnHand), unit: u(b.qtyOnHand) })} />,
    },
    {
      key: 'cost', header: t('columns.costAndPrice'), width: 200, hideBelow: 'lg',
      cell: (b) => <TwoLine value={t('cells.costShort', { amount: f.money2(b.costHalalas) })} caption={t('cells.priceShort', { amount: f.money2(b.priceHalalas) })} />,
    },
    {
      key: 'expiry', header: t('columns.expiry'), width: 170, mobile: 'meta',
      cell: (b) => (b.expiry ? <TwoLine value={f.hijri(b.expiry)} caption={f.expiryCaption(b.daysToExpiry)} /> : <TwoLine value={t('cells.noExpiry')} caption="—" />),
    },
    { key: 'status', header: t('columns.status'), width: 130, mobile: 'status', cell: (b) => <ToneBadge tone={BATCH_TONE[b.display]}>{t(`batchStatus.${b.display}`)}</ToneBadge> },
    {
      key: 'profit', header: t('columns.expectedProfit'), width: 120, hideBelow: 'lg', mobile: 'amount',
      cell: (b) => (
        <span className={cn('type-label', b.status === 'expired' ? 'text-destructive' : 'text-foreground')}>
          <bdi>{f.money(b.status === 'expired' ? -b.qtyOnHand * b.costHalalas : b.qtyOnHand * (b.priceHalalas - b.costHalalas))}</bdi>
        </span>
      ),
    },
  ]

  const insight = [
    { key: 'avg', icon: 'chart', title: t('product.assistant.avgDaily'), meta: t('product.assistant.last90Days'), value: f.qtyUnit(a.avgDaily90, p.unit) },
    { key: 'lasts', icon: 'timer-1', title: t('product.assistant.lasts'), meta: t('product.assistant.atCurrentRate'), value: a.lastsDays != null ? t('product.assistant.days', { days: f.n(a.lastsDays) }) : '—' },
    {
      key: 'rp', icon: 'refresh', title: t('product.assistant.reorderPoint'), meta: t('product.assistant.reorderPointSub', { lead: f.n(a.lead), safety: f.n(a.safety) }),
      value: f.qtyUnit(a.reorderPoint, p.unit),
    },
    {
      key: 'sq', icon: 'shopping-cart', title: t('product.assistant.suggestedQty'),
      meta: a.suggestedCoverDays != null ? t('product.assistant.suggestedQtySub', { days: f.n(a.suggestedCoverDays) }) : null,
      value: a.suggestedQty != null ? f.qtyUnit(a.suggestedQty, p.unit) : '—', valueClass: 'text-primary',
    },
    a.sellFirst && {
      key: 'sf', icon: 'calendar', tone: 'warning', title: t('product.assistant.sellFirst'),
      meta: <>{t('product.assistant.sellFirstSub', { batch: ltr(a.sellFirst.id), days: f.n(a.sellFirst.days) })}</>,
      value: f.qtyUnit(a.sellFirst.qty, p.unit), valueClass: 'text-warning-soft-foreground',
    },
  ].filter(Boolean)

  return (
    <>
      <PageCrumbs
        items={[
          { label: t('crumbs.home'), href: '/dashboard' },
          { label: t('title'), href: '/stock' },
          { label: t('crumbs.products'), href: '/stock' },
          { label: f.pick(p.name) },
        ]}
      />
      <PageHeader
        title={f.pick(p.name)}
        secondary={{ label: t('actions.editProduct'), icon: 'edit-2', onClick: () => actions.editProduct(p.id), tour: 'stock-edit-product' }}
        primary={{ label: t('actions.addBatch'), icon: 'add', onClick: () => actions.addBatch(p.id) }}
      />

      <ProductStrip p={p} f={f} onChangeImage={() => actions.editProduct(p.id, { focus: 'image' })} />

      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="stock-product-kpis">
        <StatCard
          label={t('product.kpi.available')} icon="calendar-tick" trend="up" value={f.n(k.available)}
          delta={k.received30 ? `+${f.n(k.received30)}` : undefined}
          caption={t('product.kpi.availableCaption', { unit: u(k.available), batches: f.batchCount(k.batchCount) })}
        />
        <StatCard
          label={t('product.kpi.valueAtCost')} icon="timer-1" value={whole(k.valueHalalas)} delta={f.batchCount(k.batchCount)}
          caption={t('product.kpi.valueCaption', { amount: formatAmount(k.avgCostHalalas), unit: u(1) })}
        />
        <StatCard
          label={t('product.kpi.sales30')} icon="calendar-tick" trend={k.trendPct < 0 ? 'down' : 'up'} value={f.n(k.sales30)} delta={pct(k.trendPct)}
          caption={t('product.kpi.sales30Caption', { unit: u(k.sales30), qty: f.n(k.daily30) })}
        />
        <StatCard
          label={t('product.kpi.expectedProfit')} icon="timer-1" value={whole(k.profitHalalas)}
          delta={k.profitPct != null ? formatPercent(k.profitPct, { locale: 'en' }) : undefined} caption={t('product.kpi.profitCaption')}
        />
      </div>

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-6">
        <ChartCard
          type="area"
          title={t('product.chart.title')}
          period={t('product.chart.subtitle', { unit: u(2), year: last?.year ?? '' })}
          trend={pct(p.trendPct)}
          trendTone={p.trendPct < 0 ? 'destructive' : 'success'}
          data={chartData}
          series={[{ key: 'value', label: t('product.chart.series') }]}
          yTickFormatter={(v) => f.n(v)}
          valueFormatter={(v) => f.qtyUnit(v, p.unit)}
          footer={last ? t('product.chart.footer', { month: t(`product.chart.monthsLong.${last.month}`), qty: f.n(last.qty), unit: u(last.qty) }) : undefined}
          fill
          className="lg:p-6"
        />
        <Card className="h-full gap-4" data-tour="stock-product-assistant">
          <CardHeader>
            <CardTitle>{t('product.assistant.title')}</CardTitle>
            <CardDescription>{t('product.assistant.subtitle')}</CardDescription>
            <CardAction>
              <Badge variant="secondary" tone="solid">{t('product.assistant.updatedDaily')}</Badge>
            </CardAction>
          </CardHeader>
          <ListRows>
            {insight.map((r) => (
              <ListRow
                key={r.key} icon={r.icon} tone={r.tone ?? 'primary'} title={r.title} meta={r.meta}
                trailing={<span className={cn('type-label text-foreground', r.valueClass)}><bdi>{r.value}</bdi></span>}
              />
            ))}
          </ListRows>
          <ActionGroup className="mt-auto">
            <Button variant="outline" onClick={() => router.push(`/listings?sheet=new&product=${encodeURIComponent(p.id)}`)} data-tour="stock-list-discount">
              <Icon name="discount-shape" size={16} />
              {t('product.assistant.listAtDiscount')}
            </Button>
            <Button onClick={() => router.push(rfqHref)} data-tour="stock-request-quotes">
              <Icon name="document-text" size={16} />
              {t('product.assistant.requestQuotes', { qty: f.n(a.suggestedQty ?? 0), unit: u(a.suggestedQty ?? 0) })}
            </Button>
          </ActionGroup>
        </Card>
      </div>

      <TableCard data-tour="stock-product-batches">
        <CardHeader>
          <CardTitle>{t('product.batches.title')}</CardTitle>
          <CardDescription>{t('product.batches.subtitle')}</CardDescription>
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => actions.addBatch(p.id)} data-tour="stock-product-add-batch">
              <Icon name="add" size={16} />
              {t('actions.addBatch')}
            </Button>
          </CardAction>
        </CardHeader>
        <DataTable
          columns={columns} rows={data.batches} caption={t('product.batches.title')} actionsHeader={t('actions.more')}
          rowActions={(b) => <RowMenu title={b.id} items={batchMenu(b)} />}
          empty={<Empty icon="additem" title={t('productSheet.noBatches.title')} description={t('productSheet.noBatches.description')} />}
        />
      </TableCard>

      <ActionRow>
        <Button variant="outline" onClick={() => actions.editProduct(p.id)} data-tour="stock-edit-product">
          <Icon name="edit-2" size={16} />
          {t('actions.editProduct')}
        </Button>
      </ActionRow>
    </>
  )
}
