'use client'

// Stock states (map §3.8): Loading (40:5794), Empty (40:6359), Error (40:6812).
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { StockActionsProvider, StockPageTop, useStockActions } from './stock-frame'

function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[150px] rounded-xl" />
      ))}
    </div>
  )
}

/** Suspense fallback: page top, 4 stat skeletons (tabs with KPIs), the filter bar and the table card. */
export function StockLoading({ tab = 'products', kpis = true }) {
  const t = useTranslations('stock')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('loading')}</span>
      <StockPageTop tab={tab} />
      {kpis && <StatSkeletons />}
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-[640px] rounded-xl" />
    </div>
  )
}

/** Product page fallback: header, stats, chart + assistant, batches. */
export function ProductLoading() {
  const t = useTranslations('stock')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('loading')}</span>
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <StatSkeletons />
      <div className="grid gap-4 lg:grid-cols-[1fr_440px] lg:gap-6">
        <Skeleton className="h-[568px] rounded-xl max-lg:h-96" />
        <Skeleton className="h-[568px] rounded-xl" />
      </div>
      <Skeleton className="h-[404px] rounded-xl" />
    </div>
  )
}

/** No stock at all: Empty card with Add batch. */
export function StockEmpty() {
  const t = useTranslations('stock')
  const actions = useStockActions()
  return (
    <Card className="items-center justify-center px-6 py-16 md:px-6 md:py-16">
      <Empty
        icon="box"
        title={t('empty.title')}
        description={t('empty.description')}
        className="max-w-[440px]"
        action={
          <Button onClick={() => actions.addBatch()}>
            <Icon name="add" size={16} />
            {t('actions.addBatch')}
          </Button>
        }
      />
    </Card>
  )
}

/** Read failed: Alert Destructive + Try again (router.refresh), then skeletons. */
export function StockError({ tab = 'products', time, form = null }) {
  const t = useTranslations('stock')
  const router = useRouter()
  return (
    <StockActionsProvider form={form}>
      {tab && <StockPageTop tab={tab} />}
      <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
        <Alert variant="destructive" icon="info-circle" live className="flex-1">
          <AlertTitle>{t('error.title')}</AlertTitle>
          <AlertDescription>{t('error.description', { time })}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('actions.tryAgain')}
        </Button>
      </div>
      <StatSkeletons />
      <Skeleton className="h-[560px] rounded-xl" />
    </StockActionsProvider>
  )
}
