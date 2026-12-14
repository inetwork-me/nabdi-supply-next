'use client'

// My listings states (map §3.10): Loading 100:5587, Empty 100:5722, Error 100:5857; plus the detail's loading and
// not-found (not designed: `_proposed` copy).
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { ListingsPageTop } from './listings-frame'

function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[155px] rounded-xl" />
      ))}
    </div>
  )
}

/** Suspense fallback / ?state=loading: real page top + tabs, 4 stat skeletons, filter bar, table. */
export function ListingsLoading({ tab = 'active' }) {
  const t = useTranslations('listings')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <ListingsPageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" aria-hidden="true" />
      <Skeleton className="h-[520px] rounded-xl" aria-hidden="true" />
    </div>
  )
}

/** No listings at all: Empty with «اعرض منتج» → New sheet. */
export function ListingsEmpty({ onNew }) {
  const t = useTranslations('listings')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="shop"
        title={t('states.emptyTitle')}
        description={t('states.emptyBody')}
        className="max-w-[680px]"
        action={
          <Button onClick={onNew}>
            <Icon name="add" size={16} />
            {t('actions.listProduct')}
          </Button>
        }
      />
    </Card>
  )
}

/** Read failed: page top, Alert Destructive + Try again (router.refresh), then skeletons. */
export function ListingsError({ tab = 'active' }) {
  const t = useTranslations('listings')
  const router = useRouter()
  return (
    <>
      {tab && <ListingsPageTop tab={tab} />}
      <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
        <Alert variant="destructive" icon="info-circle" live className="flex-1">
          <AlertTitle>{t('states.errorTitle')}</AlertTitle>
          <AlertDescription>{t('states.errorBody_proposed')}</AlertDescription>
        </Alert>
        <Button variant="outline" size="sm" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('actions.tryAgain')}
        </Button>
      </div>
      <StatSkeletons />
      <Skeleton className="h-[520px] rounded-xl" aria-hidden="true" />
    </>
  )
}

/** Detail fallback: header, stats, batches, two cards, sales. */
export function ListingDetailLoading() {
  const t = useTranslations('listings')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[560px] max-w-full" />
      <StatSkeletons />
      <Skeleton className="h-[260px] rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <Skeleton className="h-[320px] rounded-xl" />
        <Skeleton className="h-[320px] rounded-xl" />
      </div>
    </div>
  )
}

/** Unknown listing id. */
export function ListingNotFound() {
  const t = useTranslations('listings')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="shop"
        title={t('states.notFound_proposed')}
        action={
          <Button variant="outline" asChild>
            <Link href="/listings">{t('actions.backToList_proposed')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
