'use client'

// Invoice detail (Figma AR 118:1829 · 768 120:8958 · EN 123:15972; map §2.4). Purchase invoices are not designed:
// same layout, Seller = the provider, Buyer = us, no ZATCA alert, «سدّد الفاتورة» instead of the reminder and no
// "Where it was sent" card (lead decision). Overlays in the URL: ?send=1[&reminder=1], ?record=1, ?pay=1;
// ?print=1 prints the formal A4 invoice (InvoicePrint) once and drops the param.
import * as React from 'react'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { PageHeader } from '@/components/nabdi/page-header'
import { ActionRow } from '@/components/supply/action-row'
import { CHANNELS } from '@/components/supply/channel-rows'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { formatPercent } from '@/lib/money'
import { daysLeft, riyadhDay, sentLines } from '@/lib/domain/invoices-view'
import { KeyValue } from './parts'
import { InvoicePrint } from './invoice-print'
import { PaySheet } from './pay-sheet'
import { RecordDialog } from './record-dialog'
import { SendSheet } from './send-sheet'
import { useInvActions, useInvFormat, useInvQuery } from './use-invoices'

const DEV = process.env.NODE_ENV !== 'production'
const MARK = '\u0000'
const NO_DEFAULTS = {}

/** Message with an order id swapped for a link back to the order (the id stays LTR). */
function WithOrderLink({ text, order, kind }) {
  const [before, after = ''] = text.split(MARK)
  if (!order) return text.replace(MARK, '—')
  const href = kind === 'sales' ? `/sales-orders/${encodeURIComponent(order)}` : `/purchase-orders/${encodeURIComponent(order)}`
  return (
    <>
      {before}
      <Link href={href} className="rounded-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <bdi dir="ltr">{order}</bdi>
      </Link>
      {after}
    </>
  )
}

export function InvDetailView({ data }) {
  const f = useInvFormat()
  const { t } = f
  const query = useInvQuery(NO_DEFAULTS)
  const { invoice: inv } = data
  const sales = inv.kind === 'sales'
  const party = f.pick(data.partyName)
  const bal = data.balance
  const canRecord = sales && bal.balance > 0
  const canPay = !sales && bal.balance > 0 && !bal.pending
  const sp = query.sp

  // ?print=1 (row menu «نزّل PDF»): print once, then drop the param.
  const printParam = sp.get('print') === '1'
  React.useEffect(() => {
    if (!printParam) return undefined
    const id = setTimeout(() => {
      window.print()
      query.set({ print: null })
    }, 300)
    return () => clearTimeout(id)
  }, [printParam, query])

  const openSend = (reminder = false) => query.set({ send: 1, reminder: reminder ? 1 : null })
  const recordBtn = canRecord && (
    <Button key="r" variant="outline" onClick={() => query.set({ record: 1 })}>
      <Icon name="wallet-money" size={16} />
      {t('actions.recordPayment')}
    </Button>
  )
  const sendBtn = sales && (
    <Button key="s" onClick={() => openSend(false)}>
      <Icon name="send-2" size={16} />
      {t('actions.sendInvoice')}
    </Button>
  )
  const payBtn = canPay && (
    <Button key="p" onClick={() => query.set({ pay: 1 })}>
      <Icon name="wallet-money" size={16} />
      {t('actions.payInvoice_proposed')}
    </Button>
  )
  const buttons = (sales ? [recordBtn, sendBtn] : [payBtn]).filter(Boolean)
  const primary = sales
    ? { label: t('actions.sendInvoice'), icon: 'send-2', onClick: () => openSend(false) }
    : canPay ? { label: t('actions.payInvoice_proposed'), icon: 'wallet-money', onClick: () => query.set({ pay: 1 }) } : undefined

  const title = sales ? t('detail.title', { id: f.ltr(inv.id) }) : t('detail.titlePurchase_proposed', { number: f.ltr(inv.number) })
  const subtitleText = t(sales ? 'detail.subtitle' : 'detail.subtitlePurchase_proposed', { party, order: MARK, due: f.hijri(inv.dueAt) })

  return (
    <>
      <PageCrumbs
        items={[
          { label: t('crumbs.home'), href: '/dashboard' },
          { label: t('crumbs.invoices'), href: sales ? '/invoices' : '/invoices/purchases' },
          { label: inv.number },
        ]}
      />
      <div className="flex flex-col gap-4 print:hidden lg:gap-6">
        <PageHeader
          title={title}
          description={<WithOrderLink text={subtitleText} order={inv.orderId} kind={inv.kind} />}
          actions={buttons.length ? buttons : undefined}
          primary={primary}
        />
        {sales && inv.zatcaReportedAt && (
          <Alert variant="info" icon="info-circle">
            <AlertTitle>{t('detail.zatcaTitle')}</AlertTitle>
            <AlertDescription>{t('detail.zatcaBody', { date: f.short(inv.zatcaReportedAt), time: f.time(inv.zatcaReportedAt) })}</AlertDescription>
          </Alert>
        )}
        <div className="grid items-stretch gap-4 lg:grid-cols-3 lg:gap-6">
          <PartyCard title={t('detail.seller')} p={data.seller} f={f} />
          <PartyCard title={t('detail.buyer')} p={data.buyer} f={f} />
          <DetailsCard data={data} f={f} />
        </div>
        <LinesCard data={data} f={f} />
        <div className={sales ? 'grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6' : 'grid'}>
          <PaymentCard data={data} f={f} onRemind={() => openSend(true)} onPay={() => query.set({ pay: 1 })} />
          {sales && <SentCard data={data} f={f} />}
        </div>
        {buttons.length > 0 && <ActionRow>{buttons}</ActionRow>}
      </div>
      <InvoicePrint data={data} f={f} />
      {sales && (
        <>
          <SendSheet
            form={data.send} open={sp.get('send') === '1'} reminder={sp.get('reminder') === '1' && bal.balance > 0}
            onOpenChange={(o) => !o && query.set({ send: null, reminder: null })}
          />
          <RecordDialog
            options={data.record ? [data.record] : []} invoiceId={inv.id} today={data.today} open={canRecord && sp.get('record') === '1'}
            onOpenChange={(o) => !o && query.set({ record: null })}
          />
        </>
      )}
      {!sales && <PaySheet form={data.pay} open={sp.get('pay') === '1'} onOpenChange={(o) => !o && query.set({ pay: null })} />}
    </>
  )
}

/** Seller / Buyer card: Business · VAT number · Commercial reg. · Address. */
function PartyCard({ title, p, f }) {
  const { t } = f
  if (!p) return <Card className="h-full" />
  const business = p.extra ? t('detail.businessBranch', { name: f.pick(p.name), branch: f.pick(p.extra) }) : f.pick(p.name)
  return (
    <Card className="h-full gap-3">
      <CardTitle as="h2">{title}</CardTitle>
      <dl className="flex flex-col gap-2">
        <KeyValue label={t('detail.business')} value={business} />
        <KeyValue label={t('detail.vatNo')} value={p.vatNo ? <bdi dir="ltr">{p.vatNo}</bdi> : '—'} />
        <KeyValue label={t('detail.cr')} value={p.cr ? <bdi dir="ltr">{p.cr}</bdi> : '—'} />
        <KeyValue label={t('detail.address')} value={p.address.map((a) => f.pick(a)).join(' · ') || '—'} />
      </dl>
    </Card>
  )
}

function DetailsCard({ data, f }) {
  const { t } = f
  const inv = data.invoice
  return (
    <Card className="h-full gap-3">
      <CardTitle as="h2">{t('detail.invoiceDetails')}</CardTitle>
      <dl className="flex flex-col gap-2">
        <KeyValue label={t('detail.issueDate')} value={f.short(inv.issuedAt)} />
        <KeyValue label={t('detail.supplyDate')} value={f.short(inv.supplyDate)} />
        <KeyValue label={t('detail.dueDate')} value={f.short(inv.dueAt)} />
        <KeyValue label={t('detail.paymentTerms')} value={data.termsDays ? t('terms.net', { days: data.termsDays }) : t('terms.cash_proposed')} />
      </dl>
    </Card>
  )
}

function LinesCard({ data, f }) {
  const { t } = f
  const inv = data.invoice
  const sales = inv.kind === 'sales'
  const rate = formatPercent(data.vatRatePct, { decimals: 0, locale: f.locale })
  const sub = t(sales ? 'lines.subtitle' : 'lines.subtitlePurchase_proposed', { count: data.lines.length, order: MARK })
  const qty = (l) => t('lines.qty_proposed', { qty: f.n(l.qty), unit: f.unit(l.product?.unit, l.qty) })
  const columns = [
    {
      key: 'product', header: t('lines.product'), mobile: 'title',
      cell: (l) => (
        <>
          <TwoLine className="max-lg:hidden" value={f.pick(l.product?.name)} caption={<bdi dir="ltr">{l.product?.code}</bdi>} />
          <TwoLine className="lg:hidden" value={f.pick(l.product?.name)} caption={t('lines.qtyCode_proposed', { qty: f.n(l.qty), unit: f.unit(l.product?.unit, l.qty), code: f.ltr(l.product?.code) })} />
        </>
      ),
    },
    {
      key: 'qty', header: t('lines.qtyPrice'), width: 170, hideBelow: 'lg',
      cell: (l) => <TwoLine className="[&>span:first-child]:type-body-sm" value={qty(l)} caption={t('lines.perUnit', { price: f.money(l.priceHalalas) })} />,
    },
    {
      key: 'batch', header: t('lines.batch'), width: 200, mobile: 'meta',
      cell: (l) =>
        l.batches.length ? (
          <div className="flex flex-col gap-1">
            {l.batches.map((b) => (
              <TwoLine
                key={b.id} className="[&>span:first-child]:type-body-sm" value={<bdi dir="ltr">{b.id}</bdi>}
                caption={b.expiry ? t('lines.expires', { date: f.hijri(b.expiry) }) : null}
              />
            ))}
          </div>
        ) : (
          '—'
        ),
    },
    { key: 'vat', header: t('lines.vat'), width: 100, hideBelow: 'lg', cell: () => <Badge variant="outline">{rate}</Badge> },
    {
      key: 'net', header: t('lines.beforeVat'), width: 150, mobile: 'amount',
      cell: (l) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money(l.net)}</bdi></span>,
    },
  ]
  return (
    <Card className="min-w-0 gap-4">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('lines.title')}</CardTitle>
        <CardDescription>
          <WithOrderLink text={sub} order={inv.orderId} kind={inv.kind} />
        </CardDescription>
      </div>
      <DataTable columns={columns} rows={data.lines} getRowKey={(l) => l.key} caption={t('lines.title')} />
      <dl className="flex w-full flex-col gap-2 self-end md:max-w-[360px]">
        <KeyValue label={t('lines.subtotal')} value={<bdi>{f.money(inv.subtotal)}</bdi>} />
        <KeyValue label={t('lines.vatLine', { rate })} value={<bdi>{f.money(inv.vat)}</bdi>} />
        <Separator />
        <KeyValue label={t('lines.total')} value={<bdi>{f.money(inv.total)}</bdi>} emphasis />
      </dl>
    </Card>
  )
}

function PaymentCard({ data, f, onRemind, onPay }) {
  const { t } = f
  const actions = useInvActions()
  const [busy, setBusy] = React.useState(false)
  const inv = data.invoice
  const sales = inv.kind === 'sales'
  const bal = data.balance
  const d = data.display
  let subtitle
  if (d.key === 'paid') subtitle = t('pay.subtitlePaid_proposed', { date: f.hijri(bal.lastPaidAt) })
  else if (d.key === 'overdue') subtitle = t('pay.subtitleOverdue_proposed', { days: d.days })
  else {
    const terms = data.termsDays ?? Math.max(0, daysLeft(inv.dueAt, riyadhDay(inv.issuedAt)) ?? 0)
    subtitle = t('pay.subtitle', { terms, days: Math.max(0, daysLeft(inv.dueAt, data.today) ?? 0) })
  }
  const confirm = async () => {
    setBusy(true)
    await actions.confirm({ paymentId: data.pendingPaymentId, number: inv.number })
    setBusy(false)
  }
  return (
    <Card className="h-full gap-3">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('pay.statusTitle')}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </div>
      <dl className="flex flex-col gap-2">
        <KeyValue label={t('pay.amount')} value={<bdi>{f.money(bal.total)}</bdi>} />
        <KeyValue label={t('pay.paid')} value={<bdi>{f.money(bal.paid)}</bdi>} />
        {bal.pending > 0 && <KeyValue label={t('pay.pending_proposed')} value={<bdi>{f.money(bal.pending)}</bdi>} />}
        <Separator />
        <KeyValue label={t('pay.balance')} value={<bdi>{f.money(bal.balance)}</bdi>} emphasis />
      </dl>
      <div className="mt-auto flex flex-col gap-2 pt-2">
        {sales && bal.balance > 0 && (
          <Button variant="outline" className="w-full" onClick={onRemind}>
            <Icon name="sms" size={16} />
            {t('actions.sendReminder')}
          </Button>
        )}
        {!sales && bal.balance > 0 && !bal.pending && (
          <Button variant="outline" className="w-full" onClick={onPay}>
            <Icon name="wallet-money" size={16} />
            {t('actions.payInvoice_proposed')}
          </Button>
        )}
        {DEV && !sales && data.pendingPaymentId && (
          <Button variant="outline" className="w-full" onClick={confirm} loading={busy} disabled={busy}>
            <Icon name="tick-circle" size={16} />
            {t('dev_proposed.confirmTransfer')}
          </Button>
        )}
      </div>
    </Card>
  )
}

function SentCard({ data, f }) {
  const { t } = f
  const c = data.send?.contact ?? {}
  const address = { whatsapp: c.whatsapp, email: c.email }
  const label = (key) => {
    const name = CHANNELS.find((x) => x.key === key)?.label[f.locale] ?? key
    return address[key] ? (
      <>
        {name} · <bdi dir="ltr">{address[key]}</bdi>
      </>
    ) : (
      name
    )
  }
  const value = (l) => {
    if (l.state === 'opened') return t('sentCard.opened', { date: f.short(l.at) })
    if (l.state === 'sent') return t('sentCard.sent', { date: f.short(l.at) })
    if (l.state === 'printed') return t('sentCard.printed_proposed')
    return t('sentCard.notSent')
  }
  return (
    <Card className="h-full gap-3">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('sentCard.title')}</CardTitle>
        <CardDescription>{t('sentCard.subtitle')}</CardDescription>
      </div>
      <dl className="flex flex-col gap-2">
        {sentLines(data.invoice.sentVia).map((l) => (
          <KeyValue key={l.key} label={label(l.key)} value={<span className={l.state === 'notSent' ? 'text-muted-foreground' : undefined}>{value(l)}</span>} />
        ))}
      </dl>
    </Card>
  )
}
