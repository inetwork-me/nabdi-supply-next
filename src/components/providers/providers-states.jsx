'use client'

// Providers states (map §4.9): Loading 143:7446, Empty 143:7583 (I buy from), Error 143:7720; plus the buyers empty,
// the detail loading and the unknown provider (not designed: `_proposed` copy).
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { ProvidersPageTop } from './providers-frame'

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
export function ProvidersLoading({ tab = 'suppliers' }) {
  const t = useTranslations('providers')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <ProvidersPageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-[560px] rounded-xl max-lg:h-[420px]" />
    </div>
  )
}

/** The designed Empty (I buy from) and the buyers' one (`_proposed`). */
export function ProvidersEmpty({ tab = 'suppliers' }) {
  const t = useTranslations('providers')
  const buyers = tab === 'buyers'
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="profile-2-user"
        title={t(buyers ? 'states.emptyBuyersTitle_proposed' : 'states.emptyTitle')}
        description={t(buyers ? 'states.emptyBuyersBody_proposed' : 'states.emptyBody')}
        className="max-w-[680px]"
        action={
          <Button asChild>
            <Link href="/providers/directory">{t('actions.browseDirectory')}</Link>
          </Button>
        }
      />
    </Card>
  )
}

/** Read failed: Alert Destructive + Try again (router.refresh), then skeletons. */
export function ProvidersError({ tab = 'suppliers' }) {
  const t = useTranslations('providers')
  const router = useRouter()
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {tab && <ProvidersPageTop tab={tab} />}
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
      <Skeleton className="h-[420px] rounded-xl" />
    </div>
  )
}

/** Detail fallback: header, tags, stats, history card, two cards. */
export function ProviderDetailLoading() {
  const t = useTranslations('providers')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[480px] max-w-full" />
      <Skeleton className="h-6 w-72 max-w-full" />
      <StatSkeletons />
      <Skeleton className="h-[440px] rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-[376px] rounded-xl" />
        ))}
      </div>
    </div>
  )
}

/** Unknown provider id. */
export function ProviderNotFound() {
  const t = useTranslations('providers')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="profile-2-user"
        title={t('errors.providerNotFound')}
        action={
          <Button variant="outline" asChild>
            <Link href="/providers">{t('detail.backToList_proposed')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
