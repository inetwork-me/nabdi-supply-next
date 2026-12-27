'use client'

// Marketplace cart (map §2.5, 89:2419): crumb · Page Header (Continue shopping) · Columns [1fr 380]: split alert + one
// card per provider (Cart Items with steppers, subtotal footer) · Order Summary (sticky). Stepper / trash write through
// /api/actions/marketplace/cart-line (setCartLineLocked); a sold-out line blocks checkout until it's removed.
import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { Icon } from '@/components/icons'
import { CartItem } from '@/components/nabdi/cart-item'
import { OrderSummary } from '@/components/nabdi/order-summary'
import { PageHeader } from '@/components/nabdi/page-header'
import { notify } from '@/components/nabdi/notify'
import { ProductImage } from '@/components/nabdi/product-image'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { ActionRow } from '@/components/supply/action-row'
import { categoryIcon } from '@/lib/domain/market-view'
import { stars } from './browse-view'
import { useCartActions, useMarketFormat } from './use-market'

export function CartView({ data }) {
  const f = useMarketFormat()
  const { t } = f
  const router = useRouter()
  const cart = useCartActions()

  const crumbs = (
    <PageCrumbs
      items={[
        { label: t('crumbs.home'), href: '/dashboard' },
        { label: t('crumbs.marketplace'), href: '/marketplace' },
        { label: t('crumbs.cart') },
      ]}
    />
  )
  const shop = { label: t('actions.continueShopping'), icon: 'shop', href: '/marketplace', tour: 'mkt-continue' }

  if (!data.lineCount) {
    return (
      <>
        {crumbs}
        <PageHeader title={t('cart.title')} secondary={shop} />
        <Card className="min-h-[416px] items-center justify-center">
          <Empty
            icon="shopping-cart"
            title={t('cart.empty.title_proposed')}
            description={t('cart.empty.body_proposed')}
            className="max-w-[520px]"
            action={
              <Button asChild>
                <Link href="/marketplace">
                  <Icon name="shop" size={16} />
                  {t('actions.continueShopping')}
                </Link>
              </Button>
            }
          />
        </Card>
      </>
    )
  }

  return (
    <>
      {crumbs}
      <PageHeader title={t('cart.title')} secondary={shop} />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          <Alert variant="info" data-tour="mkt-cart-split">
            <AlertTitle>{t('cart.splitTitle', { count: data.providerCount })}</AlertTitle>
            <AlertDescription>{t('cart.splitBody')}</AlertDescription>
          </Alert>
          {data.groups.map((g, gi) => (
            <Card key={g.providerId} className="min-w-0 gap-4" aria-labelledby={`prov-${g.providerId}`}>
              <div className="flex flex-col gap-1">
                <CardTitle as="h2" id={`prov-${g.providerId}`}>{f.pick(g.provider?.name)}</CardTitle>
                <p className="type-body-sm text-muted-foreground">
                  {stars(t('cart.providerMeta', { rating: (g.provider?.rating ?? 0).toFixed(1), days: f.deliverIn(g.maxDeliveryDays), date: f.hijri(g.deliverDate) }))}
                </p>
              </div>
              <ul className="flex flex-col gap-3">
                {g.lines.map((l, li) => (
                  <li key={l.offerId}>
                    <CartLine line={l} f={f} cart={cart} tour={gi === 0 && li === 0 ? 'mkt-cart-line' : undefined} />
                  </li>
                ))}
              </ul>
              <Separator />
              <div className="flex items-baseline justify-between gap-4">
                <span className="type-body-sm text-muted-foreground">{t('cart.providerTotal')}</span>
                <span className="type-title tabular-nums text-foreground">
                  <bdi>{f.money2(g.netHalalas)}</bdi>
                </span>
              </div>
            </Card>
          ))}
        </div>
        <OrderSummary
          className="lg:sticky lg:top-6"
          title={t('cart.summary.title')}
          subtotal={data.netHalalas}
          labels={{
            subtotal: t('cart.summary.subtotal', { count: data.lineCount }),
            delivery: t('cart.summary.delivery'),
            free: t('cart.summary.free'),
            vat: t('cart.summary.vat'),
            total: t('cart.summary.total'),
          }}
          ctaLabel={t('actions.continueToCheckout')}
          ctaIcon="arrow-right" // flips in RTL (Icon DIRECTIONAL)
          ctaProps={{ disabled: data.hasGone || !!cart.busy, 'data-tour': 'mkt-checkout' }}
          onCta={() => router.push('/marketplace/checkout')}
          note={t('cart.summary.note')}
        />
      </div>
      <ActionRow>
        <Button variant="outline" asChild data-tour="mkt-continue">
          <Link href="/marketplace">
            <Icon name="shop" size={16} />
            {t('actions.continueShopping')}
          </Link>
        </Button>
      </ActionRow>
    </>
  )
}

/** One Cart Item with a local quantity that posts 400 ms after the last stepper click (the server clamps). */
function CartLine({ line, f, cart, tour }) {
  const { t } = f
  const [qty, setQty] = React.useState(line.qty)
  const [seen, setSeen] = React.useState(line.qty)
  if (seen !== line.qty) {
    setSeen(line.qty)
    setQty(line.qty)
  }
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const product = line.product
  const change = (v) => {
    if (v < line.minQty) {
      notify.warning(t('product.buy.errors.belowMin_proposed', { min: f.qty(line.minQty, product.unit) }))
      return
    }
    setQty(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => cart.setQty(line.offerId, v, product), 400)
  }
  return (
    <div className="flex flex-col gap-2" data-tour={tour}>
      <CartItem
        icon={categoryIcon(product.category)}
        // Cart Item Thumb=Image (v1.6, 230:15889): 64 box, card surface + border, the image 60 contained.
        thumb={<ProductImage image={product.image} alt={f.pick(product.name)} icon={categoryIcon(product.category)} iconSize={28} className="size-16 rounded-lg" imgClassName="size-[60px]" />}
        title={f.pick(product.name)}
        meta={t('cart.line', { qty: f.n(qty), unit: f.unit(product.unit, qty), price: f.money2(line.priceHalalas), date: f.monthYear(line.expiry) })}
        quantity={qty}
        max={Math.max(line.available, line.minQty)}
        onQuantityChange={change}
        amount={qty * line.priceHalalas}
        removeLabel={`${t('actions.remove')}: ${f.pick(product.name)}`}
        onRemove={() => {
          clearTimeout(timer.current)
          cart.setQty(line.offerId, 0, product)
        }}
      />
      {line.gone && (
        <Alert variant="destructive" live>
          <AlertDescription>{t('cart.offerGone_proposed')}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
