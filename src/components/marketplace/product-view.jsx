'use client'

// Marketplace product page (map §2.4, gloves M 87:1983): crumb · Page Header (Request prices) · Card / Offers (table,
// the chosen row = `?offer=`) · Columns: Card / Market (key-value pairs + assistant advice pinned to the bottom) and
// Card / Buy (offer tile, quantity, totals, Add to cart → cart). 768: Offers → Market → Buy stacked.
// v1.6 (237:20443 / 237:20696 · 238:21200 / 238:21704): Card / Product (image 320 lg+ / 240 md / stacked below md, name,
// category · pack, 3 facts from the offers) on top of the start column at lg+ (Market hugs, Buy stretches with its buttons
// pinned), and between the offers and the Market card below lg.
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ProductImage } from '@/components/nabdi/product-image'
import { PageHeader } from '@/components/nabdi/page-header'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { ListRow } from '@/components/supply/list-row'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { SummaryBox } from '@/components/supply/summary-box'
import { totals } from '@/lib/money'
import { categoryIcon, validateBuyQty } from '@/lib/domain/market-view'
import { RFQ_HREF } from './market-frame'
import { stars } from './browse-view'
import { useCartActions, useMarketFormat } from './use-market'

const HIGHLIGHT_TONE = { cheapest: 'success', longestShelfLife: 'primary', fastest: 'secondary', inStock: 'secondary' }
const shortName = (s) => String(s ?? '').replace(/\s*\([^)]*\)\s*$/, '')

export function ProductView({ data }) {
  const f = useMarketFormat()
  const { t } = f
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const { product } = data
  const unit = product.unit
  const chosenId = data.offers.some((o) => o.id === sp.get('offer')) ? sp.get('offer') : data.chosenId
  const chosen = data.offers.find((o) => o.id === chosenId)
  const name = f.pick(product.name)
  const rfqHref = `${RFQ_HREF}?product=${encodeURIComponent(product.id)}`

  const choose = (id) => {
    const next = new URLSearchParams(sp.toString())
    next.set('offer', id)
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }

  const columns = [
    {
      key: 'provider', header: t('product.offers.cols.provider'), mobile: 'title',
      cell: (o) => (
        <TwoLine
          value={f.pick(o.provider?.name)}
          caption={
            <>
              <span className="max-lg:hidden">
                {o.provider?.rating != null
                  ? stars(o.provider?.ordersFulfilled ? t('product.offers.providerMeta', { rating: o.provider.rating.toFixed(1), count: f.n(o.provider.ordersFulfilled) }) : `★ ${o.provider.rating.toFixed(1)}`)
                  : t('product.offers.newProvider_proposed')}
              </span>
              <span className="lg:hidden">{stars(t('product.offers.providerMetaMobile', { rating: (o.provider?.rating ?? 0).toFixed(1), days: f.deliverIn(o.deliveryDays) }))}</span>
            </>
          }
        />
      ),
    },
    {
      key: 'batch', header: t('product.offers.cols.batch'), width: 170, hideBelow: 'lg',
      cell: (o) => <TwoLine value={<bdi dir="ltr">{o.batchNo}</bdi>} caption={t('product.offers.expires', { date: f.monthYear(o.expiry) })} />,
    },
    {
      key: 'delivery', header: t('product.offers.cols.delivery'), width: 150, hideBelow: 'lg',
      cell: (o) => <TwoLine value={t('product.offers.days', { days: o.deliveryDays })} caption={f.hijri(o.deliverDate)} />,
    },
    {
      key: 'highlight', header: t('product.offers.cols.highlight'), width: 130, mobile: 'status',
      cell: (o) => (
        <Badge variant={HIGHLIGHT_TONE[o.highlight] ?? 'secondary'} tone="soft">
          {t(`product.offers.highlight.${o.highlight ?? 'inStock'}`)}
        </Badge>
      ),
    },
    {
      key: 'price', header: t('product.offers.cols.price'), width: 130, mobile: 'amount',
      cell: (o) => (
        <span className={cn('type-price whitespace-nowrap', o.highlight === 'cheapest' ? 'text-success' : 'text-foreground')}>
          <bdi>{f.money2(o.priceHalalas)}</bdi>
        </span>
      ),
    },
  ]

  const menu = (o) => [
    { key: 'c', label: t('actions.chooseOffer'), icon: 'tick-circle', onSelect: () => choose(o.id) },
    { key: 'p', label: t('actions.viewProvider_proposed'), icon: 'profile-2-user', tour: 'mkt-view-provider', onSelect: () => router.push(`/providers/${encodeURIComponent(o.provider?.id ?? o.providerId)}`) },
  ]

  return (
    <>
      <PageCrumbs
        items={[
          { label: t('crumbs.home'), href: '/dashboard' },
          { label: t('crumbs.marketplace'), href: '/marketplace' },
          { label: shortName(name) },
        ]}
      />
      <PageHeader
        title={name}
        secondary={{ label: t('actions.requestPrices'), icon: 'document-text', href: rfqHref }}
      />

      <Card className="min-w-0 gap-4" data-tour="mkt-offers">
        <div className="flex flex-col gap-1">
          <CardTitle as="h2">{t('product.offers.title')}</CardTitle>
          <CardDescription className="type-body-sm text-muted-foreground">{t('product.offers.caption', { count: data.offers.length })}</CardDescription>
        </div>
        <DataTable
          columns={columns} rows={data.offers} caption={t('product.offers.title')}
          selectedKeys={[chosenId]}
          onRowClick={(o) => choose(o.id)}
          rowTour={(o) => (o === data.offers.find((x) => x.id !== chosenId) ? 'mkt-offer-row' : undefined)}
          actionsHeader={t('product.offers.cols.actions')}
          className="[&_tr[data-state=selected]]:bg-primary-soft [&_tr[data-state=selected]>td:first-child]:shadow-[inset_-3px_0_0_var(--color-primary)] ltr:[&_tr[data-state=selected]>td:first-child]:shadow-[inset_3px_0_0_var(--color-primary)]"
          rowActions={(o) => (
            <ResponsiveMenu
              title={f.pick(o.provider?.name)} items={menu(o)}
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label={`${t('actions.more')} · ${f.pick(o.provider?.name)}`} className="max-md:size-11">
                  <Icon name="more" size={16} />
                </Button>
              }
            />
          )}
        />
      </Card>

      <div className="grid items-stretch gap-4 lg:grid-cols-[1fr_360px] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          <ProductCard product={product} offers={data.offers} f={f} />
          <MarketCard data={data} f={f} unit={unit} />
        </div>
        {chosen && <BuyCard key={chosen.id} offer={chosen} product={product} defaultQty={data.defaultQty} f={f} rfqHref={rfqHref} />}
      </div>
    </>
  )
}

function KeyValue({ label, value, tone }) {
  return (
    <div className="flex min-h-7 items-baseline justify-between gap-3">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className={cn('type-label tabular-nums', tone === 'warning' ? 'text-warning' : 'text-foreground')}>
        <bdi>{value}</bdi>
      </dd>
    </div>
  )
}

/** Card / Product (v1.6): the square image at the start, name, category · pack, divider, 3 facts from the page's offers. */
function ProductCard({ product, offers, f }) {
  const { t } = f
  const name = f.pick(product.name)
  const unitOne = f.unit(product.unit, 1)
  const unitCap = f.locale === 'en' ? unitOne.charAt(0).toUpperCase() + unitOne.slice(1) : unitOne
  const pack = product.packSize > 1 ? t('product.card.pack', { unit: unitCap, count: product.packSize, n: f.n(product.packSize) }) : null
  const prices = offers.map((o) => o.priceHalalas)
  const days = offers.map((o) => o.deliveryDays ?? 0)
  return (
    <Card className="min-w-0 gap-6 max-md:items-center md:flex-row md:items-start" data-tour="mkt-product-card" data-slot="market-product-card">
      <ProductImage image={product.image} alt={name} icon={categoryIcon(product.category)} iconSize={56} lazy={false} className="size-60 rounded-lg lg:size-80" />
      <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <CardTitle as="h2">{name}</CardTitle>
          <CardDescription className="type-body-sm text-muted-foreground">{[f.pick(product.category), pack].filter(Boolean).join(' · ')}</CardDescription>
        </div>
        <Separator />
        <dl className="flex flex-col gap-2.5">
          <KeyValue label={t('product.card.offers')} value={t('product.card.offersCount', { count: offers.length })} />
          <KeyValue label={t('product.card.cheapest')} value={prices.length ? f.money2(Math.min(...prices)) : '—'} />
          <KeyValue label={t('product.card.fastest')} value={days.length ? t('card.deliversIn', { days: Math.min(...days) }) : '—'} />
        </dl>
      </div>
    </Card>
  )
}

function MarketCard({ data, f, unit }) {
  const { t } = f
  const m = data.market
  const a = data.advice
  return (
    <Card className="min-w-0 gap-4" data-tour="mkt-market">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{t('product.market.title')}</CardTitle>
        <CardDescription className="type-body-sm text-muted-foreground">{t('product.market.caption')}</CardDescription>
      </div>
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
        <dl className="flex flex-col gap-2">
          <KeyValue label={t('product.market.median')} value={m.medianHalalas == null ? '—' : f.money2(m.medianHalalas)} />
          <KeyValue label={t('product.market.sold30')} value={m.sold30d == null ? '—' : f.qty(m.sold30d, unit)} />
          <KeyValue label={t('product.market.available')} value={f.qty(m.available, unit)} />
        </dl>
        <dl className="flex flex-col gap-2">
          <KeyValue label={t('product.market.onHand')} value={f.qty(m.stock, unit)} />
          <KeyValue label={t('product.market.dailyUse')} value={f.qty(m.avgDaily, unit)} />
          <KeyValue label={t('product.market.cover')} value={m.cover == null ? '—' : t('product.market.coverDays', { days: m.cover })} tone={m.lowCover ? 'warning' : undefined} />
        </dl>
      </div>
      {a ? (
        <Alert variant="info" icon="lamp-charge">
          <AlertTitle>{t('product.market.adviceTitle', { qty: f.qty(a.qty, unit) })}</AlertTitle>
          {a.untilDate && a.savingHalalas != null && (
            <AlertDescription>{t('product.market.adviceBody', { date: f.hijri(a.untilDate), saving: f.money2(a.savingHalalas) })}</AlertDescription>
          )}
        </Alert>
      ) : (
        <Alert variant="info" icon="lamp-charge">
          <AlertTitle>{t('product.market.adviceNone_proposed')}</AlertTitle>
        </Alert>
      )}
    </Card>
  )
}

function BuyCard({ offer, product, defaultQty, f, rfqHref }) {
  const { t } = f
  const router = useRouter()
  const cart = useCartActions()
  const unit = product.unit
  const start = Math.min(Math.max(defaultQty ?? offer.minQty, offer.minQty), offer.available)
  const [text, setText] = React.useState(String(start))
  const [error, setError] = React.useState(null)
  const [saving, setSaving] = React.useState(false)
  const check = validateBuyQty(text, offer)
  const qty = check.qty ?? (Number(text) || 0)
  const sum = totals(qty * offer.priceHalalas)
  const errorText = (code) =>
    code === 'belowMin'
      ? t('product.buy.errors.belowMin_proposed', { min: f.qty(offer.minQty, unit) })
      : code === 'aboveAvailable'
        ? t('product.buy.errors.aboveAvailable_proposed', { available: f.qty(offer.available, unit) })
        : t('product.buy.errors.required_proposed')

  const submit = async (e) => {
    e.preventDefault()
    if (check.error) {
      setError(check.error)
      return
    }
    setSaving(true)
    const r = await cart.setQty(offer.id, check.qty, product)
    setSaving(false)
    if (r) router.push('/marketplace/cart')
  }

  return (
    <Card className="h-full min-w-0 gap-4">
      <form onSubmit={submit} noValidate className="flex h-full flex-col gap-4">
        <CardTitle as="h2">{t('product.buy.title')}</CardTitle>
        <ListRow
          icon="shop" tone="primary" className="py-0"
          title={f.pick(offer.provider?.name)}
          meta={stars(t('product.buy.offerMeta', { rating: (offer.provider?.rating ?? 0).toFixed(1), batch: offer.batchNo, date: f.monthYear(offer.expiry) }))}
        />
        <Field data-invalid={!!error || undefined}>
          <FieldLabel required htmlFor="buy-qty">{t('product.buy.qtyLabel', { unit: f.unit(unit, 1) })}</FieldLabel>
          <Input
            id="buy-qty" data-tour="mkt-buy-qty" inputMode="numeric" autoComplete="off" value={text}
            aria-invalid={!!error || undefined} aria-describedby="buy-qty-d"
            onChange={(e) => {
              setText(e.target.value.replace(/[^\d]/g, ''))
              setError(null)
            }}
            className="tabular-nums"
          />
          {error ? (
            <FieldError id="buy-qty-d">{errorText(error)}</FieldError>
          ) : (
            <FieldDescription id="buy-qty-d">{t('product.buy.qtyHelp', { min: f.qty(offer.minQty, unit), available: f.n(offer.available) })}</FieldDescription>
          )}
        </Field>
        <SummaryBox
          lines={[
            { key: 'n', label: <bdi>{t('product.buy.lineTotal', { qty: f.n(qty), price: f.money2(offer.priceHalalas) })}</bdi>, value: f.money2(sum.subtotal) },
            { key: 'v', label: t('product.buy.vat'), value: f.money2(sum.vat) },
          ]}
        >
          <div className="flex items-baseline justify-between gap-4">
            <dt className="type-body-sm text-muted-foreground">{t('product.buy.total')}</dt>
            <dd className="type-title tabular-nums text-foreground">
              <bdi>{f.money2(sum.total)}</bdi>
            </dd>
          </div>
        </SummaryBox>
        <div className="flex-1" />
        <div className="flex flex-col gap-2">
          <Button type="submit" className="w-full max-md:h-11" disabled={saving || !offer.live} data-tour="mkt-buy-add">
            <Icon name="shopping-cart" size={16} />
            {t('actions.addToCart')}
          </Button>
          <Button variant="outline" className="w-full max-md:h-11" asChild data-tour="mkt-buy-rfq">
            <Link href={`${rfqHref}${qty ? `&qty=${qty}` : ''}`}>
              <Icon name="document-text" size={16} />
              {t('actions.requestPricesLarger')}
            </Link>
          </Button>
        </div>
      </form>
    </Card>
  )
}
