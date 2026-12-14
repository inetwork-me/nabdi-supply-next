'use client'

// Invoices states (map §2.11): Loading 120:5369, Empty 120:5519 (sales; purchases / payments `_proposed`), Error
// 120:5671; plus the detail's loading and not-found (not designed).
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { InvPageTop } from './inv-frame'

function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[166px] rounded-xl" />
      ))}
    </div>
  )
}

/** Suspense fallback / ?state=loading: real page top + tabs, 4 stat skeletons, filter, table. */
export function InvLoading({ tab = 'sales' }) {
  const t = useTranslations('invoices')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <InvPageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-[420px] rounded-xl" />
    </div>
  )
}

const EMPTY = {
  sales: { icon: 'receipt-2', title: 'states.emptySalesTitle', body: 'states.emptySalesBody' },
  purchases: { icon: 'receipt-2', title: 'states.emptyPurchasesTitle_proposed', body: 'states.emptyPurchasesBody_proposed' },
  payments: { icon: 'wallet-money', title: 'states.emptyPaymentsTitle_proposed', body: 'states.emptyPaymentsBody_proposed' },
}

/** The tab has no records at all (sales designed; the others reuse the block with proposed copy). */
export function InvEmpty({ tab }) {
  const t = useTranslations('invoices')
  const e = EMPTY[tab]
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon={e.icon}
        title={t(e.title)}
        description={t(e.body)}
        className="max-w-[680px]"
        action={
          tab === 'sales' && (
            <Button asChild>
              <Link href="/sales-orders/completed">{t('actions.viewSalesOrders')}</Link>
            </Button>
          )
        }
      />
    </Card>
  )
}

/** Read failed: Alert Destructive + «جرّب مرة ثانية» (router.refresh), then skeletons. */
export function InvError({ tab = 'sales' }) {
  const t = useTranslations('invoices')
  const router = useRouter()
  return (
    <>
      {tab && <InvPageTop tab={tab} />}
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
    </>
  )
}

/** Detail fallback: header, alert, three cards, lines, two cards. */
export function InvDetailLoading() {
  const t = useTranslations('invoices')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[560px] max-w-full" />
      <Skeleton className="h-[76px] rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[220px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-[300px] rounded-xl" />
    </div>
  )
}

/** Unknown invoice id. */
export function InvNotFound() {
  const t = useTranslations('invoices')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="receipt-2"
        title={t('errors.invoiceNotFound')}
        action={
          <Button variant="outline" asChild>
            <Link href="/invoices">{t('detail.backToList_proposed')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
