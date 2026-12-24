'use client'

// RFQ detail (Figma AR 56:1388 · EN 65:11890 · 768 63:4700 / 65:13002; map §2.3) + the Close RFQ confirm (not designed,
// `closeDialog_proposed`; opens from the header button, the 768 in-card button or `?close=1`).
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { ltr } from '@/lib/domain/ids'
import { stepIndex, statusKey } from '@/lib/domain/rfq'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/nabdi/page-header'
import { Stepper } from '@/components/nabdi/stepper'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { notify } from '@/components/nabdi/notify'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { Rating } from '@/components/supply/rating'
import {
  ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { cn } from '@/lib/utils'
import { RowMenu } from './rfq-frame'
import { STATUS_TONE, useErrorText, useRfqFormat, withNode } from './use-rfq'

const STEPS = ['draft', 'sent', 'offersIn', 'awarded', 'closed']
const RLM = '‏'

function Line({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className="text-end type-label text-foreground">{value}</dd>
    </div>
  )
}

export function RfqDetailView({ data }) {
  const f = useRfqFormat()
  const { t } = f
  const errText = useErrorText()
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const r = data.rfq
  const canClose = r.status === 'sent' || r.status === 'offers-in'
  const hasOffers = data.offers.length > 0
  const urlClose = sp.get('close') === '1' && canClose
  const [closeOpen, setCloseOpen] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const open = closeOpen || urlClose
  const setOpen = (o) => {
    setCloseOpen(o)
    if (!o && urlClose) router.replace(pathname, { scroll: false })
  }

  const doClose = async () => {
    setPending(true)
    try {
      await postAction('/api/actions/rfq/close', { id: r.id })
      notify.success(t('toasts_proposed.closed', { id: ltr(r.id) }))
      setOpen(false)
      router.replace('/rfq')
      router.refresh()
    } catch (err) {
      notify.error(errText(err.code))
    } finally {
      setPending(false)
    }
  }

  const compareHref = `/compare/${encodeURIComponent(r.id)}`
  const title = `${f.locale === 'ar' ? RLM : ''}${t('detail.title', { id: ltr(r.id), title: f.pick(r.title) })}`
  const offersText = f.offers(data.offers.length)
  const summary = !hasOffers
    ? t('detail.statusSummaryNone_proposed', { viewers: f.n(r.viewedBy) })
    : (r.status === 'sent' || r.status === 'offers-in') && r.daysLeft != null && r.daysLeft >= 0
      ? t('detail.statusSummary', { offers: offersText, viewers: f.n(r.viewedBy), days: f.days(Math.max(1, r.daysLeft)) })
      : t('detail.statusSummaryNoDeadline_proposed', { offers: offersText, viewers: f.n(r.viewedBy) })

  const itemCols = [
    {
      key: 'product', header: t('detail.cols.product'), mobile: 'title',
      cell: (i) => <TwoLine value={f.pick(i.product?.name)} caption={<bdi dir="ltr">{i.product?.code}</bdi>} />,
    },
    {
      key: 'qty', header: t('detail.cols.quantity'), width: 200, mobile: 'meta',
      cell: (i) => (
        <TwoLine
          value={t('detail.qty', { qty: f.n(i.qty), unit: f.unit(i.product?.unit, i.qty) })}
          caption={i.lastPrice ? <bdi>{t('detail.lastPrice', { amount: f.money2(i.lastPrice) })}</bdi> : null}
        />
      ),
    },
    {
      key: 'shelf', header: t('detail.cols.shelfLife'), width: 170, hideBelow: 'lg',
      cell: (i) => (i.minShelfLifeMonths ? <TwoLine value={f.shelf(i.minShelfLifeMonths)} caption={t('detail.minShelfLife')} /> : <TwoLine value={t('row.empty')} caption={t('detail.noCondition')} />),
    },
    { key: 'offers', header: t('detail.cols.offers'), width: 130, mobile: 'status', cell: (i) => (i.offers ? <Badge variant="primary" tone="soft">{f.offers(i.offers)}</Badge> : <span className="type-body-sm text-muted-foreground">{t('row.empty')}</span>) },
    {
      key: 'best', header: t('detail.cols.bestPrice'), width: 120, hideBelow: 'lg',
      cell: (i) => (i.bestPrice != null ? <span className="type-price text-success"><bdi>{f.money2(i.bestPrice)}</bdi></span> : <span className="text-muted-foreground">—</span>),
    },
  ]

  const closeBtn = (cls) => (
    <Button variant="outline" onClick={() => setOpen(true)} className={cls} data-tour="rfq-close">
      <Icon name="close-circle" size={16} />
      {t('actions.closeRfq')}
    </Button>
  )
  const compareBtn = (cls, tour) =>
    hasOffers ? (
      <Button className={cls} onClick={() => router.push(compareHref)} data-tour={tour}>
        <Icon name="arrow-swap-horizontal" size={16} />
        {t('actions.compareOffers')}
      </Button>
    ) : (
      <Button className={cls} disabled data-tour={tour}>
        <Icon name="arrow-swap-horizontal" size={16} />
        {t('actions.compareOffers')}
      </Button>
    )

  return (
    <>
      <PageCrumbs items={[{ label: t('crumbs.home'), href: '/dashboard' }, { label: t('crumbs.rfqs'), href: '/rfq' }, { label: r.id }]} />
      <PageHeader
        title={title}
        actions={[canClose && <React.Fragment key="c">{closeBtn()}</React.Fragment>, <React.Fragment key="p">{compareBtn()}</React.Fragment>].filter(Boolean)}
        primary={hasOffers ? { label: t('actions.compareOffers'), icon: 'arrow-swap-horizontal', href: compareHref } : undefined}
      />

      <Card className="gap-5" data-tour="rfq-detail-status">
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <CardTitle>{t('detail.statusTitle')}</CardTitle>
            <CardDescription>{summary}</CardDescription>
          </div>
          <Badge variant={STATUS_TONE[r.status]} tone="soft">{t(`status.${statusKey(r.status)}`)}</Badge>
        </div>
        <Stepper steps={STEPS.map((s) => ({ label: t(`detail.steps.${s}`) }))} current={stepIndex(r.status) + (r.status === 'closed' ? 1 : 0)} label={t('detail.statusTitle')} />
      </Card>

      <Card className="gap-4" data-tour="rfq-detail-items">
        <CardHeader>
          <CardTitle>{t('detail.itemsTitle')}</CardTitle>
          <CardDescription>{t('detail.itemsSubtitle', { products: f.products(data.items.length) })}</CardDescription>
        </CardHeader>
        <DataTable
          columns={itemCols} rows={data.items} getRowKey={(i) => i.productId} caption={t('detail.itemsTitle')} actionsHeader={t('actions.more')} rowTour={(i, n) => (n === 0 ? 'rfq-item-row' : undefined)}
          rowActions={(i) => <RowMenu title={f.pick(i.product?.name)} label={t('actions.more')} items={[{ key: 'p', label: t('menu_proposed.viewProduct'), icon: 'box', onSelect: () => router.push(`/stock/products/${i.productId}`), tour: 'rfq-view-product' }]} />}
        />
      </Card>

      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <Card className="h-full gap-3" data-tour="rfq-detail-offers">
          <CardHeader>
            <CardTitle>{t('detail.offersTitle')}</CardTitle>
            <CardDescription>{t('detail.offersSubtitle', { offers: offersText })}</CardDescription>
          </CardHeader>
          {hasOffers ? (
            <ListRows>
              {data.offers.map((o) => {
                const meta = t('detail.offerMeta', {
                  rating: '\u0001', covered: f.n(o.covered), total: f.n(o.total),
                  delivery: o.deliveryDays ? t('detail.deliversIn', { days: f.days(o.deliveryDays) }) : t('row.empty'),
                })
                return (
                  <ListRow
                    key={o.id}
                    icon="shop"
                    title={f.pick(o.provider)}
                    meta={withNode(meta, '\u0001', o.rating != null ? <Rating value={o.rating} /> : '—')}
                    trailing={<span className={cn('type-label tabular-nums', o.best ? 'text-primary' : 'text-foreground')}><bdi>{f.money(o.net)}</bdi></span>}
                  />
                )
              })}
            </ListRows>
          ) : (
            <p className="py-6 type-body-sm text-muted-foreground">{t('detail.noOffers_proposed')}</p>
          )}
          <div className="mt-auto pt-1">{compareBtn('w-full', 'rfq-compare')}</div>
        </Card>

        <Card className="h-full gap-3" data-tour="rfq-detail-terms">
          <CardHeader>
            <CardTitle>{t('detail.detailsTitle')}</CardTitle>
          </CardHeader>
          <dl className="flex flex-col gap-4">
            <Line label={t('detail.visibleTo')} value={r.scope === 'selected' ? t('row.scopeProviders', { count: f.n(r.invitedCount) }) : t('row.scopeMarket')} />
            <Line label={t('detail.deliverTo')} value={f.pick(data.branch) || '—'} />
            <Line label={t('detail.deliverBy')} value={f.hijri(r.deliverBy)} />
            <Line label={t('detail.offersClose')} value={f.hijri(r.closesAt)} />
            <Line label={t('detail.payment')} value={f.payment(r.paymentTerms)} />
            <Line label={t('detail.prices')} value={r.pricesBeforeVat ? t('detail.beforeVat') : t('detail.includingVat_proposed')} />
          </dl>
          <div className="mt-auto flex flex-col gap-3 pt-3">
            {r.note && (
              <Alert icon="info-circle">
                <AlertTitle>{t('detail.noteTitle')}</AlertTitle>
                <AlertDescription>{f.pick(r.note)}</AlertDescription>
              </Alert>
            )}
            {canClose && closeBtn('w-full lg:hidden')}
          </div>
        </Card>
      </div>

      <ResponsiveDialog kind="dialog" open={open} onOpenChange={setOpen}>
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{t('closeDialog_proposed.title')}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{t('closeDialog_proposed.description')}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t('actions.cancel')}</Button>
            <Button onClick={doClose} loading={pending} disabled={pending} data-tour="rfq-close-confirm">{t('closeDialog_proposed.confirm')}</Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  )
}
