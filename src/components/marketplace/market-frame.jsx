'use client'

// Marketplace page top (map §2.0): Page Header (Request prices + Cart · n) and the Segmented Tabs (routes), plus the
// module states (§2.8: Loading 90:3981, Empty 90:4150, Error 90:4304) and the pagination row.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { Pager } from '@/components/nabdi/pager'
import { ProductCardSkeleton } from '@/components/nabdi/product-card'
import { MARKET_TABS } from '@/lib/domain/market-view'

export const RFQ_HREF = '/rfq/new'
export const CART_HREF = '/marketplace/cart'
// v1.4 tours: tab hooks (the All products tab needs none).
const TAB_TOUR = { deals: 'mkt-tab-deals', boughtBefore: 'mkt-tab-bought' }

export function MarketPageTop({ tab, cartCount = 0 }) {
  const t = useTranslations('marketplace')
  const router = useRouter()
  // The clicked tab shows at once (pending) until its route renders. Next keeps a left route alive but hidden
  // (<Activity>), so the cleanup clears pending when this route is hidden: coming back shows the route's own tab.
  const [pending, setPending] = React.useState(null)
  const [seen, setSeen] = React.useState(tab)
  if (seen !== tab) {
    setSeen(tab)
    setPending(null)
  }
  React.useEffect(() => () => setPending(null), [])
  const active = pending ?? tab
  React.useEffect(() => {
    for (const s of MARKET_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = MARKET_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
    router.push(s.href)
  }
  return (
    <PageHeader
      title={t('title')}
      secondary={{ label: t('actions.requestPrices'), icon: 'document-text', href: RFQ_HREF, tour: 'mkt-request-prices' }}
      primary={{ label: cartCount ? t('actions.cart', { count: cartCount }) : t('crumbs.cart'), icon: 'shopping-cart', href: CART_HREF, tour: 'mkt-cart' }}
      tabs={
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')} data-tour="mkt-tabs">
            {MARKET_TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key} data-tour={TAB_TOUR[s.key]}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    />
  )
}

/**
 * Card grid skeletons. All products: 8 × Skeleton Type=Product card (DS 179:180, v1.6 230:16311): 452 tall with the
 * 160 image block, like the image cards. Deals: the Offer Card shape (406, a 150 image block on top).
 */
export function CardSkeletons({ tab = 'all' }) {
  if (tab === 'boughtBefore') return <Skeleton className="h-[480px] rounded-xl" />
  if (tab === 'all')
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true" data-slot="market-skeletons">
        {Array.from({ length: 8 }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    )
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-6" aria-hidden="true" data-slot="market-skeletons">
      {Array.from({ length: 6 }, (_, i) => (
        <DealSkeleton key={i} />
      ))}
    </div>
  )
}

/** Offer Card skeleton: 406 tall, 150 image block with a bottom border, title / provider / price / meta lines, button. */
function DealSkeleton() {
  return (
    <div className="flex h-[406px] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <Skeleton className="h-[150px] w-full shrink-0 rounded-none" />
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3 w-3/5" />
        <Skeleton className="h-5 w-2/5" />
        <Skeleton className="h-3 w-3/4" />
      </div>
      <div className="flex-1" />
      <div className="px-4 pb-4">
        <Skeleton className="h-9 w-full rounded-md" />
      </div>
    </div>
  )
}

/** Suspense fallback / ?state=loading: real page top + tabs, filter bar skeleton, card skeletons. */
export function MarketLoading({ tab = 'all' }) {
  const t = useTranslations('marketplace')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <MarketPageTop tab={tab} />
      <Skeleton className="h-[86px] rounded-xl max-lg:h-11" />
      <CardSkeletons tab={tab} />
    </div>
  )
}

/** Read failed (map §2.8 Error): Alert Destructive + Try again (router.refresh), skeleton cards under it. */
export function MarketError({ tab = 'all' }) {
  const t = useTranslations('marketplace')
  const router = useRouter()
  return (
    <>
      {tab && <MarketPageTop tab={tab} />}
      <Alert
        variant="destructive" icon="info-circle" live
        action={
          <Button variant="outline" size="sm" onClick={() => router.refresh()}>
            <Icon name="refresh" size={16} />
            {t('actions.tryAgain')}
          </Button>
        }
      >
        <AlertTitle>{t('states.errorTitle')}</AlertTitle>
        <AlertDescription>{t('states.errorBody_proposed')}</AlertDescription>
      </Alert>
      <CardSkeletons tab={tab ?? 'all'} />
    </>
  )
}

/**
 * Empty results (map §2.8 Empty; Deals / Bought before empties are `_proposed`). `q` → Request prices with the search.
 */
export function MarketEmpty({ tab = 'all', q = '', filtered = false, onClear }) {
  const t = useTranslations('marketplace')
  const copy =
    tab === 'deals' && !filtered
      ? { icon: 'discount-shape', title: t('states.noDealsTitle_proposed'), body: t('states.noDealsBody_proposed') }
      : tab === 'boughtBefore' && !filtered
        ? { icon: 'receipt-2', title: t('states.noHistoryTitle_proposed'), body: t('states.noHistoryBody_proposed') }
        : { icon: 'box', title: t('states.emptyTitle'), body: t('states.emptyBody') }
  return (
    <Card className="min-h-[416px] items-center justify-center" data-tour="mkt-empty">
      <Empty
        icon={copy.icon}
        title={copy.title}
        description={copy.body}
        className="max-w-[520px]"
        action={
          <>
            {filtered && onClear && (
              <Button variant="outline" onClick={onClear}>
                <Icon name="refresh" size={16} />
                {t('actions.clearFilters')}
              </Button>
            )}
            {tab === 'boughtBefore' && !filtered ? (
              <Button asChild>
                <Link href="/marketplace">{t('tabs.all')}</Link>
              </Button>
            ) : (
              <Button asChild data-tour="mkt-empty-rfq">
                <Link href={q ? `${RFQ_HREF}?q=${encodeURIComponent(q)}` : RFQ_HREF}>
                  <Icon name="document-text" size={16} />
                  {t('actions.requestPrices')}
                </Link>
              </Button>
            )}
          </>
        }
      />
    </Card>
  )
}

/** Pagination row: summary at the start, pager at the end (768: summary hidden, pager centred). */
export function MarketPager({ text, page, pages, hrefFor }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 max-lg:justify-center" data-tour="mkt-pager">
      <span className="type-body-sm text-muted-foreground max-lg:hidden">{text}</span>
      {pages > 1 && <Pager variant="default" className="w-auto" page={page} pageCount={pages} getHref={(p) => hrefFor({ page: p })} linkAs={Link} />}
    </div>
  )
}
