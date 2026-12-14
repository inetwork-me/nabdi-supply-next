'use client'

// Sales orders states (map §4.9): Loading 112:4051, Empty 112:4195, Error 112:4343; plus the detail's loading and
// not-found (not designed: `_proposed` copy).
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { SoPageTop } from './so-frame'

function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[166px] rounded-xl" />
      ))}
    </div>
  )
}

/** Suspense fallback / ?state=loading: page top, 4 stat skeletons, filters, table. */
export function SoLoading({ tab = 'new' }) {
  const t = useTranslations('salesOrders')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <SoPageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-[420px] rounded-xl" />
    </div>
  )
}

/** The designed Empty (New tab: no new order). */
export function SoEmpty() {
  const t = useTranslations('salesOrders')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="shopping-cart"
        title={t('states.emptyTitle')}
        description={t('states.emptyBody')}
        className="max-w-[680px]"
        action={
          <Button asChild>
            <Link href="/listings">{t('actions.viewListings')}</Link>
          </Button>
        }
      />
    </Card>
  )
}

/** Read failed: Alert Destructive + Try again (router.refresh), then skeletons. */
export function SoError({ tab = 'new' }) {
  const t = useTranslations('salesOrders')
  const router = useRouter()
  return (
    <>
      {tab && <SoPageTop tab={tab} />}
      <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
        <Alert variant="destructive" icon="info-circle" live className="flex-1">
          <AlertTitle>{t('states.errorTitle')}</AlertTitle>
          <AlertDescription>{t('states.errorBody_proposed')}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('actions.tryAgain')}
        </Button>
      </div>
      <StatSkeletons />
      <Skeleton className="h-[420px] rounded-xl" />
    </>
  )
}

/** Detail fallback: header, alert, items, three cards. */
export function SoDetailLoading() {
  const t = useTranslations('salesOrders')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[560px] max-w-full" />
      <Skeleton className="h-[76px] rounded-xl" />
      <Skeleton className="h-[300px] rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[357px] rounded-xl max-lg:h-64" />
        ))}
      </div>
    </div>
  )
}

/** Unknown SO id. */
export function SoNotFound() {
  const t = useTranslations('salesOrders')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="receipt-2"
        title={t('states.notFound_proposed')}
        action={
          <Button variant="outline" asChild>
            <Link href="/sales-orders">{t('actions.backToList_proposed')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
