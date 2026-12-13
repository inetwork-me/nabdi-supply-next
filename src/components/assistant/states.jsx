'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Skeleton, SkeletonCard } from '@/components/ui/skeleton'
import { Empty } from '@/components/ui/empty'
import { Link } from '@/i18n/navigation'

/** Loading (50:8930): 4 stat skeleton cards (150 high) then rows of 2 card skeletons (300 high). */
export function RecommendationsLoading({ rows = 2 }) {
  const t = useTranslations('assistant')
  return (
    <div className="flex flex-col gap-4 lg:gap-6" role="status" aria-label={t('loading')}>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} className="h-[150px] *:first:h-[80px]" />)}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <SkeletonCard className="h-[300px] *:first:h-[200px]" />
          <SkeletonCard className="h-[300px] *:first:h-[200px] max-lg:hidden" />
        </div>
      ))}
    </div>
  )
}

/** Table tabs (Analysis, History) have no designed loading state: the Stock table skeleton pattern. */
export function TableLoading({ rows = 8 }) {
  const t = useTranslations('assistant')
  return (
    <div className="flex flex-col gap-4 lg:gap-6" role="status" aria-label={t('loading')}>
      <Skeleton className="h-9 w-full" />
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm md:p-6">
        <div className="overflow-hidden rounded-lg border border-border">
          <Skeleton className="h-10 w-full rounded-none" />
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-center gap-4 border-t border-border px-4 py-3">
              <div className="flex flex-1 flex-col gap-2"><Skeleton className="h-3 w-48" /><Skeleton className="h-3 w-32" /></div>
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Error (50:9953): Alert Destructive + Outline retry side by side, then the loading skeletons. */
export function AssistantError({ time, table = false }) {
  const t = useTranslations('assistant')
  const router = useRouter()
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
        <Alert variant="destructive" live className="flex-1">
          <AlertTitle>{t('error.title')}</AlertTitle>
          <AlertDescription>{t('error.description', { time: time || '—' })}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('error.retry')}
        </Button>
      </div>
      {table ? <TableLoading rows={4} /> : <RecommendationsLoading rows={1} />}
    </div>
  )
}

/** Empty (50:9497): card py-16 px-6 with Empty 360 (tick-circle) + «شوف تحليل المنتجات». */
export function RecommendationsEmpty() {
  const t = useTranslations('assistant')
  return (
    <div className="rounded-xl border border-border bg-card px-6 py-16 shadow-sm">
      <Empty
        icon="tick-circle"
        title={t('empty.title')}
        description={t('empty.description')}
        action={<Button size="sm" asChild><Link href="/assistant/analysis">{t('empty.action')}</Link></Button>}
        className="py-0"
      />
    </div>
  )
}
