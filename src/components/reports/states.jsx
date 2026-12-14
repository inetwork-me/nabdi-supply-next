'use client'

// Reports states (map §3.7): Loading 132:3595, Empty 132:3751, Error 132:3902; plus the by-batch loading and the
// unknown product (not designed).
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { ReportsPageTop } from './reports-frame'

function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[166px] rounded-xl" />
      ))}
    </div>
  )
}

function ChartSkeletons() {
  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6" aria-hidden="true">
      <Skeleton className="h-[420px] rounded-xl" />
      <Skeleton className="h-[420px] rounded-xl" />
    </div>
  )
}

/** Suspense fallback / ?state=loading: page top + tabs, 4 stats, filters, 2 charts, table. */
export function ReportsLoading({ tab = 'pnl' }) {
  const t = useTranslations('reports')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <ReportsPageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" />
      <ChartSkeletons />
      <Skeleton className="h-[360px] rounded-xl" />
    </div>
  )
}

/** The designed Empty: no figures for this period → View the last 6 months. */
export function ReportsEmpty({ href = '/reports' }) {
  const t = useTranslations('reports')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="chart"
        title={t('states.emptyTitle')}
        description={t('states.emptyBody')}
        className="max-w-[680px]"
        action={
          <Button asChild>
            <Link href={href}>{t('actions.viewLast6')}</Link>
          </Button>
        }
      />
    </Card>
  )
}

/** Read failed: Alert Destructive + «جرّب مرة ثانية» (router.refresh), then skeletons. */
export function ReportsError({ tab = 'pnl' }) {
  const t = useTranslations('reports')
  const router = useRouter()
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {tab && <ReportsPageTop tab={tab} />}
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
      <ChartSkeletons />
    </div>
  )
}

/** By-batch fallback: header, stats, table card, two cards. */
export function ByBatchLoading() {
  const t = useTranslations('reports')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[420px] max-w-full" />
      <StatSkeletons />
      <Skeleton className="h-[360px] rounded-xl" />
      <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
        <Skeleton className="h-[240px] rounded-xl" />
        <Skeleton className="h-[240px] rounded-xl" />
      </div>
    </div>
  )
}

/** Unknown product id. */
export function ProductNotFound() {
  const t = useTranslations('reports')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="chart"
        title={t('errors.productNotFound')}
        action={
          <Button variant="outline" asChild>
            <Link href="/reports">{t('actions.backToReports_proposed')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
