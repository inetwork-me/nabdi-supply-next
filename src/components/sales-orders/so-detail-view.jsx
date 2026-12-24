'use client'

// SO detail (Figma AR 110:1755 · EN 115:13640 · 768 113:8876; map §4.4).
// Header (status-driven actions) → reply Alert (new) → Items → [Buyer · Delivery & payment · Totals] → Order history
// (proposal, after accepting). Overlays in the URL: ?decline=1, ?cancel=1, ?ship=1; ?print=1 prints the waybill.
import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { PageHeader } from '@/components/nabdi/page-header'
import { ActionRow } from '@/components/supply/action-row'
import { CHANNELS as CHANNEL_LABELS } from '@/components/supply/channel-rows'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { SummaryBox } from '@/components/supply/summary-box'
import { ltr } from '@/lib/domain/ids'
import { formatMoney } from '@/lib/money'
import { reasonMessageKey } from '@/lib/domain/sales-orders-view'
import { KeyValue, RowMenu, SoBadge } from './parts'
import { CancelSoDialog, DeclineDialog } from './so-dialogs'
import { ShipSheet } from './ship-sheet'
import { Waybill } from './waybill'
import { useSoActions, useSoFormat, useSoQuery } from './use-so'

const ORDER_BADGE = { available: ['success', 'detail.items.available'], sellsFirst: ['warning', 'detail.items.sellsFirst'], short: ['destructive', 'detail.items.short_proposed'] }
const TIMELINE_ICON = {
  received: ['receipt-2', 'primary'], accepted: ['tick-circle', 'primary'], preparing: ['box', 'primary'], ready: ['box-tick', 'primary'],
  shipped: ['truck-fast', 'info'], delivered: ['tick-circle', 'success'], declined: ['close-circle', 'destructive'], cancelled: ['close-circle', 'destructive'],
}

export function SoDetailView({ data }) {
  const f = useSoFormat()
  const { t } = f
  const query = useSoQuery()
  const actions = useSoActions()
  const { so, row } = data
  const buyer = f.pick(data.buyer?.name)
  const a = row.actions
  const order = { id: so.id, buyer, totalHalalas: data.totals.total, status: so.status }
  const [busy, setBusy] = React.useState(null)
  const run = async (key, fn) => {
    setBusy(key)
    const res = await fn()
    if (!res || key !== 'accept') setBusy(null)
  }

  // ?print=1 (Dashboard "Print waybill", row menu): print once, then drop the param.
  const printParam = query.sp.get('print') === '1'
  React.useEffect(() => {
    if (!printParam || !a.print) return undefined
    const id = setTimeout(() => {
      window.print()
      query.set({ print: null })
    }, 300)
    return () => clearTimeout(id)
  }, [printParam, a.print, query])
  const print = () => window.print()

  const btn = (key, { label, icon, onClick, variant = 'outline', disabled, tooltip }) => {
    const b = (
      <Button key={key} variant={variant} onClick={onClick} disabled={disabled || busy === key} loading={busy === key} data-tour={{ accept: 'so-accept', decline: 'so-decline', ready: 'so-ready', ship: 'so-ship', deliver: 'so-deliver', cancel: 'so-cancel', print: 'so-print' }[key]}>
        <Icon name={icon} size={16} />
        {label}
      </Button>
    )
    return tooltip ? <SimpleTooltip key={key} label={tooltip}><span tabIndex={0} className="inline-flex rounded-md">{b}</span></SimpleTooltip> : b
  }
  const acceptAction = () => run('accept', () => actions.accept({ id: so.id, buyer, dueAt: so.dueAt }, { go: true }))
  const shortTip = data.short ? t('detail.items.shortHint_proposed') : undefined
  const secondary = []
  let primary = null
  if (a.accept) {
    secondary.push(btn('decline', { label: t('actions.decline'), icon: 'close-circle', onClick: () => query.set({ decline: 1 }) }))
    primary = { key: 'accept', label: t('actions.accept'), icon: 'tick-circle', onClick: acceptAction, disabled: data.short, tooltip: shortTip }
  } else if (a.markReady) {
    secondary.push(btn('cancel', { label: t('actions.cancelOrder_proposed'), icon: 'close-circle', onClick: () => query.set({ cancel: 1 }) }))
    primary = { key: 'ready', label: t('actions.markReady_proposed'), icon: 'box-tick', onClick: () => run('ready', () => actions.ready({ id: so.id, buyer })) }
  } else if (a.ship) {
    secondary.push(btn('cancel', { label: t('actions.cancelOrder_proposed'), icon: 'close-circle', onClick: () => query.set({ cancel: 1 }) }))
    secondary.push(btn('print', { label: t('actions.printWaybill_proposed'), icon: 'printer', onClick: print }))
    primary = { key: 'ship', label: t('actions.ship'), icon: 'truck-fast', onClick: () => query.set({ ship: 1 }) }
  } else if (a.deliver) {
    secondary.push(btn('print', { label: t('actions.printWaybill_proposed'), icon: 'printer', onClick: print }))
    primary = { key: 'deliver', label: t('actions.markDelivered_proposed'), icon: 'tick-circle', onClick: () => run('deliver', () => actions.deliver({ id: so.id, buyer })) }
  }
  const primaryBtn = primary && btn(primary.key, { ...primary, variant: 'default' })

  return (
    <>
      <PageCrumbs
        items={[
          { label: t('crumbs.home'), href: '/dashboard' },
          { label: t('crumbs.salesOrders'), href: '/sales-orders' },
          { label: so.id },
        ]}
      />
      <div className="flex flex-col gap-4 print:hidden lg:gap-6">
        <PageHeader
          title={t('detail.title', { id: ltr(so.id) })}
          actions={primaryBtn ? [...secondary, primaryBtn] : secondary.length ? secondary : undefined}
          primary={primary && !primary.disabled ? { label: primary.label, icon: primary.icon, onClick: primary.onClick, tour: { accept: 'so-accept', ready: 'so-ready', ship: 'so-ship', deliver: 'so-deliver' }[primary.key] } : undefined}
        />
        {so.status === 'new' && <ReplyAlert data={data} f={f} />}
        {so.status !== 'new' && (
          <div className="flex items-center gap-2" data-tour="so-status">
            <SoBadge display={row.display} label={f.status(row.display)} />
          </div>
        )}
        <ItemsCard data={data} f={f} />
        <div className="grid items-stretch gap-4 lg:grid-cols-3 lg:gap-6">
          <BuyerCard data={data} f={f} />
          <DeliveryCard data={data} f={f} />
          <TotalsCard data={data} f={f} />
        </div>
        {so.status !== 'new' && <TimelineCard data={data} f={f} />}
        {(secondary.length > 0 || primaryBtn) && (
          <ActionRow>
            {secondary}
            {primaryBtn}
          </ActionRow>
        )}
      </div>
      {a.print && <Waybill data={data} f={f} />}
      <DeclineDialog order={order} open={a.decline && query.sp.get('decline') === '1'} onOpenChange={(o) => !o && query.set({ decline: null })} />
      <CancelSoDialog order={order} open={a.cancel && query.sp.get('cancel') === '1'} onOpenChange={(o) => !o && query.set({ cancel: null })} />
      <ShipSheet form={data.ship} open={a.ship && query.sp.get('ship') === '1'} onOpenChange={(o) => !o && query.set({ ship: null })} />
      {busy === 'accept' && <span className="sr-only" role="status">{t('actions.accept')}</span>}
    </>
  )
}

function ReplyAlert({ data, f }) {
  const { t } = f
  const late = data.row.display.key === 'replyLate'
  const by = data.so.replyBy ?? (data.so.createdAt ? new Date(new Date(data.so.createdAt).getTime() + data.replyHours * 3600000).toISOString() : null)
  const title = late ? t('status.replyLate_proposed') : f.isToday(by, data.today) ? t('detail.replyTitle', { time: f.time(by) }) : `${f.hijri(by)} ${f.time(by)}`
  return (
    <Alert variant={late ? 'destructive' : 'warning'} icon="danger" data-tour="so-reply">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{/* Figma's replyBody says the order cancels itself; v1 has no auto-cancel (decision 49), so the true copy is used. */}
      {t('detail.replyBody_proposed', { hours: data.replyHours })}</AlertDescription>
    </Alert>
  )
}

function ItemsCard({ data, f }) {
  const { t } = f
  const router = useRouter()
  const planned = data.so.status === 'new'
  const batchesCell = (l) =>
    l.picks.length ? (
      <div className="flex flex-col gap-1">
        {l.picks.map((p) => (
          <TwoLine
            key={p.batchId} className="[&>span:first-child]:type-body-sm"
            value={<bdi dir="ltr">{p.batchId}</bdi>}
            caption={`${t('detail.items.expires', { date: f.month(p.expiry) })}${l.picks.length > 1 ? ` · ${f.qty(p.qty, l.product?.unit)}` : ''}`}
          />
        ))}
      </div>
    ) : (
      '—'
    )
  const columns = [
    {
      key: 'product', header: t('detail.items.cols.product'), mobile: 'title',
      cell: (l) => (
        <>
          <TwoLine className="max-lg:hidden" value={f.pick(l.product?.name)} caption={<bdi dir="ltr">{l.product?.code}</bdi>} />
          <TwoLine className="lg:hidden" value={f.pick(l.product?.name)} caption={t('detail.items.qtyCode', { qty: f.n(l.qty), unit: f.unit(l.product?.unit, l.qty), code: ltr(l.product?.code ?? '') })} />
        </>
      ),
    },
    {
      key: 'qty', header: t('detail.items.cols.qty'), width: 170, hideBelow: 'lg',
      cell: (l) => (
        <TwoLine
          className="[&>span:first-child]:type-body-sm" value={f.qty(l.qty, l.product?.unit)}
          caption={l.sub ? t(`detail.items.${l.sub.kind}`, { qty: f.n(l.sub.qty) }) : null}
        />
      ),
    },
    { key: 'batch', header: t('detail.items.cols.batch'), width: 170, mobile: 'meta', cell: batchesCell },
    {
      key: 'order', header: t('detail.items.cols.order'), width: 130, hideBelow: 'lg',
      cell: (l) => {
        const [tone, key] = ORDER_BADGE[l.order]
        return <Badge variant={tone} tone="soft">{t(key)}</Badge>
      },
    },
    {
      key: 'amount', header: t('detail.items.cols.amount'), width: 140, mobile: 'amount',
      cell: (l) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money2(l.netHalalas)}</bdi></span>,
    },
  ]
  return (
    <Card className="min-w-0 gap-4" data-tour="so-items">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.items.title')}</CardTitle>
        <CardDescription>{t(planned ? 'detail.items.captionPlan_proposed' : 'detail.items.captionReserved')}</CardDescription>
      </div>
      <DataTable
        columns={columns} rows={data.lines} getRowKey={(l) => l.key} caption={t('detail.items.title')} actionsHeader={t('cols.actions')}
        rowActions={(l) => {
          const items = l.picks.map((p) => ({
            key: `b-${p.batchId}`, label: `${t('shipSheet.batch')} ${p.batchId}`, icon: 'eye',
            onSelect: () => router.push(`/stock/batches?q=${encodeURIComponent(p.batchId)}`),
          }))
          if (l.listingId) items.push({ key: 'l', label: t('actions.viewListings'), icon: 'shop', onSelect: () => router.push(`/listings/${encodeURIComponent(l.listingId)}`) })
          return items.length ? <RowMenu title={f.pick(l.product?.name)} items={items} /> : null
        }}
      />
    </Card>
  )
}

function BuyerCard({ data, f }) {
  const { t } = f
  const b = data.buyer
  if (!b) return <Card className="h-full" />
  const meta = b.rating == null ? t('detail.buyer.newBuyer_proposed') : t('detail.buyer.meta', { rating: Number(b.rating).toFixed(1), count: f.n(b.ordersFulfilled) })
  const star = meta.indexOf('★')
  const h = data.buyerHistory
  const last = h.last
  const lastText = last
    ? last.status === 'delivered' ? t('detail.buyer.lastDelivered', { date: f.short(last.date) }) : `${f.status(last.display)} ${f.short(last.date)}`
    : '—'
  return (
    <Card className="h-full gap-3" data-tour="so-buyer">
      <CardTitle as="h2">{t('detail.buyer.title')}</CardTitle>
      <ListRow
        icon="hospital" title={f.pick(b.name)}
        meta={star >= 0 ? <>{meta.slice(0, star)}<span className="text-warning" aria-hidden="true">★</span>{meta.slice(star + 1)}</> : meta}
      />
      <dl className="flex flex-col gap-2 pt-2">
        <KeyValue label={t('detail.buyer.city')} value={b.area ? t('detail.buyer.cityValue', { city: f.pick(b.city), area: f.pick(b.area) }) : f.pick(b.city) || '—'} />
        <KeyValue label={t('detail.buyer.orderedBefore')} value={t('detail.buyer.times', { count: h.count })} />
        <KeyValue label={t('detail.buyer.lastOrder')} value={lastText} />
      </dl>
      {/* No contact number → no action (hidden rather than a dead button). */}
      {data.row.whatsapp && (
        <div className="mt-auto pt-3">
          <Button variant="outline" className="w-full" asChild data-tour="so-message-buyer">
            <a href={data.row.whatsapp} target="_blank" rel="noopener noreferrer">
              <Icon name="message" size={16} />
              {t('actions.messageBuyer')}
            </a>
          </Button>
        </div>
      )}
    </Card>
  )
}

function DeliveryCard({ data, f }) {
  const { t, locale } = f
  const { so } = data
  const s = so.shipping ?? {}
  const city = f.pick(data.buyer?.city)
  const to = so.deliverTo ? [f.pick(so.deliverTo), city].filter(Boolean).join(' · ') : [city, f.pick(data.buyer?.area)].filter(Boolean).join(' · ')
  let method = t('detail.delivery.ownDriver')
  if (s.method === 'courier') method = s.carrier ? `${t('detail.delivery.courier_proposed')} · ${s.carrier}` : t('detail.delivery.courier_proposed')
  else if (s.method === 'pickup') method = t('detail.delivery.pickup_proposed')
  else if (s.driver) method = `${method} · ${f.pick(s.driver)}`
  const sent = so.sentVia
    ? CHANNEL_LABELS.filter((c) => (c.key === 'print' ? so.sentVia.printed : so.sentVia[c.key])).map((c) => c.label[locale]).join(locale === 'ar' ? '، ' : ', ')
    : ''
  return (
    <Card className="h-full gap-3" data-tour="so-delivery">
      <CardTitle as="h2">{t('detail.delivery.title')}</CardTitle>
      <dl className="flex flex-col gap-2">
        <KeyValue label={t('detail.delivery.to')} value={to || '—'} />
        <KeyValue label={t('detail.delivery.by')} value={f.hijri(so.dueAt)} />
        <KeyValue label={t('detail.delivery.from')} value={f.pick(data.branch?.name) || '—'} />
        <KeyValue label={t('detail.delivery.shipping')} value={method} />
        {s.trackingNo && <KeyValue label={t('detail.delivery.tracking_proposed')} value={<bdi dir="ltr">{s.trackingNo}</bdi>} />}
        {s.cartons != null && so.status !== 'new' && <KeyValue label={t('detail.delivery.cartons_proposed')} value={f.n(s.cartons)} />}
        {sent && <KeyValue label={t('detail.delivery.sentVia_proposed')} value={sent} />}
        <KeyValue label={t('detail.delivery.payment')} value={so.paymentTerms === 'net-30' ? t('detail.delivery.terms') : '—'} />
        {data.invoice && (
          <KeyValue
            label={t('detail.delivery.invoice_proposed')}
            value={
              <Link href={`/invoices/${encodeURIComponent(data.invoice.id)}`} className="text-primary underline-offset-4 hover:underline">
                <bdi dir="ltr">{data.invoice.id}</bdi>
              </Link>
            }
          />
        )}
      </dl>
    </Card>
  )
}

function TotalsCard({ data, f }) {
  const { t } = f
  const x = data.totals
  const done = data.so.status === 'delivered'
  return (
    <Card className="h-full gap-3" data-tour="so-totals">
      <CardTitle as="h2">{t('detail.totals.title')}</CardTitle>
      <SummaryBox
        lines={[
          { key: 's', label: t('detail.totals.subtotal'), value: f.money2(x.net) },
          { key: 'v', label: t('detail.totals.vat'), value: f.money2(x.vat) },
        ]}
      >
        <div className="flex items-baseline justify-between gap-4">
          <dt className="type-body-sm text-muted-foreground">{t('detail.totals.total')}</dt>
          <dd className="type-title tabular-nums text-foreground"><bdi>{f.money2(x.total)}</bdi></dd>
        </div>
      </SummaryBox>
      <div className="mt-auto flex flex-col gap-3">
        <Separator />
        <dl className="flex flex-col gap-2">
          <KeyValue label={t('detail.totals.cost')} value={<bdi>{f.money2(x.cost)}</bdi>} />
          <KeyValue
            label={t(done ? 'detail.totals.profitDone_proposed' : 'detail.totals.profit')} emphasis
            value={<bdi className={cn(x.profit < 0 ? 'text-destructive' : 'text-success')}>{formatMoney(x.profit, f.locale, { sign: 'always' })}</bdi>}
          />
        </dl>
      </div>
    </Card>
  )
}

function TimelineCard({ data, f }) {
  const { t } = f
  const text = (e) => {
    if (e.kind === 'shipped') return t('detail.timeline_proposed.shipped', { tracking: ltr(e.tracking ?? '—') })
    if (e.kind === 'declined') {
      const r = e.reason
      const reason = r?.key ? t(`declineDialog.reasons.${reasonMessageKey(r.key)}`) : r?.text ?? f.pick(r?.label) ?? '—'
      return t('detail.timeline_proposed.declined', { reason })
    }
    return t(`detail.timeline_proposed.${e.kind}`)
  }
  return (
    <Card className="gap-3" data-tour="so-timeline">
      <CardTitle as="h2">{t('detail.timeline_proposed.title')}</CardTitle>
      <ListRows>
        {data.timeline.map((e, i) => {
          const [icon, tone] = TIMELINE_ICON[e.kind] ?? ['receipt-2', 'primary']
          return <ListRow key={`${e.kind}-${i}`} icon={icon} tone={tone} title={text(e)} meta={`${f.hijri(e.at)} · ${f.time(e.at)}`} />
        })}
      </ListRows>
    </Card>
  )
}
