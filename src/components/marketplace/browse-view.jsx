'use client'

// Marketplace browse tabs (map §2.1 All products 84:929 · §2.2 Near-expiry deals 86:927 · §2.3 Bought before 86:2389).
// Page top → (tip / deals alert) → Filter Bar → grid or table → pagination. Filters, search and page live in the URL.
import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { OfferCard } from '@/components/nabdi/offer-card'
import { ProductCard } from '@/components/nabdi/product-card'
import { ProductImage } from '@/components/nabdi/product-image'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { paginate } from '@/lib/domain/stock-views'
import { categoryIcon, DEFAULT_PERIOD, DELIVERY_PRESETS, EXPIRY_PRESETS, MARKET_PAGE_SIZE, PERIOD_PRESETS } from '@/lib/domain/market-view'
import { MarketEmpty, MarketPageTop, MarketPager } from './market-frame'
import { useCartActions, useDebouncedSearch, useMarketFormat, useMarketQuery } from './use-market'

const DEFAULTS = { period: DEFAULT_PERIOD }
const productHref = (id, offerId) => `/marketplace/products/${encodeURIComponent(id)}${offerId ? `?offer=${encodeURIComponent(offerId)}` : ''}`

/** Filter Bar props shared by the three tabs; `slot` is the tab's preset Select (delivery / expiry / period). */
function useFilterProps({ data, query, f, slot, results, withChips }) {
  const { t } = f
  const q = query.get('q')
  const search = useDebouncedSearch(q === 'all' ? '' : q, (v) => query.set({ q: v }))
  const selected = data.categories
  const catLabel = (key) => f.pick(data.options.categories.find((c) => c.key === key)?.label ?? key)
  const setCats = (keys) => query.set({ category: keys.length ? keys.join(',') : null })
  const controls = [
    <ResponsiveSelect
      key="p" aria-label={t('filters.allProviders')} title={t('filters.allProviders')} value={query.get('provider')} onValueChange={(v) => query.set({ provider: v })}
      options={[{ value: 'all', label: t('filters.allProviders') }, ...data.options.providers.map((p) => ({ value: p.id, label: f.pick(p.name) }))]}
    />,
    slot,
    <ResponsiveSelect
      key="c" aria-label={t('filters.allCategories')} title={t('filters.allCategories')}
      // The Select adds a category; the chips are the selected ones (map §2.1). It always reads «كل الفئات».
      value="all"
      onValueChange={(v) => (v === 'all' ? setCats([]) : setCats(selected.includes(v) ? selected : [...selected, v]))}
      options={[{ value: 'all', label: t('filters.allCategories') }, ...data.options.categories.map((c) => ({ value: c.key, label: f.pick(c.label), disabled: selected.includes(c.key) }))]}
    />,
  ]
  return {
    search: { ...search, placeholder: t('filters.search'), shortcut: true },
    controls,
    slotClassNames: ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results,
    chips: withChips ? selected.map((k) => ({ key: k, label: catLabel(k), onRemove: () => setCats(selected.filter((x) => x !== k)) })) : [],
    onClearAll: () => setCats([]),
  }
}

const isFiltered = (query) => [...query.sp.keys()].some((k) => !['page', 'state'].includes(k))

/* ---------------------------------------------------------------- All products */

export function AllProductsView({ data }) {
  const f = useMarketFormat()
  const { t } = f
  const query = useMarketQuery(DEFAULTS)
  const cart = useCartActions()
  const pg = paginate(data.rows, query.get('page'), MARKET_PAGE_SIZE.all)
  const delivery = (
    <ResponsiveSelect
      key="d" aria-label={t('filters.delivery.label')} title={t('filters.delivery.label')} value={query.get('delivery')} onValueChange={(v) => query.set({ delivery: v })}
      options={[{ value: 'all', label: t('filters.delivery.any_proposed') }, ...DELIVERY_PRESETS.map((d) => ({ value: d, label: t('filters.delivery.within', { days: Number(d) }) }))]}
    />
  )
  const fp = useFilterProps({ data, query, f, slot: delivery, results: t('filters.results.products', { count: data.rows.length }), withChips: true })
  const q = query.get('q')

  return (
    <>
      <MarketPageTop tab="all" cartCount={data.cartCount} />
      {data.tip && <Tip tip={data.tip} f={f} />}
      {/* 1024+: Desktop Filter Bar; below (the 768 frames): Mobile Filter Bar (search + filters sheet). */}
      <FilterBar mode="desktop" className="max-lg:hidden" {...fp} />
      <FilterBar mode="mobile" className="lg:hidden" {...fp} />
      {pg.total === 0 ? (
        <MarketEmpty tab="all" q={q === 'all' ? '' : q} filtered={isFiltered(query)} onClear={query.clear} />
      ) : (
        <>
          <ul className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-label={t('tabs.all')}>
            {pg.rows.map((r, i) => (
              <li key={r.id} className="min-w-0" data-tour={r === pg.rows[0] ? 'mkt-product' : undefined}>
                <ProductCard
                  className="min-h-[452px]"
                  icon={categoryIcon(r.category)}
                  // Service Card Media=Image (v1.6, 230:14685): the 160 band, the image square and contained; cards 452 like Figma.
                  media={<ProductImage image={r.image} alt={f.pick(r.name)} icon={categoryIcon(r.category)} bordered={false} lazy={i >= 4} className="aspect-square h-full" />}
                  title={f.pick(r.name)}
                  href={productHref(r.id)}
                  description={
                    <>
                      {t('card.providers', { count: r.providerCount })}
                      {r.topRating != null && <> · {stars(t('card.topRating', { rating: r.topRating.toFixed(1) }))}</>}
                    </>
                  }
                  meta={[
                    { icon: 'truck-fast', text: t('card.deliversIn', { days: r.minDeliveryDays }) },
                    { icon: 'box', text: <bdi>{f.qty(r.available, r.unit)}</bdi> },
                  ]}
                  amount={r.minPriceHalalas}
                  ctaLabel={t('actions.addToCart')}
                  ctaProps={{ disabled: cart.busy === r.cheapestOfferId, 'aria-label': `${t('actions.addToCart')}: ${f.pick(r.name)}`, 'data-tour': r === pg.rows[0] ? 'mkt-add-to-cart' : undefined }}
                  onCta={() => cart.add({ offerId: r.cheapestOfferId, minQty: r.cheapestMinQty }, r)}
                />
              </li>
            ))}
          </ul>
          <MarketPager text={t('pager.products', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
        </>
      )}
    </>
  )
}

/** Assistant tip (Alert Info, `lamp-charge`): the branch's top open reorder card; the whole alert opens the product. */
function Tip({ tip, f }) {
  const { t } = f
  const router = useRouter()
  const href = productHref(tip.productId, tip.offerId)
  const params = { price: f.money2(tip.priceHalalas), provider: f.pick(tip.provider), qty: f.qty(tip.qty, tip.product.unit) }
  return (
    <Alert
      variant="info" icon="lamp-charge"
      className="cursor-pointer transition-shadow hover:shadow-sm"
      data-tour="mkt-tip"
      onClick={(e) => {
        if (!e.target.closest('a')) router.push(href)
      }}
    >
      <AlertTitle>
        <Link href={href} className="rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          {t('tip.title', { product: shortName(f.pick(tip.product.name)), days: tip.days })}
        </Link>
      </AlertTitle>
      <AlertDescription>
        {tip.savingHalalas ? t('tip.body', { ...params, saving: f.money2(tip.savingHalalas) }) : t('tip.bodyNoHistory_proposed', params)}
      </AlertDescription>
    </Alert>
  )
}

/** The ★ of a rating sentence in amber (`supply/rating.jsx` style), the rest as is. */
export function stars(text) {
  const parts = String(text).split('★')
  return parts.map((p, i) => (
    <React.Fragment key={i}>
      {i > 0 && <span aria-hidden="true" className="text-warning">★</span>}
      {p}
    </React.Fragment>
  ))
}

const shortName = (s) => String(s ?? '').replace(/\s*\([^)]*\)\s*$/, '')

/* ---------------------------------------------------------------- Near-expiry deals */

export function DealsView({ data }) {
  const f = useMarketFormat()
  const { t } = f
  const query = useMarketQuery(DEFAULTS)
  const cart = useCartActions()
  const pg = paginate(data.rows, query.get('page'), MARKET_PAGE_SIZE.deals)
  const expiry = (
    <ResponsiveSelect
      key="e" aria-label={t('filters.expiry.label')} title={t('filters.expiry.label')} value={query.get('expiry')} onValueChange={(v) => query.set({ expiry: v })}
      options={[{ value: 'all', label: t('filters.expiry.any_proposed') }, ...EXPIRY_PRESETS.map((d) => ({ value: d, label: t('filters.expiry.after', { days: d }) }))]}
    />
  )
  const fp = useFilterProps({ data, query, f, slot: expiry, results: t('filters.results.deals', { count: data.rows.length }), withChips: true })

  return (
    <>
      <MarketPageTop tab="deals" cartCount={data.cartCount} />
      <Alert variant="warning">
        <AlertTitle>{t('dealsAlert.title')}</AlertTitle>
        <AlertDescription>{t('dealsAlert.body')}</AlertDescription>
      </Alert>
      {/* 1024+: Desktop Filter Bar; below (the 768 frames): Mobile Filter Bar (search + filters sheet). */}
      <FilterBar mode="desktop" className="max-lg:hidden" {...fp} />
      <FilterBar mode="mobile" className="lg:hidden" {...fp} />
      {pg.total === 0 ? (
        <MarketEmpty tab="deals" filtered={isFiltered(query)} onClear={query.clear} />
      ) : (
        <>
          <ul className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-3 lg:gap-6" aria-label={t('tabs.deals')}>
            {pg.rows.map((r, i) => (
              <li key={r.id} className="min-w-0" data-tour={r === pg.rows[0] ? 'mkt-deal' : undefined}>
                <OfferCard
                  className="relative min-h-[406px] cursor-pointer"
                  icon={categoryIcon(r.category)}
                  // Offer Card Media=Image (v1.6, 230:15299): a 148 square contained on the card surface; badges stay on top.
                  media={<ProductImage image={r.image} alt={f.pick(r.name)} icon={categoryIcon(r.category)} bordered={false} lazy={i >= 3} className="size-[148px]" />}
                  offerLabel={t('deal.badge')}
                  title={
                    <Link href={productHref(r.productId, r.offerId)} className="rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                      {f.pick(r.name)}
                    </Link>
                  }
                  provider={t('deal.providerQty', { provider: f.pick(r.provider), qty: f.n(r.available), unit: f.unit(r.unit, r.available) })}
                  amount={r.priceHalalas}
                  oldAmount={r.wasPriceHalalas}
                  percent={r.pct}
                  meta={t('deal.expires', { date: f.monthYear(r.expiry), left: t('deal.left', { months: r.monthsLeft }) })}
                  ctaLabel={t('actions.addToCart')}
                  ctaProps={{ disabled: cart.busy === r.offerId, 'aria-label': `${t('actions.addToCart')}: ${f.pick(r.name)} · ${f.pick(r.provider)}`, 'data-tour': r === pg.rows[0] ? 'mkt-deal-add' : undefined }}
                  onCta={() => cart.add({ offerId: r.offerId, minQty: r.minQty }, r)}
                />
              </li>
            ))}
          </ul>
          <MarketPager text={t('pager.deals', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
        </>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- Bought before */

const COMPARE_TONE = { cheaper: 'success', same: 'secondary', pricier: 'warning', unavailable: 'outline' }

export function BoughtBeforeView({ data }) {
  const f = useMarketFormat()
  const { t } = f
  const query = useMarketQuery(DEFAULTS)
  const cart = useCartActions()
  const router = useRouter()
  const pg = paginate(data.rows, query.get('page'), MARKET_PAGE_SIZE.boughtBefore)
  const periodLabel = (p) => t(p === '30' ? 'filters.period.last30_proposed' : p === '365' ? 'filters.period.last365_proposed' : 'filters.period.last90')
  const period = (
    <ResponsiveSelect
      key="t" aria-label={t('filters.period.label')} title={t('filters.period.label')} value={query.get('period')} onValueChange={(v) => query.set({ period: v })}
      options={PERIOD_PRESETS.map((p) => ({ value: p, label: periodLabel(p) }))}
    />
  )
  const fp = useFilterProps({ data, query, f, slot: period, results: t('filters.results.products', { count: data.rows.length }), withChips: true })

  const columns = [
    { key: 'product', header: t('bought.cols.product'), mobile: 'title', cell: (r) => (
        // Table Row Show thumb (v1.6, 244:90270): 36 thumb at the start; name + code truncate (one line) at md and below.
        <TwoLine
          thumb={<ProductImage image={r.image} alt={f.pick(r.name)} icon={categoryIcon(r.category)} iconSize={16} className="size-9 rounded-md" />}
          value={f.pick(r.name)} caption={<bdi dir="ltr">{r.code}</bdi>}
        />
      ),
    },
    {
      key: 'last', header: t('bought.cols.lastOrder'), width: 200, hideBelow: 'lg',
      cell: (r) => <TwoLine value={t('bought.lastOrder', { qty: f.n(r.lastQty), unit: f.unit(r.unit, r.lastQty), po: r.lastPoId })} caption={f.hijri(r.lastAt)} />,
    },
    {
      key: 'lastPrice', header: t('bought.cols.lastPrice'), width: 200, hideBelow: 'lg',
      cell: (r) => <TwoLine value={t('bought.lastPrice', { price: f.money2(r.lastPriceHalalas) })} caption={f.pick(r.provider)} />,
    },
    {
      key: 'compare', header: t('bought.cols.versusNow'), width: 140, mobile: 'status',
      cell: (r) => (
        <Badge variant={COMPARE_TONE[r.compare]} tone="soft">
          {t(r.compare === 'unavailable' ? 'bought.compare.unavailable_proposed' : `bought.compare.${r.compare}`)}
        </Badge>
      ),
    },
    {
      key: 'best', header: t('bought.cols.bestNow'), width: 140, mobile: 'amount',
      cell: (r) => <span className="type-price whitespace-nowrap text-foreground"><bdi>{r.bestNowHalalas == null ? '—' : f.money2(r.bestNowHalalas)}</bdi></span>,
    },
  ]

  const menu = (r) => {
    const items = [{ key: 'v', label: t('actions.viewOffers_proposed'), icon: 'eye', tour: 'mkt-view-offers', onSelect: () => router.push(productHref(r.productId)) }]
    if (r.bestOfferId)
      items.push({
        key: 'b', label: t('actions.buyAgain_proposed'), icon: 'shopping-cart', tour: 'mkt-buy-again',
        // "Order again" = the cheapest offer at the last qty (at least its minimum).
        onSelect: () => cart.add({ offerId: r.bestOfferId, minQty: Math.max(r.lastQty, r.bestMinQty ?? 1) }, r),
      })
    return items
  }

  return (
    <>
      <MarketPageTop tab="boughtBefore" cartCount={data.cartCount} />
      {/* 1024+: Desktop Filter Bar; below (the 768 frames): Mobile Filter Bar (search + filters sheet). */}
      <FilterBar mode="desktop" className="max-lg:hidden" {...fp} />
      <FilterBar mode="mobile" className="lg:hidden" {...fp} />
      {pg.total === 0 ? (
        <MarketEmpty tab="boughtBefore" filtered={isFiltered(query) && data.totalAll > 0} onClear={query.clear} />
      ) : (
        <Card className="min-w-0 gap-4">
          <DataTable
            columns={columns} rows={pg.rows} caption={t('tabs.boughtBefore')}
            rowHref={(r) => productHref(r.productId)}
            rowLabel={(r) => f.pick(r.name)}
            rowTour={(r) => (r === pg.rows.find((x) => x.bestOfferId) ? 'mkt-bought-row' : undefined)}
            actionsHeader={t('bought.cols.actions')}
            rowActions={(r) => (
              <ResponsiveMenu
                title={f.pick(r.name)} items={menu(r)}
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label={`${t('actions.more')} · ${f.pick(r.name)}`} className="max-md:size-11">
                    <Icon name="more" size={16} />
                  </Button>
                }
              />
            )}
          />
          <MarketPager text={t('pager.products', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
        </Card>
      )}
    </>
  )
}
