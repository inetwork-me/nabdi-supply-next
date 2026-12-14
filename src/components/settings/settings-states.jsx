'use client'

// Settings states (map §2.8): Loading 148:5069 (real page top + real nav, two Card skeletons), Error 148:5166 (Alert
// Destructive + Outline «جرّب مرة ثانية» → router.refresh, then a Card skeleton) and the no-access state for non-admins
// (decision 60 / Q15, `_proposed`: no redirect).
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { SettingsFrame } from './settings-frame'

export function SettingsLoading({ section }) {
  const t = useTranslations('settings')
  return (
    <SettingsFrame section={section}>
      <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
        <span className="sr-only">{t('states.loading_proposed')}</span>
        <Skeleton className="h-[420px] rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    </SettingsFrame>
  )
}

export function SettingsError({ section }) {
  const t = useTranslations('settings')
  const router = useRouter()
  return (
    <SettingsFrame section={section}>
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
      <Skeleton className="h-[420px] rounded-xl" aria-hidden="true" />
    </SettingsFrame>
  )
}

export function SettingsNoAccess() {
  const t = useTranslations('settings')
  return (
    <SettingsFrame section={null} nav={false}>
      <Card className="min-h-[416px] items-center justify-center">
        <Empty icon="lock" title={t('states.noAccessTitle_proposed')} description={t('states.noAccessBody_proposed')} className="max-w-[560px]" />
      </Card>
    </SettingsFrame>
  )
}
