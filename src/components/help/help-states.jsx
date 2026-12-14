'use client'

// Help states `_proposed` (map §4.8, not designed): Loading (skeleton search card, 6 topic cards, FAQ + side) and Error
// (Alert Destructive + Outline «جرّب مرة ثانية», the support phone so the user is never stuck). Article not found.
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { HelpPageTop } from './help-parts'

export function HelpLoading({ variant = 'home' }) {
  const t = useTranslations('help')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading_proposed')}</span>
      {variant === 'home' ? (
        <>
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-5 w-[480px] max-w-full" />
          <Skeleton className="h-[180px] rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-[206px] rounded-xl" />
            ))}
          </div>
          <div className="grid gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <Skeleton className="h-[480px] rounded-xl" />
            <div className="flex flex-col gap-4 lg:gap-6">
              <Skeleton className="h-[380px] rounded-xl" />
              <Skeleton className="h-[260px] rounded-xl" />
            </div>
          </div>
        </>
      ) : (
        <>
          <Skeleton className="h-9 w-96 max-w-full" />
          <Skeleton className="h-5 w-72 max-w-full" />
          <div className="grid gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Skeleton className="h-[560px] rounded-xl" />
            <div className="flex flex-col gap-4 lg:gap-6">
              <Skeleton className="h-[320px] rounded-xl" />
              <Skeleton className="h-16 rounded-2xl" />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/** Read failed. phone: helpContact.phone when it loaded, else the seed placeholder in the copy. */
export function HelpError({ phone = '920 000 000', withTop = true }) {
  const t = useTranslations('help')
  const router = useRouter()
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {withTop && <HelpPageTop />}
      <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
        <Alert variant="destructive" icon="info-circle" live className="flex-1">
          <AlertTitle>{t('states.errorTitle_proposed')}</AlertTitle>
          <AlertDescription>
            {t('states.errorBody_proposed')} {t('states.errorContact_proposed', { phone: `⁦${phone}⁩` })}
          </AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('actions.tryAgain')}
        </Button>
      </div>
      <Skeleton className="h-[180px] rounded-xl" />
    </div>
  )
}

/** Unknown article or topic id. */
export function HelpNotFound() {
  const t = useTranslations('help')
  const tc = useTranslations('common')
  return (
    <Card className="min-h-[346px] items-center justify-center">
      <Empty
        icon="document-text"
        title={tc('errors.articleNotFound')}
        action={
          <Button variant="outline" asChild>
            <Link href="/help">{t('actions.backToHelp_proposed')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
