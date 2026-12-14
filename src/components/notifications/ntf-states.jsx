'use client'

// Notifications states (map §3.6): Loading 159:6701 (real tabs row, list 736 + Channels 360 skeletons) and Error 159:7444
// (Alert Destructive + Outline «جرّب مرة ثانية» → router.refresh(), a skeleton card behind). Empty lives in ntf-view.
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { NtfPageTop } from './ntf-frame'

export function NtfLoading({ tab = 'all' }) {
  const t = useTranslations('notifications')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading_proposed')}</span>
      <NtfPageTop tab={tab} />
      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6" aria-hidden="true">
        <Card className="h-full gap-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="mb-2 h-4 w-28" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex min-h-[78px] items-center gap-3 py-3">
              <Skeleton className="size-10 shrink-0 rounded-lg" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-5/6" />
              </div>
              <Skeleton className="h-3 w-14 shrink-0" />
            </div>
          ))}
        </Card>
        <Skeleton className="h-[520px] rounded-xl" />
      </div>
    </div>
  )
}

export function NtfError({ tab = 'all' }) {
  const t = useTranslations('notifications')
  const router = useRouter()
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <NtfPageTop tab={tab} />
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
      <Card className="min-h-[386px]" aria-hidden="true">
        <Skeleton className="h-[84px] w-60 rounded-lg" />
        <Skeleton className="-mt-4 h-3 w-40" />
      </Card>
    </div>
  )
}
