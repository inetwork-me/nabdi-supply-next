'use client'

// Marketplace detail states (not designed; proposals): product / cart / checkout / placed loading skeletons and the
// "not found" block. The browse states (Figma 90:3981 / 90:4150 / 90:4304) live in market-frame.jsx.
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'

export { MarketError } from './market-frame'

function Busy({ children }) {
  const t = useTranslations('marketplace')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4 lg:gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      {children}
    </div>
  )
}

function HeaderSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[480px] max-w-full" />
    </div>
  )
}

export function ProductLoading() {
  return (
    <Busy>
      <HeaderSkeleton />
      <Skeleton className="h-[440px] rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-[1fr_360px] lg:gap-6">
        <Skeleton className="h-[540px] rounded-xl max-lg:h-72" />
        <Skeleton className="h-[540px] rounded-xl" />
      </div>
    </Busy>
  )
}

/** Cart / checkout: main column + the 380 Order Summary. */
export function CartLoading() {
  return (
    <Busy>
      <HeaderSkeleton />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px] lg:gap-6">
        <div className="flex flex-col gap-4 lg:gap-6">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-[320px] rounded-xl" />
          <Skeleton className="h-[220px] rounded-xl" />
        </div>
        <Skeleton className="h-[320px] rounded-xl" />
      </div>
    </Busy>
  )
}

export function PlacedLoading() {
  return (
    <Busy>
      <HeaderSkeleton />
      <Skeleton className="mx-auto h-[420px] w-full max-w-[560px] rounded-xl" />
    </Busy>
  )
}

/** Unknown product id, or a product nobody sells. */
export function ProductNotFound() {
  const t = useTranslations('marketplace')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="box"
        title={t('states.productNotFound_proposed')}
        action={
          <Button variant="outline" asChild>
            <Link href="/marketplace">{t('actions.continueShopping')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
