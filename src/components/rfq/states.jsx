'use client'

// RFQ states (map §2.8): Loading 64:23541, Empty 64:23696, Error 64:23844 (+ the proposed Incoming / detail / New ones).
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Link } from '@/i18n/navigation'
import { RfqPageTop } from './rfq-frame'

export function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[150px] rounded-xl" />
      ))}
    </div>
  )
}

/** Suspense fallback of the two tabs: page top, 4 stat skeletons, the filter bar and the table. */
export function RfqLoading({ tab = 'mine' }) {
  const t = useTranslations('rfq')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">{t('title')}</span>
      <RfqPageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-[640px] rounded-xl" />
    </div>
  )
}

/** No RFQs at all (My RFQs) / nothing incoming (proposed). */
export function RfqEmpty({ tab = 'mine' }) {
  const t = useTranslations('rfq')
  const mine = tab === 'mine'
  return (
    <>
      <RfqPageTop tab={tab} showExport={false} />
      <Card className="min-h-[416px] items-center justify-center">
        <Empty
          icon="document-text"
          className="max-w-[560px]"
          title={mine ? t('states.emptyTitle') : t('states.incomingEmptyTitle_proposed')}
          description={mine ? t('states.emptyBody') : t('states.incomingEmptyBody_proposed')}
          action={
            mine && (
              <Button asChild>
                <Link href="/rfq/new">
                  <Icon name="add" size={16} />
                  {t('actions.newRfq')}
                </Link>
              </Button>
            )
          }
        />
      </Card>
    </>
  )
}

/** Read failed: Alert Destructive + «جرّب مرة ثانية» (router.refresh), then skeletons. */
export function RfqError({ tab = 'mine', top = true }) {
  const t = useTranslations('rfq')
  const router = useRouter()
  return (
    <>
      {top && <RfqPageTop tab={tab} />}
      <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
        <Alert variant="destructive" icon="info-circle" live className="flex-1">
          <AlertTitle>{tab === 'incoming' ? t('states.incomingErrorTitle_proposed') : t('states.errorTitle')}</AlertTitle>
          <AlertDescription>{t('states.errorBody')}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('actions.tryAgain')}
        </Button>
      </div>
      <StatSkeletons />
      <Skeleton className="h-[640px] rounded-xl" />
    </>
  )
}

/** Detail / New loading (proposed): header + the page's card grid in skeletons. */
export function RfqDetailLoading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[480px] max-w-full" />
      <Skeleton className="h-[188px] rounded-xl" />
      <Skeleton className="h-[524px] rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-[560px] rounded-xl" />
        <Skeleton className="h-[560px] rounded-xl" />
      </div>
    </div>
  )
}

export function RfqNewLoading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-[340px] rounded-xl" />
          <Skeleton className="h-[170px] rounded-xl" />
        </div>
        <Skeleton className="h-[440px] rounded-xl" />
      </div>
    </div>
  )
}

/** Detail not found (proposed). */
export function RfqNotFound() {
  const t = useTranslations('rfq')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="document-text"
        title={t('states.notFoundTitle_proposed')}
        description={t('states.notFoundBody_proposed')}
        action={
          <Button variant="outline" asChild>
            <Link href="/rfq">{t('states.backToRfqs_proposed')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
