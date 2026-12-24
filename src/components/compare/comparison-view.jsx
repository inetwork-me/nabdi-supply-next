'use client'

// Comparison of one RFQ (Figma AR 68:1287 · EN 69:9400 · 768 68:5099 / 69:10391; map §3.3), its awarded state
// (68:2499) and the Award dialog (68:2073; §3.4) opened with `?award=<offerId>`.
// Award → POST /api/actions/compare/award (one store lock: PO adopt/create + offers + RFQ) → toast «رسّينا الطلب على …».
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { ltr } from '@/lib/domain/ids'
import { shortName } from '@/lib/domain/compare'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Empty } from '@/components/ui/empty'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/nabdi/page-header'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { notify } from '@/components/nabdi/notify'
import { downloadCsv } from '@/components/stock/use-stock'
import { toCsv } from '@/lib/domain/stock-views'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { Rating } from '@/components/supply/rating'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { RowMenu, useCompareError, useCompareFormat } from './compare-frame'
import { OfferCard } from './offer-card'

function Line({ label, value, big }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className={big ? 'type-title tabular-nums text-foreground' : 'text-end type-label text-foreground'}>{value}</dd>
    </div>
  )
}

export function ComparisonView({ data }) {
  const f = useCompareFormat()
  const { t } = f
  const errText = useCompareError()
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const r = data.rfq
  const awarded = r.awarded
  const all = [...data.cards, ...data.partial.map((p) => ({ ...p, partial: true }))]
  const awardId = !awarded ? sp.get('award') : null
  const setAward = (id) => router.replace(id ? `${pathname}?award=${encodeURIComponent(id)}` : pathname, { scroll: false })
  const openPo = () => r.poId && router.push(`/purchase-orders/${r.poId}`)
  // «صدّر المقارنة»: one CSV, a column per offer (full offers first, partial ones marked), a row per product
  // (unit price before VAT, empty = not offered), then the totals and terms shown on the cards.
  const onExport = () => {
    const money = (h) => (h != null ? (h / 100).toFixed(2) : '')
    const head = [t('detail.unitPriceBeforeVat'), ...all.map((o) => (o.partial ? `${f.pick(o.provider)} (${t('status.partial')})` : f.pick(o.provider)))]
    const products = (all[0]?.prices ?? []).map((p, i) => [f.pick(p.name), ...all.map((o) => money(o.prices?.[i]?.priceHalalas))])
    const rows = [
      [t('detail.beforeVat'), ...all.map((o) => money(o.net))],
      [t('detail.totalWithVat'), ...all.map((o) => money(o.gross))],
      [t('detail.delivery'), ...all.map((o) => (o.deliveryDays ? t('table.days_proposed', { days: o.deliveryDays }) : ''))],
      [t('detail.nearestExpiry'), ...all.map((o) => (o.expiry ? f.hijriMonth(o.expiry) : ''))],
      [t('detail.payment'), ...all.map((o) => (o.paymentTerms ? f.payment(o.paymentTerms) : ''))],
      [t('detail.covers'), ...all.map((o) => t('detail.coversValue', { covered: f.n(o.covered), all: f.n(r.productsCount) }))],
    ]
    downloadCsv(toCsv([head, ...products, ...rows]), `compare-${r.id}.csv`)
  }

  const title = t('detail.title', { id: ltr(r.id) })
  // v1.4 tours: compare.awardOne awards a full offer that isn't the assistant's pick (else the pick).
  const awardCard = data.cards.find((c) => c.canAward && c.id !== data.pick?.id) ?? data.cards.find((c) => c.canAward)
  const pickAlert = () => {
    const p = data.pick
    if (!p) return data.offersCount ? <Alert variant="info" icon="info-circle"><AlertDescription>{t('detail.pickNone_proposed')}</AlertDescription></Alert> : null
    const rs = p.reasons
    const vars = { total: f.money(p.gross), saving: f.money(rs.saving), days: p.deliveryDays ?? 0, expiry: f.hijriMonth(p.expiry) }
    let desc
    if (rs.saving > 0 && rs.fastest && rs.longestShelfLife) desc = t('detail.pickDesc', vars)
    else {
      const parts = [t('detail.pickParts_proposed.cheapest', vars)]
      if (rs.saving > 0) parts.push(t('detail.pickParts_proposed.saving', vars))
      if (rs.fastest && p.deliveryDays) parts.push(t('detail.pickParts_proposed.delivery', vars))
      if (rs.longestShelfLife && p.expiry) parts.push(t('detail.pickParts_proposed.shelf', vars))
      desc = `${parts.join(f.locale === 'ar' ? '، ' : ', ')}.`
    }
    return (
      <Alert variant="info" icon="info-circle" data-tour="cmp-pick">
        <AlertTitle>{t('detail.pickTitle', { provider: f.pick(p.provider) })}</AlertTitle>
        <AlertDescription>{desc}</AlertDescription>
      </Alert>
    )
  }
  const awardedAlert = () => {
    const a = data.award
    if (!a) return null
    const vars = { po: ltr(a.poId), total: f.money2(a.total) }
    const desc = a.poStatus === 'pending-approval' ? t('detail.awardedDescPending_proposed', vars) : r.notifyOthers ? t('detail.awardedDesc', vars) : t('detail.awardedDescNoNotify_proposed', vars)
    return (
      <Alert variant="success" icon="tick-circle" data-tour="cmp-awarded">
        <AlertTitle>{t('detail.awardedTitle', { provider: f.pick(a.provider) })}</AlertTitle>
        <AlertDescription>{desc}</AlertDescription>
      </Alert>
    )
  }

  const partialCols = [
    {
      key: 'provider', header: t('table.provider'), mobile: 'title',
      cell: (p) => <TwoLine value={f.pick(p.provider)} caption={<>{p.rating != null && <Rating value={p.rating} />} {t('table.coveredOf', { covered: f.n(p.covered), all: f.n(p.all) })}</>} />,
    },
    {
      key: 'coverage', header: t('table.coverage'), width: 200, mobile: 'meta',
      cell: (p) => (
        <TwoLine
          value={t('table.missing', { items: p.missing.map((m) => shortName(f.pick(m))).join(f.locale === 'ar' ? ' و' : ' and ') })}
          caption={p.beats ? <bdi>{t('table.cheapestItem', { product: shortName(f.pick(p.beats.name)), price: f.money2(p.beats.priceHalalas) })}</bdi> : p.near ? t('table.otherPricesNear') : null}
        />
      ),
    },
    {
      key: 'delivery', header: t('table.delivery'), width: 170, hideBelow: 'lg',
      cell: (p) => <TwoLine value={p.deliveryDays ? t('table.days_proposed', { days: p.deliveryDays }) : '—'} caption={p.expiry ? t('table.nearestExpiry', { expiry: f.hijriMonth(p.expiry) }) : null} />,
    },
    { key: 'status', header: t('table.status'), width: 130, hideBelow: 'lg', mobile: 'status', cell: (p) =>
      p.status === 'awarded' ? <Badge variant="success" tone="soft">{t('status.ordered_proposed')}</Badge>
        : p.expired ? <Badge variant="destructive" tone="soft">{t('detail.tagExpired_proposed')}</Badge>
          : <Badge variant="warning" tone="soft">{t('status.partial')}</Badge> },
    { key: 'total', header: t('table.totalWithVat'), width: 120, hideBelow: 'lg', cell: (p) => <span className="type-price text-foreground"><bdi>{f.money2(p.gross)}</bdi></span> },
  ]
  const partialMenu = (p) => [
    { key: 'a', label: t('actions.awardThis'), icon: 'tick-circle', disabled: !p.canAward, onSelect: () => setAward(p.id), tour: 'cmp-award-partial' },
    ...(p.status === 'awarded' && orderOf(p.id) ? [{ key: 'po', label: t('actions.openPo'), icon: 'document-text', onSelect: () => router.push(`/purchase-orders/${orderOf(p.id).poId}`) }] : []),
    { key: 'm', label: t('actions.requestMissing_proposed'), icon: 'add', onSelect: () => router.push(`/rfq/new?from=${encodeURIComponent(r.id)}&missing=${encodeURIComponent(p.missingIds.join(','))}`), tour: 'cmp-request-missing' },
  ]

  const orderOf = (offerId) => data.orders.find((o) => o.offerId === offerId)
  const awardTarget = awardId ? all.find((c) => c.id === awardId && c.canAward) : null
  const join = (names) => names.map((n) => shortName(f.pick(n))).join(f.locale === 'ar' ? '، ' : ', ')
  const ordersAlert = () =>
    !awarded && data.orders.length > 0 ? (
      <Alert variant="success" icon="tick-circle" data-tour="cmp-orders">
        <AlertTitle>{t('detail.ordersTitle_proposed')}</AlertTitle>
        <AlertDescription>
          <ul className="flex flex-col gap-1">
            {data.orders.map((o) => (
              <li key={o.offerId}>
                {t('detail.orderLine_proposed', { items: join(o.products), provider: f.pick(o.provider) })}{' '}
                <Link href={`/purchase-orders/${o.poId}`} className="font-medium underline underline-offset-2"><bdi dir="ltr">{o.poId}</bdi></Link>
              </li>
            ))}
          </ul>
        </AlertDescription>
      </Alert>
    ) : null

  return (
    <>
      <PageCrumbs items={[{ label: t('crumbs.home'), href: '/dashboard' }, { label: t('crumbs.compare'), href: '/compare' }, { label: r.id, href: `/rfq/${r.id}` }]} />
      <PageHeader
        title={title}
        secondary={{ label: t('actions.exportComparison'), icon: 'export', onClick: onExport, disabled: data.offersCount === 0, tour: 'cmp-export' }}
        primary={!awarded && data.pick ? { label: t('actions.awardBest'), icon: 'tick-circle', onClick: () => setAward(data.pick.id), tour: 'cmp-award-best' } : undefined}
        actions={awarded || !data.pick ? [
          <Button key="e" variant="outline" onClick={onExport} disabled={data.offersCount === 0} data-tour="cmp-export"><Icon name="export" size={16} />{t('actions.exportComparison')}</Button>,
        ] : undefined}
      />
      {awarded ? awardedAlert() : pickAlert()}
      {ordersAlert()}

      {data.offersCount === 0 ? (
        <Card className="min-h-[320px] items-center justify-center">
          <Empty
            icon="arrow-swap-horizontal" title={t('detail.noOffersTitle_proposed')} description={t('detail.noOffersDesc_proposed')}
            action={<Button variant="outline" onClick={() => router.push(`/rfq/${r.id}`)}>{t('actions.viewRfq_proposed')}</Button>}
          />
        </Card>
      ) : (
        <>
          {data.cards.length > 0 && (
            <div className="grid items-stretch gap-6 lg:grid-cols-3" data-tour="cmp-offers">
              {data.cards.map((c) => (
                <OfferCard
                  key={c.id} card={c} productsCount={r.productsCount} primary={data.pick?.id === c.id} awarded={awarded}
                  isWinner={r.awardedOfferId === c.id} onAward={() => setAward(c.id)} onOpenPo={openPo}
                  tour={c === awardCard ? 'cmp-award-card' : undefined}
                />
              ))}
            </div>
          )}
          {data.partial.length > 0 && (
            <Card className="gap-4" data-tour="cmp-partial">
              <CardHeader>
                <CardTitle>{t('detail.partialTitle')}</CardTitle>
                <CardDescription>{t('detail.partialDesc')}</CardDescription>
              </CardHeader>
              <DataTable
                columns={partialCols} rows={data.partial} caption={t('detail.partialTitle')} actionsHeader={t('table.rowMenu')}
                rowActions={(p) => <RowMenu title={f.pick(p.provider)} items={partialMenu(p)} />}
                rowTour={(p) => (p === data.partial.find((x) => x.canAward) ? 'cmp-partial-row' : undefined)}
              />
            </Card>
          )}
        </>
      )}

      <AwardDialog
        open={!!awardTarget && !awarded} offer={awardTarget} rfq={r}
        onClose={() => setAward(null)} errText={errText}
        onAwarded={(res, offer) => {
          const toastTitle = res.partial
            ? t('toast.partialTitle_proposed', { items: join(offer.orderProducts), provider: f.pick(offer.provider) })
            : res.status === 'pending-approval' ? t('toast.pendingTitle_proposed', { provider: f.pick(offer.provider) }) : t('toast.awardedTitle', { provider: f.pick(offer.provider) })
          notify.success(toastTitle, { description: t('toast.awardedDesc', { po: ltr(res.poId) }), action: { label: t('toast.open'), onClick: () => router.push(`/purchase-orders/${res.poId}`) } })
          router.replace(pathname, { scroll: false })
          router.refresh()
        }}
      />
    </>
  )
}

function AwardDialog({ open, offer, rfq, onClose, onAwarded, errText }) {
  const f = useCompareFormat()
  const { t } = f
  const [notifyOthers, setNotify] = React.useState(true)
  const [pending, setPending] = React.useState(false)
  const submit = async () => {
    setPending(true)
    try {
      const res = await postAction('/api/actions/compare/award', { rfqId: rfq.id, offerId: offer.id, notifyOthers })
      onAwarded(res, offer)
    } catch (err) {
      notify.error(errText(err.code))
    } finally {
      setPending(false)
    }
  }
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={(o) => !o && !pending && onClose()}>
      <ResponsiveDialogContent>
        {offer && (
          <>
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>{t('award.title', { provider: f.pick(offer.provider) })}</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>{t('award.description')}</ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <ResponsiveDialogBody>
              <dl className="flex flex-col gap-3">
                <Line label={t('award.rfq')} value={t('award.rfqValue', { id: ltr(rfq.id), count: rfq.productsCount })} />
                <Line label={t('award.deliverTo')} value={t('award.deliverToValue', { branch: f.pick(rfq.branch), date: f.hijri(offer.deliveryAt) })} />
                <Line label={t('award.payment')} value={f.payment(offer.paymentTerms)} />
                <Line label={t('award.purchaseOrder')} value={t('award.poNew', { po: ltr(offer.poId) })} />
                {offer.orderPartial && (
                  <Line label={t('award.orders_proposed')} value={offer.orderProducts.map((n) => shortName(f.pick(n))).join(f.locale === 'ar' ? '، ' : ', ')} />
                )}
                <Line label={t('award.totalWithVat')} value={<bdi>{f.money2(offer.orderGross ?? offer.gross)}</bdi>} big />
              </dl>
              {offer.orderPartial ? (
                <Alert variant="info" icon="info-circle">
                  <AlertDescription>{t('award.partialNote_proposed')}</AlertDescription>
                </Alert>
              ) : (
                <div className="flex items-center gap-2" data-tour="cmp-award-notify">
                  <Checkbox id="award-notify" checked={notifyOthers} onCheckedChange={(v) => setNotify(v === true)} />
                  <Label htmlFor="award-notify" className="type-body-sm text-foreground">{t('award.notifyOthers')}</Label>
                </div>
              )}
            </ResponsiveDialogBody>
            <ResponsiveDialogFooter>
              <Button variant="outline" onClick={onClose} disabled={pending}>{t('award.cancel')}</Button>
              <Button onClick={submit} loading={pending} disabled={pending} data-tour="cmp-award-confirm">{t('award.confirm')}</Button>
            </ResponsiveDialogFooter>
          </>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
