'use client'

// Provider detail (Figma AR 141:3708 · EN 144:14407 · 768 142:4621; map §4.4).
// Supplier (designed): header (Outline «راسلهم» menu + Default «اطلب أسعار منهم») · tags · 4 stats · «سجل التعامل»
// (our POs, invoice, our rating; «قيّمه الحين» → ?rate=<poId>) · [Rating in detail · About] equal height.
// Buyer and directory variants are proposals (map §4.2 / §4.3): buyer = SOs + Payment card; directory = no history.
import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { PageHeader } from '@/components/nabdi/page-header'
import { StatCard } from '@/components/nabdi/stat-card'
import { ActionRow } from '@/components/supply/action-row'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { ltr } from '@/lib/domain/ids'
import { paginate } from '@/lib/domain/stock-views'
import { HISTORY_PAGE_SIZE, relativeDay } from '@/lib/domain/providers-view'
import { KeyValue, MessageMenu, RowMenu, StarText, StatusBadge, TableFooter, contactItems } from './parts'
import { RateDialog } from './rate-dialog'
import { useProvidersFormat, useProvidersQuery } from './use-providers'

const CRITERIA = ['onTime', 'quality', 'prices', 'response']
const INVOICE_TONE = { paid: 'success', overdue: 'destructive', transferring: 'info', dueSoon: 'warning' }

export function ProviderDetailView({ data }) {
  const f = useProvidersFormat()
  const { t } = f
  const query = useProvidersQuery()
  const p = data.provider
  const name = f.pick(p.name)
  const rfqHref = `/rfq/new?provider=${encodeURIComponent(p.id)}`
  const hasContact = contactItems(data.contact, t).length > 0

  const buyer = data.variant === 'buyer'
  const rfq = !buyer
  const actions = [
    hasContact && <MessageMenu key="m" contact={data.contact} title={name} />,
    rfq && (
      <Button key="r" asChild data-tour="prov-request-prices">
        <Link href={rfqHref}>
          <Icon name="document-text" size={16} />
          {t('actions.requestPrices')}
        </Link>
      </Button>
    ),
  ].filter(Boolean)

  return (
    <>
      <PageCrumbs items={[{ label: t('crumbs.home'), href: '/dashboard' }, { label: t('crumbs.providers'), href: '/providers' }, { label: name }]} />
      <div className="flex flex-col gap-4 lg:gap-6">
        <PageHeader
          title={name}
          actions={actions.length ? actions : undefined}
          primary={rfq ? { label: t('actions.requestPrices'), icon: 'document-text', href: rfqHref, tour: 'prov-request-prices' } : undefined}
        />
        <Tags data={data} f={f} />
        {data.variant === 'supplier' && <SupplierStats data={data} f={f} />}
        {data.variant === 'buyer' && <BuyerStats data={data} f={f} />}
        {data.variant === 'directory' && <DirectoryStats data={data} f={f} />}
        {data.variant === 'supplier' && <SupplierHistory data={data} f={f} query={query} />}
        {data.variant === 'buyer' && <BuyerHistory data={data} f={f} query={query} />}
        <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
          {/* Figma order (AR 1440 and 768): About first, then Rating in detail. */}
          <AboutCard data={data} f={f} />
          {buyer ? <PaymentCard data={data} f={f} /> : <RatingCard data={data} f={f} />}
        </div>
        {/* 768: the header keeps the round primary; «راسلهم» moves to the end of the page (and the buyer's only action). */}
        {hasContact && (
          <ActionRow>
            <MessageMenu contact={data.contact} title={name} />
          </ActionRow>
        )}
      </div>
      {data.variant === 'supplier' && (
        <RateDialog
          form={data.rate} party={name} providerId={p.id} today={data.today}
          open={!!query.sp.get('rate')} onOpenChange={(o) => !o && query.set({ rate: null })}
        />
      )}
    </>
  )
}

function Tags({ data, f }) {
  const { t } = f
  const p = data.provider
  const rel = relativeDay(data.lastDealing, data.today)
  const last = !data.lastDealing
    ? null
    : rel === 'date'
      ? t('detail.lastDealingOn_proposed', { date: f.hijri(data.lastDealing) })
      : t('detail.lastDealing', { when: t(rel === 'today' ? 'detail.today' : 'detail.yesterday_proposed'), date: f.hijri(data.lastDealing) })
  const status = data.variant === 'buyer' ? (data.stats.overdue.count ? 'late' : null) : p.preferred ? 'preferred' : null
  return (
    <div className="flex flex-wrap items-center gap-2">
      {p.verified && (
        <Badge variant="success" tone="soft">
          <Icon name="shield-tick" size={12} />
          {t('status.verified')}
        </Badge>
      )}
      {!p.verified && <Badge variant="secondary" tone="soft">{t('status.inReview')}</Badge>}
      {status && <StatusBadge status={status} />}
      {last && <span className="type-body-sm text-muted-foreground">{last}</span>}
    </div>
  )
}

function StatGrid({ cards, tour }) {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour={tour}>
      {cards.map((c) => (
        <StatCard key={c.label} label={c.label} icon={c.icon} value={c.value} delta={c.delta} tone="secondary" caption={c.caption} />
      ))}
    </div>
  )
}

function SupplierStats({ data, f }) {
  const { t } = f
  const s = data.stats
  return (
    <StatGrid
      tour="prov-stats"
      cards={[
        { label: t('detail.pos'), icon: 'receipt-2', value: f.n(s.poCount), delta: f.n(s.poInWindow), caption: t('detail.posInWindow', { count: s.poInWindow }) },
        { label: t('detail.purchasesFrom'), icon: 'shopping-cart', value: f.money(s.purchasesHalalas), delta: '6', caption: t('detail.last6') },
        {
          label: t('detail.onTime'), icon: 'truck-fast', value: s.onTimePct == null ? '—' : f.pct(s.onTimePct),
          delta: s.ourDelivered ? f.n(s.ourOnTime) : undefined, caption: s.ourDelivered ? t('detail.onTimeOf', { on: s.ourOnTime, total: s.ourDelivered }) : null,
        },
        {
          label: t('detail.nabdiRating'), icon: 'star-1', value: s.rating == null ? '—' : <StarText text={`★ ${f.rating(s.rating)}`} />,
          delta: f.n(s.ratingsCount), caption: t('detail.fromBusinesses', { count: s.ratingsCount }),
        },
      ]}
    />
  )
}

function BuyerStats({ data, f }) {
  const { t } = f
  const s = data.stats
  return (
    <StatGrid
      tour="prov-stats"
      cards={[
        { label: t('detail.sos_proposed'), icon: 'receipt-2', value: f.n(s.soCount), delta: f.n(s.soInWindow), caption: t('detail.posInWindow', { count: s.soInWindow }) },
        { label: t('detail.salesTo_proposed'), icon: 'money', value: f.money(s.salesHalalas), delta: '6', caption: t('detail.last6') },
        {
          label: t('kpi.avgPayDays'), icon: 'clock', value: s.avgPayDays == null ? '—' : t('kpi.days', { days: s.avgPayDays }),
          delta: f.n(data.termsDays), caption: t('kpi.yourTerms', { days: data.termsDays }),
        },
        {
          label: t('detail.owed_proposed'), icon: 'wallet-money', value: f.money(s.owedHalalas),
          delta: s.overdue.count ? f.n(s.overdue.count) : undefined,
          caption: s.overdue.count ? t('cells.overdueDetail', { days: s.overdue.days, amount: f.money2(s.overdue.balance) }) : t('cells.noOverdue'),
        },
      ]}
    />
  )
}

function DirectoryStats({ data, f }) {
  const { t } = f
  const p = data.provider
  return (
    <StatGrid
      tour="prov-stats"
      cards={[
        {
          label: t('detail.nabdiRating'), icon: 'star-1', value: p.rating == null ? '—' : <StarText text={`★ ${f.rating(p.rating)}`} />,
          delta: f.n(p.ratingsCount), caption: t('detail.fromBusinesses', { count: p.ratingsCount }),
        },
        { label: t('table.listed'), icon: 'shop', value: f.n(p.listedCount), caption: t('detail.onMarketplace_proposed') },
        { label: t('kpi.cover'), icon: 'box', value: f.n(p.covers), caption: t('kpi.coverHint') },
        {
          label: t('detail.delivery_proposed'), icon: 'truck-fast', value: p.deliveryDays == null ? '—' : t('detail.within', { days: p.deliveryDays }),
          caption: data.branch ? t('detail.deliveryTo', { branch: f.pick(data.branch.name) }) : null,
        },
      ]}
    />
  )
}

function HistoryCard({ title, subtitle, children }) {
  return (
    <Card className="min-w-0 gap-4" data-tour="prov-history">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{title}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </div>
      {children}
    </Card>
  )
}

function InvoiceCell({ inv, f }) {
  const { t } = f
  if (!inv) return <span className="type-body-sm text-muted-foreground">{t('cells.noInvoice_proposed')}</span>
  const caption = inv.display.key === 'paid' && inv.paidAt ? t('cells.paidOn_proposed', { date: f.short(inv.paidAt) }) : f.invoiceStatus(inv.display)
  return <TwoLine className="[&>span:first-child]:type-body-sm" value={t('cells.invoiceNo', { number: ltr(inv.number) })} caption={caption} />
}

function SupplierHistory({ data, f, query }) {
  const { t } = f
  const router = useRouter()
  const pg = paginate(data.history, query.get('page'), HISTORY_PAGE_SIZE)
  const rateHref = (h) => query.hrefFor({ rate: h.id })
  const columns = [
    { key: 'po', header: t('table.po'), mobile: 'title', cell: (h) => <TwoLine value={<bdi dir="ltr">{h.id}</bdi>} caption={f.pick(h.title)} /> },
    {
      key: 'arrival', header: t('table.arrival'), width: 170, hideBelow: 'lg',
      cell: (h) => {
        const a = h.arrival
        if (a.kind === 'arrived') return <TwoLine className="[&>span:first-child]:type-body-sm" value={t('cells.arrived', { date: f.short(a.date) })} caption={a.lateDays ? t('cells.lateBy', { days: a.lateDays }) : t('cells.onTimeArrival')} />
        if (a.kind === 'onTheWay') return <span className="type-body-sm text-foreground">{t('cells.onTheWay_proposed', { date: f.short(a.date) })}</span>
        return <span className="type-body-sm text-muted-foreground">—</span>
      },
    },
    { key: 'invoice', header: t('table.invoice'), width: 200, hideBelow: 'lg', cell: (h) => <InvoiceCell inv={h.invoice} f={f} /> },
    {
      key: 'rating', header: t('table.yourRating'), width: 140, mobile: 'status',
      cell: (h) => {
        if (h.rating != null) {
          return (
            <Badge variant={h.rating >= 4 ? 'success' : 'secondary'} tone="soft" aria-label={t('cells.yourRating_proposed', { rating: f.rating(h.rating) })}>
              <StarText text={t('cells.rating', { rating: f.rating(h.rating) })} />
            </Badge>
          )
        }
        if (h.ratable) {
          // DS gap: the Figma «قيّمه الحين» is a Warning Soft Badge used as a button → Badge inside a focusable control.
          return (
            <button
              type="button" onClick={() => router.replace(rateHref(h), { scroll: false })} data-tour="prov-rate-now"
              className="relative z-10 inline-flex min-h-8 items-center rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:min-h-11"
            >
              <Badge variant="warning" tone="soft" className="cursor-pointer">{t('actions.rateNow')}</Badge>
            </button>
          )
        }
        return <span className="type-body-sm text-muted-foreground">{t('cells.notRatable_proposed')}</span>
      },
    },
    { key: 'total', header: t('table.total'), width: 160, mobile: 'amount', cell: (h) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money2(h.totalHalalas)}</bdi></span> },
  ]
  const menu = (h) => {
    const items = [{ key: 'po', label: `${t('table.po')} ${h.id}`, icon: 'eye', onSelect: () => router.push(`/purchase-orders/${encodeURIComponent(h.id)}`) }]
    if (h.invoice) items.push({ key: 'inv', label: t('cells.invoiceNo', { number: h.invoice.number }), icon: 'receipt-2', onSelect: () => router.push(`/invoices/${encodeURIComponent(h.invoice.id)}`) })
    if (h.ratable) items.push({ key: 'rate', label: t('actions.rateNow'), icon: 'star-1', onSelect: () => router.replace(rateHref(h), { scroll: false }) })
    return items
  }
  return (
    <HistoryCard title={t('detail.historyTitle')} subtitle={t('detail.historySubtitle')}>
      {pg.total === 0 ? (
        <p className="type-body-sm text-muted-foreground">{t('detail.noHistory_proposed')}</p>
      ) : (
        <>
          <DataTable
            columns={columns} rows={pg.rows} caption={t('detail.historyTitle')} actionsHeader={t('table.actions_proposed')}
            rowHref={(h) => `/purchase-orders/${encodeURIComponent(h.id)}`} rowLabel={(h) => h.id}
            rowActions={(h) => <RowMenu title={h.id} items={menu(h)} />}
          />
          <TableFooter text={t('table.summaryOrders', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
        </>
      )}
    </HistoryCard>
  )
}

function BuyerHistory({ data, f, query }) {
  const { t } = f
  const router = useRouter()
  const pg = paginate(data.history, query.get('page'), HISTORY_PAGE_SIZE)
  const columns = [
    { key: 'so', header: t('table.so_proposed'), mobile: 'title', cell: (h) => <TwoLine value={<bdi dir="ltr">{h.id}</bdi>} caption={t('cells.soLines_proposed', { count: h.lineCount })} /> },
    {
      key: 'delivery', header: t('table.delivery_proposed'), width: 170, hideBelow: 'lg',
      cell: (h) => <span className="type-body-sm text-foreground">{h.deliveredAt ? t('cells.deliveredOn_proposed', { date: f.short(h.deliveredAt) }) : t('cells.notDelivered_proposed')}</span>,
    },
    { key: 'invoice', header: t('table.invoice'), width: 200, hideBelow: 'lg', cell: (h) => <InvoiceCell inv={h.invoice} f={f} /> },
    {
      key: 'payment', header: t('table.payment'), width: 150, mobile: 'status',
      cell: (h) => (h.invoice ? <Badge variant={INVOICE_TONE[h.invoice.display.key] ?? 'secondary'} tone="soft">{f.invoiceStatus(h.invoice.display)}</Badge> : <span className="type-body-sm text-muted-foreground">—</span>),
    },
    { key: 'total', header: t('table.total'), width: 160, mobile: 'amount', cell: (h) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money2(h.totalHalalas)}</bdi></span> },
  ]
  const menu = (h) => {
    const items = [{ key: 'so', label: `${t('table.so_proposed')} ${h.id}`, icon: 'eye', onSelect: () => router.push(`/sales-orders/${encodeURIComponent(h.id)}`) }]
    if (h.invoice) items.push({ key: 'inv', label: t('cells.invoiceNo', { number: h.invoice.number }), icon: 'receipt-2', onSelect: () => router.push(`/invoices/${encodeURIComponent(h.invoice.id)}`) })
    return items
  }
  return (
    <HistoryCard title={t('detail.ordersTitle_proposed')} subtitle={t('detail.ordersSubtitle_proposed')}>
      {pg.total === 0 ? (
        <p className="type-body-sm text-muted-foreground">{t('detail.noHistory_proposed')}</p>
      ) : (
        <>
          <DataTable
            columns={columns} rows={pg.rows} caption={t('detail.ordersTitle_proposed')} actionsHeader={t('table.actions_proposed')}
            rowHref={(h) => `/sales-orders/${encodeURIComponent(h.id)}`} rowLabel={(h) => h.id}
            rowActions={(h) => <RowMenu title={h.id} items={menu(h)} />}
          />
          <TableFooter text={t('table.summaryOrders', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
        </>
      )}
    </HistoryCard>
  )
}

function RatingCard({ data, f }) {
  const { t } = f
  const p = data.provider
  const mine = data.stats?.mine ?? 0
  const city = f.pick(p.city)
  const avg = p.cityAverageRating
  return (
    <Card className="h-full gap-4" data-tour="prov-rating">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.ratingTitle')}</CardTitle>
        <CardDescription>{mine ? t('detail.ratingSubtitle', { count: p.ratingsCount, mine }) : t('detail.fromBusinesses', { count: p.ratingsCount })}</CardDescription>
      </div>
      {p.criteria ? (
        <dl className="flex flex-col gap-3">
          {CRITERIA.map((k) => (
            <KeyValue key={k} label={t(`criteria.${k}`)} value={p.criteria[k] == null ? '—' : <StarText text={`★ ${f.rating(p.criteria[k])}`} />} />
          ))}
        </dl>
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('detail.noCriteria_proposed')}</p>
      )}
      {avg != null && p.rating != null && (
        <p className="mt-auto type-body-sm text-muted-foreground">
          <StarText text={t(p.rating >= avg ? 'detail.aboveCity' : 'detail.belowCity_proposed', { city, avg: f.rating(avg) })} />
        </p>
      )}
    </Card>
  )
}

function PaymentCard({ data, f }) {
  const { t } = f
  const s = data.stats
  return (
    <Card className="h-full gap-4" data-tour="prov-payment">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.paymentTitle_proposed')}</CardTitle>
        <CardDescription>{t('detail.paymentSubtitle_proposed')}</CardDescription>
      </div>
      <dl className="flex flex-col gap-3">
        <KeyValue label={t('kpi.avgPayDays')} value={s.avgPayDays == null ? '—' : t('kpi.days', { days: s.avgPayDays })} />
        <KeyValue label={t('detail.paymentTerms')} value={t('detail.terms', { days: data.termsDays })} />
        <KeyValue label={t('detail.openBalance_proposed')} value={<bdi>{f.money2(s.owedHalalas)}</bdi>} />
        <KeyValue
          label={t('detail.overdue_proposed')}
          value={s.overdue.count ? <span className="text-destructive">{t('cells.overdueDetail', { days: s.overdue.days, amount: f.money2(s.overdue.balance) })}</span> : t('cells.noOverdue')}
        />
      </dl>
    </Card>
  )
}

function AboutCard({ data, f, className }) {
  const { t } = f
  const p = data.provider
  const c = data.contact
  const rows = [
    p.cr && { k: 'cr', label: t('detail.cr'), value: <bdi dir="ltr">{p.cr}</bdi> },
    p.vatNo && { k: 'vat', label: t('detail.vatNo'), value: <bdi dir="ltr">{p.vatNo}</bdi> },
    p.warehouses != null && { k: 'wh', label: t('detail.warehouses'), value: t('detail.warehousesValue', { city: f.pick(p.city), count: p.warehouses }) },
    p.deliveryDays != null && data.branch && { k: 'del', label: t('detail.deliveryTo', { branch: f.pick(data.branch.name) }), value: t('detail.within', { days: p.deliveryDays }) },
    p.payDays != null && data.variant !== 'buyer' && { k: 'pay', label: t('detail.paymentTerms'), value: t('detail.terms', { days: p.payDays }) },
    c?.name && { k: 'ct', label: t('detail.contact'), value: c.title ? t('detail.contactValue', { name: f.pick(c.name), role: f.pick(c.title) }) : f.pick(c.name) },
    c?.phone && { k: 'mob', label: t('detail.mobile'), value: <bdi dir="ltr">{c.phone}</bdi> },
  ].filter(Boolean)
  return (
    <Card className={cn('h-full gap-4', className)} data-tour="prov-about">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('detail.aboutTitle')}</CardTitle>
        <CardDescription>{t('detail.aboutSubtitle')}</CardDescription>
      </div>
      <dl className="flex flex-col gap-3">
        {rows.map((r) => (
          <KeyValue key={r.k} label={r.label} value={r.value} />
        ))}
      </dl>
      {!c && (
        <>
          <Separator className="mt-auto" />
          <p className="type-body-sm text-muted-foreground">{t('detail.noContact_proposed')}</p>
        </>
      )}
    </Card>
  )
}
