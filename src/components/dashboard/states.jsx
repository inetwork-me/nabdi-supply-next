import { getTranslations } from 'next-intl/server'
import { cn } from '@/lib/utils'
import { SkeletonCard } from '@/components/ui/skeleton'
import { Card, CardFooter } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { LINKS } from './links'

/** Skeleton blocks in the Figma Loading layout (map §2.4). Overview: KPIs 3×2 (193) · charts 616/480 (460) · table (320). */
export function KpiSkeleton({ tab = 'overview', label }) {
  const n = tab === 'overview' ? 6 : 4
  return (
    <div role="status" aria-label={label} className={cn('grid gap-4 sm:grid-cols-2 lg:gap-6', tab === 'overview' ? 'lg:grid-cols-3' : 'lg:grid-cols-4')}>
      {Array.from({ length: n }, (_, i) => (
        <SkeletonCard key={i} className="h-[193px]" />
      ))}
    </div>
  )
}

export async function DashboardLoading({ tab = 'overview' }) {
  const t = await getTranslations('dashboard')
  return (
    <div className="flex flex-col gap-4 lg:gap-6" data-state="loading">
      <KpiSkeleton tab={tab} label={t('common.loading')} />
      {tab === 'overview' ? (
        <div className="grid gap-4 lg:grid-cols-[616fr_480fr] lg:gap-6">
          <SkeletonCard className="h-[460px] max-w-none" />
          <SkeletonCard className="h-[460px] max-w-none" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <SkeletonCard className="h-[382px]" />
          <SkeletonCard className="h-[382px]" />
        </div>
      )}
      <SkeletonCard className="h-[320px]" />
    </div>
  )
}

const STEPS = [
  { n: 1, icon: 'box', href: LINKS.uploadExcel },
  { n: 2, icon: 'clipboard-text', href: LINKS.newRfq },
  { n: 3, icon: 'tag', href: LINKS.listProduct },
]

/** Empty state (map §2.4): Empty in a card + three "getting started" step cards (equal height, button at the bottom). */
export async function DashboardEmpty() {
  const t = await getTranslations('dashboard.states')
  return (
    <div className="flex flex-col gap-4 lg:gap-6" data-state="empty">
      <Card className="items-center px-6 py-12">
        <Empty
          icon="box"
          title={t('emptyTitle')}
          description={t('emptyText')}
          action={
            <Button asChild>
              <Link href={LINKS.addStock}>{t('emptyAction')}</Link>
            </Button>
          }
        />
      </Card>
      <div className="grid items-stretch gap-4 md:grid-cols-3 lg:gap-6">
        {STEPS.map((s) => (
          <Card key={s.n} className="h-full gap-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden="true">
              <Icon name={s.icon} size={20} />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="type-title text-foreground">{t(`step${s.n}Title`)}</h2>
              <p className="type-body-sm text-muted-foreground">{t(`step${s.n}Text`)}</p>
            </div>
            <CardFooter>
              <Button variant="outline" asChild>
                <Link href={s.href}>{t(`step${s.n}Action`)}</Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
