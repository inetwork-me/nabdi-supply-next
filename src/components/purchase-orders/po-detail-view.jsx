'use client'

// PO detail (Figma AR 73:1811 · EN 78:12563 · 768 73:8082 / 78:13524; map §4.4).
// Header (Print + Receive shipment / Approve) → Status card (stepper) → Items → [History · Provider · Delivery & payment].
import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { PageHeader } from '@/components/nabdi/page-header'
import { Stepper } from '@/components/nabdi/stepper'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { SummaryBox } from '@/components/supply/summary-box'
import { ActionRow } from '@/components/supply/action-row'
import { RECEIVABLE } from '@/lib/domain/purchase-orders'
import { ltr } from '@/lib/domain/ids'
import { ApproveDialog, CancelPoDialog, usePoActions } from './approve-dialog'
import { KeyValue, RowMenu, StatusBadge } from './parts'
import { usePoFormat, usePoQuery } from './use-po'

const STEP_KEYS = ['approval', 'providerAccept', 'preparing', 'shipping', 'receiving']

const LINE_STATUS = {
  shipped: { tone: 'shipped', key: 'lineStatus.shipped' },
  received: { tone: 'delivered', key: 'lineStatus.received_proposed' },
  notShipped: { tone: 'draft', key: 'lineStatus.notShipped_proposed' },
  cancelled: { tone: 'cancelled', key: 'status.cancelled' },
}

const HISTORY_ICON = {
  created: ['document-text', 'primary'], submitted: ['send-2', 'primary'], firstApproval: ['shield-tick', 'primary'],
  approvedBy: ['shield-tick', 'primary'], autoApproved: ['shield-tick', 'primary'], sentBack: ['arrow-swap-horizontal', 'warning'],
  accepted: ['tick-circle', 'primary'], preparing: ['box', 'primary'], shipped: ['truck-fast', 'primary'],
  delivered: ['tick-circle', 'success'], closed: ['archive-tick', 'secondary'], cancelled: ['close-circle', 'destructive'],
  awaiting: ['timer-1', 'warning'],
}

export function PoDetailView({ data }) {
  const f = usePoFormat(data.branches)
  const { t } = f
  const query = usePoQuery()
  const { sendBack, submit } = usePoActions()
  const [cancelOpen, setCancelOpen] = React.useState(false)
  const { po, row, provider } = data
  const isDraft = po.status === 'draft'
  const providerName = f.pick(provider?.name)
  const canApprove = !!row.approval?.canApprove
  const receivable = RECEIVABLE.includes(po.status)
  const approveOpen = canApprove && query.sp.get('approve') === po.id

  // Header actions: Print (Outline) · [Send back | Cancel order (Outline)] · primary (Approve / Resubmit / Receive shipment).
  const primary = isDraft
    ? { label: t('actions.resubmit_proposed'), icon: 'send-2', onClick: () => submit(po.id) }
    : canApprove
    ? { label: t('actions.approveOrder'), icon: 'tick-circle', onClick: () => query.set({ approve: po.id }) }
    : receivable
      ? { label: t('actions.receiveShipment'), icon: 'tick-circle', href: `/receiving/${po.id}` }
      : null
  const print = () => (typeof window !== 'undefined' ? window.print() : null)
  const headerActions = [
    <Button key="print" variant="outline" onClick={print}>
      <Icon name="printer" size={16} />
      {t('actions.printOrder')}
    </Button>,
    canApprove && (
      <Button key="back" variant="outline" onClick={() => sendBack(po.id)}>
        <Icon name="arrow-swap-horizontal" size={16} />
        {t('actions.sendBack_proposed')}
      </Button>
    ),
    isDraft && (
      <Button key="cancel" variant="outline" onClick={() => setCancelOpen(true)}>
        <Icon name="close-circle" size={16} />
        {t('actions.cancelOrder_proposed')}
      </Button>
    ),
    primary &&
      (primary.href ? (
        <Button key="p" asChild>
          <Link href={primary.href}>
            <Icon name={primary.icon} size={16} />
            {primary.label}
          </Link>
        </Button>
      ) : (
        <Button key="p" onClick={primary.onClick}>
          <Icon name={primary.icon} size={16} />
          {primary.label}
        </Button>
      )),
  ].filter(Boolean)

  // Subtitle: who created it, from where, when · where and when it arrives.
  const name = f.pick(data.creator?.name) || '—'
  const created = t(`detail.createdFrom.${['market', 'rfq', 'assistant'].includes(po.source) && (po.source !== 'rfq' || po.rfqId) ? po.source : 'manual'}`, { name, id: po.rfqId ?? '' })
  const branchName = f.pick(data.branch?.name)
  let arrival = null
  if (po.deliveredAt) arrival = t('detail.arrivedOn_proposed', { branch: branchName, date: f.hijri(po.deliveredAt) })
  else if (po.status !== 'cancelled' && po.expectedAt) {
    if (row.relDays === 0) arrival = t('detail.arrivesToday', { branch: branchName })
    else if (row.relDays === 1) arrival = t('detail.arrivesTomorrow_proposed', { branch: branchName })
    else arrival = t('detail.arrivesOn_proposed', { branch: branchName, date: f.hijri(po.expectedAt) })
  }
  const subtitle = arrival
    ? t('detail.subtitle', { created, date: f.hijri(po.createdAt), arrival })
    : t('detail.subtitleNoArrival_proposed', { created, date: f.hijri(po.createdAt) })

  return (
    <>
      <PageCrumbs
        items={[
          { label: t('crumbs.home'), href: '/dashboard' },
          { label: t('crumbs.purchaseOrders'), href: '/purchase-orders' },
          { label: po.id },
        ]}
      />
      <PageHeader
        title={
          <>
            <bdi dir="ltr">{po.id}</bdi> · {providerName}
          </>
        }
        description={linkRfq(subtitle, po.rfqId)}
        actions={headerActions}
        primary={primary}
      />
      <StatusCard data={data} f={f} />
      <ItemsCard data={data} f={f} />
      <div className="grid items-stretch gap-4 lg:grid-cols-3 lg:gap-6">
        <HistoryCard data={data} f={f} className="order-3 lg:order-1" />
        <ProviderCard provider={provider} f={f} className="order-2" />
        <DeliveryCard data={data} f={f} className="order-1 lg:order-3" />
      </div>
      <ActionRow>
        <Button variant="outline" onClick={print}>
          <Icon name="printer" size={16} />
          {t('actions.printOrder')}
        </Button>
        {isDraft && (
          <Button variant="outline" onClick={() => setCancelOpen(true)}>
            <Icon name="close-circle" size={16} />
            {t('actions.cancelOrder_proposed')}
          </Button>
        )}
        {canApprove && (
          <Button variant="outline" onClick={() => sendBack(po.id)}>
            <Icon name="arrow-swap-horizontal" size={16} />
            {t('actions.sendBack_proposed')}
          </Button>
        )}
      </ActionRow>
      <CancelPoDialog poId={cancelOpen ? po.id : null} onOpenChange={setCancelOpen} />
      <ApproveDialog
        row={canApprove ? row : null} limitHalalas={data.limitHalalas} branches={data.branches} open={approveOpen}
        onOpenChange={(o) => !o && query.set({ approve: null })}
      />
    </>
  )
}

function StatusCard({ data, f }) {
  const { t } = f
  const { po, row } = data
  const pendingNames = (row.approval?.pending ?? []).map((u) => f.pick(u.name)).join(f.locale === 'ar' ? '، ' : ', ')
  const sc = (k, v) => t(`detail.statusCard.${k}`, v)
  let text
  switch (po.status) {
    case 'draft': text = sc('draft_proposed'); break
    case 'pending-approval': text = sc('pendingApproval_proposed', { name: pendingNames || '—' }); break
    case 'approved': text = sc('approved_proposed'); break
    case 'accepted': text = sc('accepted_proposed', { date: f.hijri(po.acceptedAt) }); break
    case 'preparing': text = sc('preparing_proposed', { date: f.hijri(po.expectedAt) }); break
    case 'shipped':
      text = row.relDays === 0 && po.expectedBy
        ? sc('shipped', { date: f.hijri(po.shippedAt), shipment: po.trackingNo ? ltr(po.trackingNo) : '—', time: f.time(po.expectedBy) })
        : sc('shippedOn_proposed', { date: f.hijri(po.shippedAt), shipment: po.trackingNo ? ltr(po.trackingNo) : '—', arrival: sc('arrivalOn_proposed', { date: f.hijri(po.expectedAt) }) })
      break
    case 'delivered': text = sc('delivered_proposed', { date: f.hijri(po.deliveredAt), id: po.receiptIds[0] ?? '—' }); break
    case 'closed': text = sc('closed_proposed'); break
    case 'cancelled': text = sc('cancelled_proposed', { reason: f.pick(po.cancelReason) || '—' }); break
    default: text = null
  }
  const stage = data.stage
  return (
    <Card className="gap-5">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <CardTitle as="h2">{t('detail.statusCard.title')}</CardTitle>
          {text && <CardDescription>{text}</CardDescription>}
        </div>
        <StatusBadge status={row.display} label={f.status(row.display)} />
      </div>
      <Stepper
        variant="horizontal" label={t('detail.statusCard.title')} current={stage < 0 ? -1 : stage}
        steps={STEP_KEYS.map((k) => ({ label: t(`detail.steps.${k}`) }))} className={cn(stage < 0 && 'opacity-50')}
      />
    </Card>
  )
}

function ItemsCard({ data, f }) {
  const { t } = f
  const router = useRouter()
  const totalQty = data.lines.reduce((s, l) => s + l.qty, 0)
  const products = t('table.productsCount', { count: data.lines.length })
  const subtitle = data.batchesSet
    ? t('detail.items.subtitle', { products, qty: f.n(totalQty) })
    : t('detail.items.subtitleNoBatches_proposed', { products, qty: f.n(totalQty) })
  const qtyUnit = (l) => `${f.n(l.qty)} ${f.unit(l.unit, l.qty)}`
  const expires = (l) => (l.expiry ? t('detail.items.expires', { date: f.hijriMonth(l.expiry) }) : null)
  const lineBadge = (l) => {
    if (l.status.key === 'issues') {
      // Damaged and short shown apart (qtyReceived counts good units only).
      return (
        <div className="flex flex-wrap gap-1">
          {l.status.damaged > 0 && <StatusBadge status="cancelled" label={t('lineStatus.damaged_proposed', { qty: f.n(l.status.damaged) })} />}
          {l.status.short > 0 && <StatusBadge status="deliveredShort" label={t('lineStatus.short_proposed', { qty: f.n(l.status.short) })} />}
        </div>
      )
    }
    const s = LINE_STATUS[l.status.key] ?? LINE_STATUS.notShipped
    return <StatusBadge status={s.tone} label={t(s.key)} />
  }
  const columns = [
    { key: 'product', header: t('detail.items.product'), mobile: 'title', cell: (l) => <TwoLine value={f.pick(l.name)} caption={<bdi dir="ltr">{l.code}</bdi>} /> },
    {
      key: 'qtyPrice', header: t('detail.items.qtyPrice'), width: 200, hideBelow: 'lg',
      cell: (l) => <TwoLine value={qtyUnit(l)} caption={t('detail.items.perUnit', { price: f.money2(l.priceHalalas), unit: f.unit(l.unit, 1) })} className="[&>span:first-child]:type-body-sm" />,
    },
    {
      key: 'batch', header: t('detail.items.batch'), width: 170, hideBelow: 'lg',
      cell: (l) => (l.batchNo ? <TwoLine value={<bdi dir="ltr">{l.batchNo}</bdi>} caption={expires(l)} className="[&>span:first-child]:type-body-sm" /> : t('table.dash')),
    },
    {
      key: 'qtyBatch', header: t('detail.items.qtyBatch'), width: 200, mobile: 'meta', headClassName: 'lg:hidden', className: 'lg:hidden',
      cell: (l) => (
        <TwoLine
          value={qtyUnit(l)} className="[&>span:first-child]:type-body-sm"
          caption={l.batchNo ? <><bdi dir="ltr">{l.batchNo}</bdi>{expires(l) ? ` · ${expires(l)}` : ''}</> : t('table.dash')}
        />
      ),
    },
    { key: 'status', header: t('detail.items.status'), width: 130, mobile: 'status', cell: lineBadge },
    {
      key: 'total', header: t('detail.items.totalBeforeVat'), width: 120, hideBelow: 'lg', mobile: 'amount',
      cell: (l) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money2(l.totalHalalas)}</bdi></span>,
    },
  ]
  return (
    <Card className="min-w-0 gap-4">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.items.title')}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </div>
      <DataTable
        columns={columns} rows={data.lines} getRowKey={(l) => l.key} caption={t('detail.items.title')} actionsHeader={t('actions.more')}
        rowActions={(l) => (
          <RowMenu
            title={f.pick(l.name)}
            items={[{ key: 'v', label: t('actions.viewProduct_proposed'), icon: 'eye', onSelect: () => router.push(`/stock/products/${l.productId}`) }]}
          />
        )}
      />
    </Card>
  )
}

function historyTitle(e, f) {
  const { t } = f
  const name = f.pick(e.user?.name) || '—'
  switch (e.kind) {
    case 'created':
      if (e.source === 'market') return t('detail.history.created', { name })
      if (e.source === 'rfq' && e.rfqId) return t('detail.history.createdRfq_proposed', { name, id: e.rfqId })
      if (e.source === 'assistant') return t('detail.history.createdAssistant_proposed', { name })
      return t('detail.history.createdManual_proposed', { name })
    case 'submitted': return t('detail.history.submitted_proposed', { name })
    case 'firstApproval': return t('detail.history.firstApproval_proposed', { name })
    case 'approvedBy': return t('detail.history.approvedBy', { name })
    case 'autoApproved': return t('detail.history.autoApproved_proposed')
    case 'sentBack': return t('detail.history.sentBack_proposed', { name })
    case 'accepted': return t('detail.history.accepted')
    case 'preparing': return t('detail.history.preparing')
    case 'shipped': return t('detail.history.shipped')
    case 'delivered': return t('detail.history.delivered_proposed', { id: e.receiptId ?? '—' })
    case 'closed': return t('detail.history.closed_proposed')
    case 'cancelled': return t('detail.history.cancelled_proposed', { reason: f.pick(e.reason) || '—' })
    case 'awaiting': return t('detail.history.awaitingApprovalBy_proposed', { name })
    default: return e.kind
  }
}

function HistoryCard({ data, f, className }) {
  const { t } = f
  return (
    <Card className={cn('h-full gap-3', className)}>
      <CardTitle as="h2">{t('detail.history.title')}</CardTitle>
      <ListRows>
        {data.history.map((e, i) => {
          const [icon, tone] = HISTORY_ICON[e.kind] ?? ['document-text', 'primary']
          return (
            <ListRow
              key={`${e.kind}-${i}`} icon={icon} tone={tone} title={historyTitle(e, f)}
              meta={e.at ? t('detail.history.at', { date: f.hijri(e.at), time: f.time(e.at) }) : null}
            />
          )
        })}
      </ListRows>
    </Card>
  )
}

function ProviderCard({ provider, f, className }) {
  const { t } = f
  if (!provider) return <Card className={cn('h-full', className)} />
  const meta = t('detail.provider.meta', { rating: Number(provider.rating ?? 0).toFixed(1), count: f.n(provider.ordersFulfilled ?? 0), city: f.pick(provider.city) })
  const star = meta.indexOf('★')
  return (
    <Card className={cn('h-full gap-3', className)}>
      <CardTitle as="h2">{t('detail.provider.title')}</CardTitle>
      <ListRow
        icon="shop" title={f.pick(provider.name)}
        meta={star >= 0 ? <>{meta.slice(0, star)}<span className="text-warning" aria-hidden="true">★</span>{meta.slice(star + 1)}</> : meta}
      />
      <dl className="flex flex-col gap-2 pt-2">
        {provider.contact && <KeyValue label={t('detail.provider.contact')} value={f.pick(provider.contact.name)} />}
        {provider.contact?.phone && <KeyValue label={t('detail.provider.mobile')} value={<bdi dir="ltr">{provider.contact.phone}</bdi>} />}
        {provider.repliesWithinHour && <KeyValue label={t('detail.provider.usuallyReplies')} value={t('detail.provider.withinHour')} />}
      </dl>
      {/* No contact number → no action (hidden rather than a dead button). */}
      {provider.whatsapp && (
        <div className="mt-auto pt-3">
          <Button variant="outline" className="w-full" asChild>
            <a href={provider.whatsapp} target="_blank" rel="noopener noreferrer">
              <Icon name="message" size={16} />
              {t('actions.messageProvider')}
            </a>
          </Button>
        </div>
      )}
    </Card>
  )
}

function DeliveryCard({ data, f, className }) {
  const { t } = f
  const { po, totals } = data
  const twin = f.twin(po.expectedAt)
  const deliverTo = [f.pick(data.branch?.name), f.pick(data.store)].filter(Boolean).join(' · ')
  return (
    <Card className={cn('h-full gap-3', className)}>
      <CardTitle as="h2">{t('detail.delivery.title')}</CardTitle>
      <dl className="flex flex-col gap-2">
        <KeyValue label={t('detail.delivery.deliverTo')} value={deliverTo || '—'} />
        <KeyValue label={t('detail.delivery.expected')} value={po.expectedAt ? `${twin.hijri} · ${twin.gregorian}` : '—'} />
        <KeyValue
          label={t('detail.delivery.shipment')}
          value={po.trackingNo ? t('detail.delivery.providerDelivery', { shipment: ltr(po.trackingNo) }) : t('table.dash')}
        />
        <KeyValue label={t('detail.delivery.payment')} value={f.payment(po.paymentTerms)} />
        <KeyValue
          label={t('detail.delivery.invoice')}
          value={
            data.invoice ? (
              <Link href={`/invoices/${encodeURIComponent(data.invoice.id)}`} className="text-primary underline-offset-4 hover:underline">
                <bdi dir="ltr">{data.invoice.id}</bdi>
              </Link>
            ) : (
              t('detail.delivery.issuedAfterReceipt')
            )
          }
        />
      </dl>
      <div className="mt-auto pt-3">
        <SummaryBox
          lines={[
            { key: 'n', label: t('detail.delivery.beforeVat'), value: f.money2(totals.netHalalas) },
            { key: 'v', label: t('detail.delivery.vat', { pct: f.pct(15) }), value: f.money2(totals.vatHalalas) },
          ]}
        >
          <div className="flex items-baseline justify-between gap-4">
            <dt className="type-body-sm text-muted-foreground">{t('detail.delivery.totalWithVat')}</dt>
            <dd className="type-title tabular-nums text-foreground">
              <bdi>{f.money2(totals.totalHalalas)}</bdi>
            </dd>
          </div>
        </SummaryBox>
      </div>
    </Card>
  )
}

/** The RFQ id inside the subtitle becomes a link to that RFQ (it stays LTR inside Arabic). */
function linkRfq(text, rfqId) {
  if (!rfqId || !text.includes(rfqId)) return text
  const [before, ...rest] = text.split(rfqId)
  return (
    <>
      {before}
      <Link href={`/rfq/${encodeURIComponent(rfqId)}`} dir="ltr" className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm">{rfqId}</Link>
      {rest.join(rfqId)}
    </>
  )
}
