'use client'

// Receiving states (map §5.10): Loading (76:7539), Empty (76:7676), Error (76:7811). Per-tab copy for the
// undesigned Receipts / Returns empty and error states (`_proposed`).
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { ReceivingPageTop, ReceivingProvider, useReceivingActions } from './receiving-frame'

function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[166px] rounded-xl lg:h-[193px]" />
      ))}
    </div>
  )
}

/** Suspense fallback: page top, 4 stat skeletons, filter bar, table. */
export function ReceivingLoading({ tab = 'awaiting' }) {
  const t = useTranslations('receiving')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <ReceivingPageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-[560px] rounded-xl" />
    </div>
  )
}

/** Receive page fallback: header, alert, lines card, two cards. */
export function ReceiveLoading() {
  const t = useTranslations('receiving')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.receiveLoading_proposed')}</span>
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[480px] max-w-full" />
      <Skeleton className="h-[78px] rounded-xl" />
      <Skeleton className="h-[466px] rounded-xl" />
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        <Skeleton className="h-[418px] flex-1 rounded-xl" />
        <Skeleton className="h-[418px] rounded-xl lg:w-[400px]" />
      </div>
    </div>
  )
}

const EMPTY = {
  awaiting: { icon: 'truck-fast', title: 'states.emptyAwaitingTitle', body: 'states.emptyAwaitingBody' },
  receipts: { icon: 'document-text', title: 'states.emptyReceiptsTitle_proposed', body: 'states.emptyReceiptsBody_proposed' },
  returns: { icon: 'refresh', title: 'states.emptyReturnsTitle_proposed', body: 'states.emptyReturnsBody_proposed' },
}

/** Nothing on the tab at all: Empty card (Awaiting: «شوف أوامر الشراء»; Returns: «طلب إرجاع جديد»). */
export function ReceivingEmpty({ tab }) {
  const t = useTranslations('receiving')
  const router = useRouter()
  const actions = useReceivingActions()
  const e = EMPTY[tab]
  const action =
    tab === 'awaiting' ? (
      <Button onClick={() => router.push('/purchase-orders')}>{t('actions.viewPurchaseOrders')}</Button>
    ) : tab === 'returns' ? (
      <Button onClick={() => actions.newReturn()}>
        <Icon name="refresh" size={16} />
        {t('actions.newReturn')}
      </Button>
    ) : null
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty icon={e.icon} title={t(e.title)} description={t(e.body)} className="max-w-[680px]" action={action} />
    </Card>
  )
}

const ERROR_TITLE = { awaiting: 'states.errorTitle', receipts: 'states.errorReceiptsTitle_proposed', returns: 'states.errorReturnsTitle_proposed' }

/** Read failed: Alert Destructive + Try again (router.refresh), then skeletons. */
export function ReceivingError({ tab = 'awaiting' }) {
  const t = useTranslations('receiving')
  const router = useRouter()
  return (
    <ReceivingProvider data={null}>
      <ReceivingPageTop tab={tab} />
      <ErrorRow title={t(ERROR_TITLE[tab])} body={t('states.errorBody')} retry={t('actions.tryAgain')} onRetry={() => router.refresh()} />
      <StatSkeletons />
      <Skeleton className="h-[560px] rounded-xl" />
    </ReceivingProvider>
  )
}

export function ErrorRow({ title, body, retry, onRetry }) {
  return (
    <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
      <Alert variant="destructive" icon="info-circle" live className="flex-1">
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>{body}</AlertDescription>
      </Alert>
      <Button variant="outline" onClick={onRetry}>
        <Icon name="refresh" size={16} />
        {retry}
      </Button>
    </div>
  )
}
