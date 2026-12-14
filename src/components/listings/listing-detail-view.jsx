'use client'

// Listing detail (Figma AR 99:1834 · EN 106:15171 · 768 103:7327; map §3.4). Header actions follow the status
// (map proposal): active → Pause + Edit; paused → Resume + Edit; draft → Edit + «اعرضها بالسوق»; ended → relist.
// Overlays in the URL: `?sheet=edit`, `?pause=1`, `?end=1`, `?del=1`.
import * as React from 'react'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { PageHeader } from '@/components/nabdi/page-header'
import { StatCard } from '@/components/nabdi/stat-card'
import { ActionRow } from '@/components/supply/action-row'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { SO_TONE, dealPct } from '@/lib/domain/listings-view'
import { KeyValue, RowMenu } from './parts'
import { EndDialog, PauseDialog } from './listing-dialogs'
import { ListingSheet } from './listing-sheet'
import { useListingActions, useListingsFormat, useListingsQuery } from './use-listings'

const DEFAULTS = {}

export function ListingDetailView({ data }) {
  const f = useListingsFormat(data.branches)
  const { t } = f
  const query = useListingsQuery(DEFAULTS)
  const actions = useListingActions()
  const { row, product, kpis, result, market } = data
  const sp = query.sp
  const name = f.pick(product.name)
  const unit = (q) => f.unit(product.unit, q)
  const editable = data.form.editable.find((l) => l.id === row.id) ?? null
  const [busy, setBusy] = React.useState(false)
  const close = () => query.closeOverlays()

  const run = async (fn) => {
    setBusy(true)
    await fn()
    setBusy(false)
  }
  const openEdit = () => query.set({ sheet: 'edit' })
  const publish = () => run(() => actions.publish(row))
  const resume = () => run(() => actions.resume(row))
  const relistHref = row.relistBatchId ? `/listings?sheet=new&product=${encodeURIComponent(row.productId)}&batch=${encodeURIComponent(row.relistBatchId)}` : null

  // Subtitle (map §3.4 Page Header).
  const pct = dealPct(row.priceHalalas, row.wasPriceHalalas)
  const code = row.code ?? '—'
  let subtitle
  if (row.status === 'draft') subtitle = t('detail.subtitleDraft_proposed', { code })
  else if (row.isDeal && pct) subtitle = t('detail.subtitleDeal', { pct, date: f.hijri(row.startedAt), code })
  else subtitle = t('detail.subtitle_proposed', { date: f.hijri(row.startedAt), code })

  // Header actions per status. Arabic: primary rightmost (ActionGroup).
  const more = (items) => <RowMenu key="m" title={name} items={items} />
  let headerActions = []
  let primary = null
  const outline = (key, label, icon, onClick) => (
    <Button key={key} variant="outline" onClick={onClick} disabled={busy}>
      <Icon name={icon} size={16} />
      {label}
    </Button>
  )
  const main = (key, label, icon, onClick, href) =>
    href ? (
      <Button key={key} asChild>
        <Link href={href}>
          <Icon name={icon} size={16} />
          {label}
        </Link>
      </Button>
    ) : (
      <Button key={key} onClick={onClick} disabled={busy}>
        <Icon name={icon} size={16} />
        {label}
      </Button>
    )
  const endItem = { key: 'x', label: t('actions.endListing_proposed'), icon: 'close-circle', variant: 'destructive', onSelect: () => query.set({ end: '1' }) }
  if (row.status === 'active') {
    headerActions = [more([endItem]), outline('p', t('actions.pauseListing'), 'info-circle', () => query.set({ pause: '1' })), main('e', t('actions.editListing'), 'edit-2', openEdit)]
    primary = { label: t('actions.editListing'), icon: 'edit-2', onClick: openEdit }
  } else if (row.status === 'paused') {
    headerActions = [more([endItem]), outline('r', t('actions.resumeListing_proposed'), 'play', resume), main('e', t('actions.editListing'), 'edit-2', openEdit)]
    primary = { label: t('actions.editListing'), icon: 'edit-2', onClick: openEdit }
  } else if (row.status === 'draft') {
    const del = { key: 'd', label: t('actions.deleteDraft_proposed'), icon: 'trash', variant: 'destructive', onSelect: () => query.set({ del: '1' }) }
    headerActions = [more([del]), outline('e', t('actions.editListing'), 'edit-2', openEdit), main('p', t('actions.publishDraft_proposed'), 'shop', publish)]
    primary = { label: t('actions.publishDraft_proposed'), icon: 'shop', onClick: publish }
  } else if (relistHref) {
    headerActions = [main('l', t('actions.relist_proposed'), 'repeat', null, relistHref)]
    primary = { label: t('actions.relist_proposed'), icon: 'repeat', href: relistHref }
  }

  return (
    <>
      <PageCrumbs items={[{ label: t('crumbs.home'), href: '/dashboard' }, { label: t('crumbs.listings'), href: '/listings' }, { label: name }]} />
      <PageHeader
        title={name}
        description={subtitle}
        actions={headerActions.length ? headerActions : undefined}
        primary={primary ?? undefined}
      />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6">
        <StatCard
          label={t('detail.kpi.listed')} icon="box" value={`${f.n(kpis.listed)} ${unit(kpis.listed)}`}
          delta={f.n(kpis.batchCount)} tone="secondary" caption={t('detail.kpi.fromBatches', { count: kpis.batchCount })}
        />
        <StatCard
          label={t('detail.kpi.sold')} icon="shopping-cart" value={`${f.n(kpis.sold)} ${unit(kpis.sold)}`}
          delta={`${kpis.soldPct}%`} tone="secondary" caption={t('detail.kpi.ofListed')}
        />
        <StatCard
          label={t('detail.kpi.views')} icon="eye" value={f.n(kpis.views)} delta={f.n(kpis.buyers)} tone="secondary"
          caption={t('detail.kpi.requestedBy', { count: kpis.buyers })}
        />
        <StatCard
          label={t('detail.kpi.result')} icon="chart"
          value={<span className={cn(result.net < 0 && 'text-destructive', result.net > 0 && 'text-success')}>{f.money2(result.net)}</span>}
          delta={t('detail.kpi.qtyBadge', { qty: f.n(result.qty), unit: unit(result.qty) })} tone="secondary"
          caption={t('detail.kpi.insteadOf', { amount: f.money(result.insteadOf) })}
        />
      </div>
      <BatchesCard data={data} f={f} unit={unit} />
      <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
        <ResultCard data={data} f={f} unit={unit} />
        <MarketCard data={data} f={f} unit={unit} />
      </div>
      <SalesCard data={data} f={f} unit={unit} />
      {(row.status === 'active' || row.status === 'paused' || row.status === 'draft') && (
        <ActionRow>
          {row.status === 'draft' && outline('d', t('actions.deleteDraft_proposed'), 'trash', () => query.set({ del: '1' }))}
          {row.status === 'draft' && outline('e', t('actions.editListing'), 'edit-2', openEdit)}
          {row.status !== 'draft' && outline('x', t('actions.endListing_proposed'), 'close-circle', () => query.set({ end: '1' }))}
          {row.status === 'paused' && outline('r', t('actions.resumeListing_proposed'), 'play', resume)}
          {row.status === 'active' && outline('p', t('actions.pauseListing'), 'info-circle', () => query.set({ pause: '1' }))}
        </ActionRow>
      )}
      <ListingSheet mode="edit" open={sp.get('sheet') === 'edit' && !!editable} onOpenChange={(o) => !o && close()} form={data.form} listing={editable} />
      <PauseDialog row={sp.get('pause') && row.status === 'active' ? row : null} onOpenChange={(o) => !o && close()} />
      <EndDialog row={sp.get('end') && row.status !== 'ended' && row.status !== 'draft' ? row : null} kind="end" after="/listings/ended" onOpenChange={(o) => !o && close()} />
      <EndDialog row={sp.get('del') && row.status === 'draft' ? row : null} kind="del" after="/listings/ended" onOpenChange={(o) => !o && close()} />
    </>
  )
}

function BatchesCard({ data, f, unit }) {
  const { t } = f
  const tone = { sellsFirst: 'warning', next: 'secondary', soldOut: 'outline' }
  const label = { sellsFirst: t('detail.batches.sellsFirst'), next: t('detail.batches.next'), soldOut: t('detail.batches.soldOut_proposed') }
  const columns = [
    {
      key: 'batch', header: t('detail.batches.cols.batch'), mobile: 'title',
      cell: (b) => <TwoLine value={<bdi dir="ltr">{b.id}</bdi>} caption={t('detail.batches.cost', { price: f.money2(b.costHalalas) })} />,
    },
    {
      key: 'qty', header: t('detail.batches.cols.qty'), width: 190, mobile: 'meta',
      cell: (b) => <TwoLine value={t('detail.batches.left', { left: f.n(b.left), listed: f.n(b.listed) })} caption={t('detail.batches.soldFrom', { qty: f.n(b.sold) })} />,
    },
    {
      key: 'expiry', header: t('detail.batches.cols.expiry'), width: 200, hideBelow: 'lg',
      cell: (b) => <TwoLine value={b.expiry ? t('detail.batches.expires', { date: f.hijri(b.expiry) }) : '—'} caption={b.days != null ? t('detail.batches.inDays', { days: Math.max(0, b.days) }) : null} />,
    },
    {
      key: 'order', header: t('detail.batches.cols.order'), width: 140, mobile: 'status',
      cell: (b) => <Badge variant={tone[b.order]} tone="soft">{label[b.order]}</Badge>,
    },
    {
      key: 'value', header: t('detail.batches.cols.value'), width: 170, hideBelow: 'lg', mobile: 'amount',
      cell: (b) => <span className="type-price whitespace-nowrap text-foreground"><bdi>{f.money2(b.valueHalalas)}</bdi></span>,
    },
  ]
  return (
    <Card className="min-w-0 gap-4">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.batches.title')}</CardTitle>
        <CardDescription>{t('detail.batches.caption')}</CardDescription>
      </div>
      <DataTable columns={columns} rows={data.batches} caption={t('detail.batches.title')} />
    </Card>
  )
}

function ResultCard({ data, f, unit }) {
  const { t } = f
  const r = data.result
  let alert = null
  if (!r.qty) alert = <Alert variant="info"><AlertDescription>{t('detail.result.noSales_proposed')}</AlertDescription></Alert>
  else if (r.net < 0)
    alert = (
      <Alert variant="info">
        <AlertTitle>{t('detail.result.lossTitle')}</AlertTitle>
        <AlertDescription>{t('detail.result.lossBody', { qty: f.n(r.total), unit: unit(r.total), amount: f.money2(r.insteadOf), loss: f.money2(-r.net) })}</AlertDescription>
      </Alert>
    )
  else
    alert = (
      <Alert variant="info">
        <AlertTitle>{t('detail.result.profitTitle_proposed')}</AlertTitle>
        <AlertDescription>{t('detail.result.profitBody_proposed', { amount: f.money2(r.net), qty: f.n(r.qty), unit: unit(r.qty), pct: r.marginPct ?? 0 })}</AlertDescription>
      </Alert>
    )
  return (
    <Card className="h-full gap-4">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.result.title')}</CardTitle>
        <CardDescription>{t('detail.result.caption', { qty: f.n(r.qty), unit: unit(r.qty) })}</CardDescription>
      </div>
      <dl className="flex flex-col gap-1">
        <KeyValue label={t('detail.result.sales', { qty: f.n(r.qty), price: f.price(r.avgPrice) })} value={f.money2(r.revenue)} />
        <KeyValue label={t('detail.result.cost', { qty: f.n(r.qty), price: f.price(r.avgCost) })} value={f.money2(r.cost)} />
        <KeyValue label={t('detail.result.net')} value={f.money2(r.net)} emphasis tone={r.net < 0 ? 'loss' : r.net > 0 ? 'profit' : undefined} />
      </dl>
      <div className="flex-1" />
      {alert}
    </Card>
  )
}

function MarketCard({ data, f, unit }) {
  const { t } = f
  const m = data.market
  const cheapest = m.cheapestOtherHalalas == null || m.priceHalalas < m.cheapestOtherHalalas
  const suggest = m.cheapestOtherHalalas != null ? Math.max(m.floorHalalas, m.cheapestOtherHalalas - 50) : m.priceHalalas
  return (
    <Card className="h-full gap-4">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.market.title')}</CardTitle>
        <CardDescription>{t('detail.market.caption', { count: m.providers })}</CardDescription>
      </div>
      <dl className="flex flex-col gap-1">
        <KeyValue label={t('detail.market.yourPrice')} value={f.money2(m.priceHalalas)} />
        <KeyValue label={t('detail.market.median')} value={m.medianHalalas == null ? '—' : f.money2(m.medianHalalas)} />
        <KeyValue label={t('detail.market.cheapestOther')} value={m.cheapestOtherHalalas == null ? '—' : f.money2(m.cheapestOtherHalalas)} />
        <KeyValue
          label={m.isDealBand ? t('detail.market.floorDeal_proposed', { pct: m.maxDiscountPct }) : t('detail.market.floor')}
          value={f.money2(m.floorHalalas)}
        />
      </dl>
      <div className="flex-1" />
      {cheapest ? (
        <Alert variant="info">
          <AlertTitle>{t('detail.market.cheapestTitle')}</AlertTitle>
          <AlertDescription>{t('detail.market.cheapestBody', { qty: f.n(m.firstLeft), unit: unit(m.firstLeft) })}</AlertDescription>
        </Alert>
      ) : (
        <Alert variant="info">
          <AlertTitle>{t('detail.market.aboveTitle_proposed')}</AlertTitle>
          <AlertDescription>{t('detail.market.aboveBody_proposed', { price: f.money2(suggest) })}</AlertDescription>
        </Alert>
      )}
    </Card>
  )
}

function SalesCard({ data, f, unit }) {
  const { t } = f
  const s = data.sales
  const caption = [t('detail.sales.caption', { count: s.count }), s.oneBatch ? t('detail.sales.captionOneBatch') : null].filter(Boolean).join(' · ')
  const columns = [
    {
      key: 'buyer', header: t('detail.sales.cols.buyer'), mobile: 'title',
      cell: (r) => <TwoLine value={f.pick(r.buyer) || '—'} caption={<bdi dir="ltr">{r.soId}</bdi>} />,
    },
    {
      key: 'qty', header: t('detail.sales.cols.qty'), width: 150, mobile: 'meta',
      cell: (r) => <TwoLine value={`${f.n(r.qty)} ${unit(r.qty)}`} caption={r.batchId ? <bdi dir="ltr">{r.batchId}</bdi> : null} />,
    },
    { key: 'date', header: t('detail.sales.cols.date'), width: 170, hideBelow: 'lg', cell: (r) => <span className="type-body-sm text-foreground">{f.hijri(r.at)}</span> },
    {
      key: 'status', header: t('detail.sales.cols.status'), width: 140, mobile: 'status',
      cell: (r) => <Badge variant={SO_TONE[r.status] ?? 'secondary'} tone="soft">{t(`detail.sales.status_proposed.${r.status}`)}</Badge>,
    },
    {
      key: 'amount', header: t('detail.sales.cols.amount'), width: 150, hideBelow: 'lg', mobile: 'amount',
      cell: (r) => <span className="type-price whitespace-nowrap text-foreground"><bdi>{f.money2(r.amountHalalas)}</bdi></span>,
    },
  ]
  return (
    <Card className="min-w-0 gap-4">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.sales.title')}</CardTitle>
        <CardDescription>{caption}</CardDescription>
      </div>
      {s.rows.length ? (
        <DataTable
          columns={columns} rows={s.rows} getRowKey={(r) => r.key} caption={t('detail.sales.title')}
          rowHref={(r) => `/sales-orders/${r.soId}`} rowLabel={(r) => `${r.soId} · ${f.pick(r.buyer)}`}
        />
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('detail.sales.empty_proposed')}</p>
      )}
    </Card>
  )
}
