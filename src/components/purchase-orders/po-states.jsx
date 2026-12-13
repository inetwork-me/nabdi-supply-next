'use client'

// Purchase orders states (map §4.7): Loading 73:9063, Empty 73:9201, Error 73:9337; plus the detail's loading and
// not-found (not designed: `_proposed` copy).
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { PoPageTop } from './po-frame'

function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[193px] rounded-xl max-lg:h-[166px]" />
      ))}
    </div>
  )
}

/** Suspense fallback / ?state=loading: page top, 4 stat skeletons, filters, table. */
export function PoLoading({ tab = 'inProgress' }) {
  const t = useTranslations('purchaseOrders')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('title')}</span>
      <PoPageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-[560px] rounded-xl" />
    </div>
  )
}

/** No purchase orders at all. */
export function PoEmpty() {
  const t = useTranslations('purchaseOrders')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="box"
        title={t('states.emptyTitle')}
        description={t('states.emptyBody')}
        className="max-w-[680px]"
        action={
          <Button asChild>
            <Link href="/marketplace">{t('actions.browseMarketplace')}</Link>
          </Button>
        }
      />
    </Card>
  )
}

/** Read failed: Alert Destructive + Try again (router.refresh), then skeletons. */
export function PoError({ tab = 'inProgress' }) {
  const t = useTranslations('purchaseOrders')
  const router = useRouter()
  return (
    <>
      {tab && <PoPageTop tab={tab} />}
      <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
        <Alert variant="destructive" icon="info-circle" live className="flex-1">
          <AlertTitle>{t('states.errorTitle')}</AlertTitle>
          <AlertDescription>{t('states.errorBody')}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('actions.tryAgain')}
        </Button>
      </div>
      <StatSkeletons />
      <Skeleton className="h-[560px] rounded-xl" />
    </>
  )
}

/** Detail fallback: header, status card, items, three cards. */
export function PoDetailLoading() {
  const t = useTranslations('purchaseOrders')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('title')}</span>
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[560px] max-w-full" />
      <Skeleton className="h-[188px] rounded-xl" />
      <Skeleton className="h-[344px] rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[486px] rounded-xl max-lg:h-64" />
        ))}
      </div>
    </div>
  )
}

/** Unknown PO id. */
export function PoNotFound() {
  const t = useTranslations('purchaseOrders')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="box"
        title={t('states.notFound_proposed')}
        action={
          <Button variant="outline" asChild>
            <Link href="/purchase-orders">{t('actions.backToList_proposed')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
